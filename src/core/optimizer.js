/**
 * Optimizer - The Decision Maker
 * 
 * Analyzes campaign performance and decides what to do:
 * - Pause underperformers (high spend, low/no conversions)
 * - Scale winners (good CPA, high conversion rate)
 * - Adjust bids based on performance patterns
 * - Identify when new ad variations are needed
 */

export class Optimizer {
  constructor(config) {
    this.config = config;
    this.rules = {
      // Kill an ad if it spends more than 3x target CPA with 0 conversions
      killThreshold: 3,
      // Scale an ad if CPA is under target and has 3+ conversions
      scaleMinConversions: 3,
      // Boost budget by this multiplier when scaling
      scaleMultiplier: 1.5,
      // Minimum impressions before making decisions
      minImpressions: 100,
      // Minimum days of data before making decisions
      minDataDays: 2,
      // Request new variations when top performer CTR drops below this
      variationRefreshCtrDrop: 0.15,
      ...config.optimizerRules,
    };
  }

  /**
   * Analyze metrics and produce actionable insights
   */
  async analyze(metrics) {
    const { campaigns, adGroups, ads, keywords } = metrics;
    
    const analysis = {
      timestamp: new Date().toISOString(),
      totalSpend: 0,
      totalConversions: 0,
      totalClicks: 0,
      totalImpressions: 0,
      avgCpa: 0,
      avgCtr: 0,
      adsToKill: [],
      adsToScale: [],
      keywordsToKill: [],
      keywordsToScale: [],
      budgetAdjustments: [],
      needsNewVariations: false,
      topPerformers: [],
      insights: [],
    };

    // Aggregate totals
    for (const campaign of campaigns) {
      analysis.totalSpend += campaign.cost;
      analysis.totalConversions += campaign.conversions;
      analysis.totalClicks += campaign.clicks;
      analysis.totalImpressions += campaign.impressions;
    }

    if (analysis.totalConversions > 0) {
      analysis.avgCpa = analysis.totalSpend / analysis.totalConversions;
    }
    if (analysis.totalImpressions > 0) {
      analysis.avgCtr = analysis.totalClicks / analysis.totalImpressions;
    }

    // Analyze individual ads
    for (const ad of ads) {
      if (ad.impressions < this.rules.minImpressions) continue;

      const cpa = ad.conversions > 0 ? ad.cost / ad.conversions : Infinity;
      const ctr = ad.impressions > 0 ? ad.clicks / ad.impressions : 0;
      const targetCpa = this.config.targetCpa || 20;

      // Kill: high spend, no results
      if (ad.cost > targetCpa * this.rules.killThreshold && ad.conversions === 0) {
        analysis.adsToKill.push({
          id: ad.id,
          reason: `Spent $${ad.cost.toFixed(2)} with 0 conversions (threshold: $${(targetCpa * this.rules.killThreshold).toFixed(2)})`,
          metrics: { cost: ad.cost, clicks: ad.clicks, ctr, conversions: ad.conversions },
        });
      }

      // Scale: good CPA with enough data
      if (ad.conversions >= this.rules.scaleMinConversions && cpa <= targetCpa) {
        analysis.adsToScale.push({
          id: ad.id,
          reason: `CPA $${cpa.toFixed(2)} with ${ad.conversions} conversions — scaling`,
          metrics: { cost: ad.cost, clicks: ad.clicks, ctr, conversions: ad.conversions, cpa },
        });
        analysis.topPerformers.push(ad);
      }
    }

    // Analyze keywords
    for (const kw of keywords) {
      if (kw.impressions < this.rules.minImpressions) continue;

      const cpa = kw.conversions > 0 ? kw.cost / kw.conversions : Infinity;
      const targetCpa = this.config.targetCpa || 20;

      if (kw.cost > targetCpa * this.rules.killThreshold && kw.conversions === 0) {
        analysis.keywordsToKill.push({
          keyword: kw.text,
          reason: `Spent $${kw.cost.toFixed(2)} with 0 conversions`,
          metrics: { cost: kw.cost, clicks: kw.clicks, impressions: kw.impressions },
        });
      }

      if (kw.conversions >= 2 && cpa <= targetCpa * 0.8) {
        analysis.keywordsToScale.push({
          keyword: kw.text,
          reason: `Strong performer: CPA $${cpa.toFixed(2)}`,
          metrics: { cost: kw.cost, clicks: kw.clicks, conversions: kw.conversions, cpa },
        });
      }
    }

    // Check if we need new variations
    if (analysis.topPerformers.length > 0) {
      const avgTopCtr = analysis.topPerformers.reduce((sum, a) => sum + (a.clicks / a.impressions), 0) / analysis.topPerformers.length;
      if (avgTopCtr < analysis.avgCtr * (1 - this.rules.variationRefreshCtrDrop)) {
        analysis.needsNewVariations = true;
        analysis.insights.push('Top performers CTR declining — generating fresh ad variations');
      }
    }

    // Generate insights
    if (analysis.adsToKill.length > 0) {
      analysis.insights.push(`${analysis.adsToKill.length} underperforming ads identified for removal`);
    }
    if (analysis.adsToScale.length > 0) {
      analysis.insights.push(`${analysis.adsToScale.length} high-performing ads ready to scale`);
    }
    if (analysis.totalConversions > 0) {
      analysis.insights.push(`Average CPA: $${analysis.avgCpa.toFixed(2)} | Target: $${this.config.targetCpa || 20}`);
    }

    return analysis;
  }

  /**
   * Execute optimization actions based on analysis
   */
  async execute(analysis) {
    const actions = [];

    // Pause underperformers
    for (const ad of analysis.adsToKill) {
      actions.push({
        type: 'pause_ad',
        adId: ad.id,
        reason: ad.reason,
      });
    }

    // Pause bad keywords
    for (const kw of analysis.keywordsToKill) {
      actions.push({
        type: 'pause_keyword',
        keyword: kw.keyword,
        reason: kw.reason,
      });
    }

    // Scale winners
    for (const ad of analysis.adsToScale) {
      actions.push({
        type: 'scale_ad',
        adId: ad.id,
        multiplier: this.rules.scaleMultiplier,
        reason: ad.reason,
      });
    }

    return actions;
  }
}
