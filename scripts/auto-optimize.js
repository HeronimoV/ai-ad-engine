/**
 * Auto-Optimizer — Runs autonomously every cycle
 * Pulls metrics from ALL campaigns, analyzes, optimizes, reports
 */

import 'dotenv/config';
import { GoogleAdsApi, enums } from 'google-ads-api';
import OpenAI from 'openai';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const client = new GoogleAdsApi({
  client_id: process.env.GOOGLE_ADS_CLIENT_ID,
  client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET,
  developer_token: process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
});

const customer = client.Customer({
  customer_id: '7710311903',
  refresh_token: process.env.GOOGLE_ADS_REFRESH_TOKEN,
});

const LOG_DIR = './output/logs';
if (!existsSync(LOG_DIR)) mkdirSync(LOG_DIR, { recursive: true });

async function pullMetrics() {
  console.log('📊 Pulling metrics from all campaigns...\n');

  const campaigns = await customer.query(`
    SELECT campaign.id, campaign.name, campaign.status,
      campaign_budget.amount_micros,
      metrics.impressions, metrics.clicks, metrics.cost_micros, 
      metrics.conversions, metrics.ctr, metrics.average_cpc
    FROM campaign WHERE campaign.status != 'REMOVED'
  `);

  const ads = await customer.query(`
    SELECT ad_group_ad.ad.id, ad_group_ad.ad.responsive_search_ad.headlines,
      ad_group_ad.status, ad_group.campaign,
      metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.ctr
    FROM ad_group_ad WHERE ad_group_ad.status != 'REMOVED'
  `);

  const keywords = await customer.query(`
    SELECT ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type,
      ad_group_criterion.status, ad_group.campaign,
      metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions
    FROM keyword_view
  `);

  return { campaigns, ads, keywords };
}

function analyzeMetrics(metrics) {
  const { campaigns, ads, keywords } = metrics;
  const actions = [];
  const insights = [];

  let totalSpend = 0, totalClicks = 0, totalImpressions = 0, totalConversions = 0;

  // Campaign-level analysis
  for (const c of campaigns) {
    const spend = (c.metrics?.cost_micros || 0) / 1_000_000;
    const clicks = c.metrics?.clicks || 0;
    const imps = c.metrics?.impressions || 0;
    const convs = c.metrics?.conversions || 0;
    totalSpend += spend;
    totalClicks += clicks;
    totalImpressions += imps;
    totalConversions += convs;

    console.log(`📋 ${c.campaign.name}`);
    console.log(`   Spend: $${spend.toFixed(2)} | Clicks: ${clicks} | Impressions: ${imps} | Conversions: ${convs}`);
    console.log(`   CTR: ${((c.metrics?.ctr || 0) * 100).toFixed(2)}% | Avg CPC: $${((c.metrics?.average_cpc || 0) / 1_000_000).toFixed(2)}`);
  }

  // Keyword-level analysis
  const TARGET_CPA = 20; // $20 target for TutCity
  const KILL_THRESHOLD = 3; // Kill after 3x CPA with 0 conversions
  const MIN_IMPRESSIONS = 50;

  for (const kw of keywords) {
    if (kw.ad_group_criterion?.status !== 2) continue; // Only active
    const spend = (kw.metrics?.cost_micros || 0) / 1_000_000;
    const clicks = kw.metrics?.clicks || 0;
    const imps = kw.metrics?.impressions || 0;
    const convs = kw.metrics?.conversions || 0;
    const text = kw.ad_group_criterion?.keyword?.text;

    // Kill: spent too much with no results
    if (spend > TARGET_CPA * KILL_THRESHOLD && convs === 0 && imps >= MIN_IMPRESSIONS) {
      actions.push({
        type: 'pause_keyword',
        keyword: text,
        resource: kw.ad_group_criterion?.resource_name,
        reason: `Spent $${spend.toFixed(2)} with 0 conversions`,
      });
    }

    // Flag: high impressions, zero clicks (bad relevance)
    if (imps > 200 && clicks === 0) {
      actions.push({
        type: 'pause_keyword',
        keyword: text,
        resource: kw.ad_group_criterion?.resource_name,
        reason: `${imps} impressions, 0 clicks — poor relevance`,
      });
    }

    // Scale: good performer
    if (convs >= 2 && spend > 0) {
      const cpa = spend / convs;
      if (cpa <= TARGET_CPA) {
        insights.push(`🌟 "${text}" converting at $${cpa.toFixed(2)} CPA — top performer`);
      }
    }
  }

  return {
    totalSpend, totalClicks, totalImpressions, totalConversions,
    actions, insights,
    avgCpa: totalConversions > 0 ? totalSpend / totalConversions : null,
    avgCtr: totalImpressions > 0 ? (totalClicks / totalImpressions * 100) : 0,
  };
}

