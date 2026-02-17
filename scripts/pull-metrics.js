import 'dotenv/config';
import { GoogleAdsApi } from 'google-ads-api';

const client = new GoogleAdsApi({
  client_id: process.env.GOOGLE_ADS_CLIENT_ID,
  client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET,
  developer_token: process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
});

const customer = client.Customer({
  customer_id: process.env.GOOGLE_ADS_CUSTOMER_ID,
  login_customer_id: process.env.GOOGLE_ADS_MANAGER_ID,
  refresh_token: process.env.GOOGLE_ADS_REFRESH_TOKEN,
});

console.log('📊 Pulling live campaign data...\n');

// Campaigns
const campaigns = await customer.query(`
  SELECT 
    campaign.id, campaign.name, campaign.status,
    campaign_budget.amount_micros,
    metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.ctr
  FROM campaign
  WHERE campaign.status != 'REMOVED'
`);

console.log('📋 CAMPAIGNS:');
campaigns.forEach(c => {
  const budget = c.campaign_budget?.amount_micros ? (c.campaign_budget.amount_micros / 1_000_000).toFixed(2) : 'N/A';
  const cost = c.metrics?.cost_micros ? (c.metrics.cost_micros / 1_000_000).toFixed(2) : '0.00';
  console.log(`  ${c.campaign.name}`);
  console.log(`    Status: ${c.campaign.status} | Budget: $${budget}/day`);
  console.log(`    Impressions: ${c.metrics?.impressions || 0} | Clicks: ${c.metrics?.clicks || 0} | Cost: $${cost}`);
  console.log(`    CTR: ${((c.metrics?.ctr || 0) * 100).toFixed(2)}% | Conversions: ${c.metrics?.conversions || 0}`);
});

// Ads
const ads = await customer.query(`
  SELECT
    ad_group_ad.ad.responsive_search_ad.headlines,
    ad_group_ad.ad.responsive_search_ad.descriptions,
    ad_group_ad.status, ad_group_ad.policy_summary.approval_status,
    metrics.impressions, metrics.clicks, metrics.cost_micros
  FROM ad_group_ad
  WHERE ad_group_ad.status != 'REMOVED'
`);

console.log('\n📝 ADS:');
ads.forEach((a, i) => {
  const headlines = a.ad_group_ad?.ad?.responsive_search_ad?.headlines?.map(h => h.text) || [];
  const status = a.ad_group_ad?.policy_summary?.approval_status || a.ad_group_ad?.status;
  console.log(`  Ad ${i+1}: ${headlines.slice(0, 3).join(' | ')}`);
  console.log(`    Status: ${status} | Impressions: ${a.metrics?.impressions || 0} | Clicks: ${a.metrics?.clicks || 0}`);
});

// Keywords  
const keywords = await customer.query(`
  SELECT
    ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type,
    metrics.impressions, metrics.clicks, metrics.cost_micros
  FROM keyword_view
`);

console.log('\n🔑 KEYWORDS:');
keywords.forEach(k => {
  const cost = k.metrics?.cost_micros ? (k.metrics.cost_micros / 1_000_000).toFixed(2) : '0.00';
  console.log(`  [${k.ad_group_criterion?.keyword?.match_type}] ${k.ad_group_criterion?.keyword?.text} — Imp: ${k.metrics?.impressions || 0} | Clicks: ${k.metrics?.clicks || 0} | Cost: $${cost}`);
});

console.log('\n✅ Live data pull complete');