async function executeActions(actions) {
  let executed = 0;
  for (const action of actions) {
    try {
      if (action.type === 'pause_keyword' && action.resource) {
        await customer.adGroupCriteria.update([{
          resource_name: action.resource,
          status: enums.AdGroupCriterionStatus.PAUSED,
        }]);
        console.log(`   ⏸️  Paused: "${action.keyword}" — ${action.reason}`);
        executed++;
      }
    } catch (e) {
      console.log(`   ❌ Failed: "${action.keyword}" — ${e.message?.substring(0, 60)}`);
    }
  }
  return executed;
}

async function generateNewVariations(insights, metrics) {
  if (metrics.totalClicks < 50) return []; // Not enough data yet

  try {
    const topKeywords = metrics.keywords
      .filter(k => (k.metrics?.clicks || 0) > 0)
      .sort((a, b) => (b.metrics?.clicks || 0) - (a.metrics?.clicks || 0))
      .slice(0, 10)
      .map(k => k.ad_group_criterion?.keyword?.text);

    if (topKeywords.length < 3) return [];

    console.log('\n✍️  Generating new ad variations based on top performers...');
    const res = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: `Generate 3 new Google Ads headlines (max 30 chars) inspired by these top-performing keywords. Return JSON: { "headlines": ["", "", ""] }` },
        { role: 'user', content: `Top keywords: ${topKeywords.join(', ')}` },
      ],
      response_format: { type: 'json_object' },
    });
    const result = JSON.parse(res.choices[0].message.content);
    console.log(`   ✅ Generated ${result.headlines.length} new headlines`);
    return result.headlines;
  } catch {
    return [];
  }
}

function buildReport(analysis, actionsExecuted, newHeadlines) {
  const timestamp = new Date().toISOString();
  const report = {
    timestamp,
    summary: {
      totalSpend: `$${analysis.totalSpend.toFixed(2)}`,
      totalClicks: analysis.totalClicks,
      totalImpressions: analysis.totalImpressions,
      totalConversions: analysis.totalConversions,
      avgCpa: analysis.avgCpa ? `$${analysis.avgCpa.toFixed(2)}` : 'N/A',
      avgCtr: `${analysis.avgCtr.toFixed(2)}%`,
    },
    actionsPlanned: analysis.actions.length,
    actionsExecuted,
    insights: analysis.insights,
    newHeadlines,
  };

  // Save log
  const logFile = `${LOG_DIR}/optimize-${timestamp.split('T')[0]}-${Date.now()}.json`;
  writeFileSync(logFile, JSON.stringify(report, null, 2));

  // Append to action history
  const historyFile = './output/action-history.json';
  let history = [];
  if (existsSync(historyFile)) {
    try { history = JSON.parse(readFileSync(historyFile, 'utf8')); } catch {}
  }
  history.push({
    timestamp,
    actions: analysis.actions.map(a => ({ type: a.type, keyword: a.keyword, reason: a.reason })),
    metrics: report.summary,
  });
  writeFileSync(historyFile, JSON.stringify(history, null, 2));

  return report;
}

async function main() {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`🤖 AI AD ENGINE — OPTIMIZATION CYCLE`);
  console.log(`⏰ ${new Date().toISOString()}`);
  console.log(`${'='.repeat(60)}\n`);

  // 1. Pull metrics
  const metrics = await pullMetrics();

  // 2. Analyze
  console.log('\n🧠 Analyzing performance...');
  const analysis = analyzeMetrics(metrics);
  analysis.keywords = metrics.keywords; // Pass through for variation generation

  // 3. Execute optimizations
  let executed = 0;
  if (analysis.actions.length > 0) {
    console.log(`\n⚡ Executing ${analysis.actions.length} optimizations...`);
    executed = await executeActions(analysis.actions);
  } else {
    console.log('\n✅ No optimizations needed — campaigns are healthy');
  }

  // 4. Generate new variations if we have enough data
  const newHeadlines = await generateNewVariations(analysis.insights, { ...metrics, ...analysis });

  // 5. Build & save report
  const report = buildReport(analysis, executed, newHeadlines);

  // 6. Print summary
  console.log(`\n${'='.repeat(60)}`);
  console.log('📊 OPTIMIZATION REPORT');
  console.log(`${'='.repeat(60)}`);
  console.log(`Total Spend: ${report.summary.totalSpend}`);
  console.log(`Clicks: ${report.summary.totalClicks} | Impressions: ${report.summary.totalImpressions}`);
  console.log(`CTR: ${report.summary.avgCtr} | CPA: ${report.summary.avgCpa}`);
  console.log(`Conversions: ${report.summary.totalConversions}`);
  console.log(`Actions: ${executed}/${analysis.actions.length} executed`);
  if (analysis.insights.length) {
    console.log('\n💡 Insights:');
    analysis.insights.forEach(i => console.log(`   ${i}`));
  }
  if (newHeadlines.length) {
    console.log('\n✍️  New headlines generated:');
    newHeadlines.forEach(h => console.log(`   → "${h}"`));
  }
  console.log(`\n✅ Log saved. Next cycle in 4 hours.`);
  console.log(`${'='.repeat(60)}\n`);

  return report;
}

main().catch(console.error);
