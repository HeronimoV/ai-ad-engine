import 'dotenv/config';
import { GoogleAdsApi, enums, ResourceNames } from 'google-ads-api';

const client = new GoogleAdsApi({
  client_id: process.env.GOOGLE_ADS_CLIENT_ID,
  client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET,
  developer_token: process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
});

const customer = client.Customer({
  customer_id: '7710311903',
  refresh_token: process.env.GOOGLE_ADS_REFRESH_TOKEN,
});

const CUSTOMER_ID = '7710311903';

async function main() {
  console.log('🚀 Launching Peptide Playbook campaign...\n');

  // 1. Create campaign budget ($15/day)
  console.log('💰 Creating budget...');
  const budgets = await customer.campaignBudgets.create([{
    name: `Peptide Playbook Budget - ${new Date().toISOString().split('T')[0]}`,
    amount_micros: 15_000_000, // $15
    delivery_method: enums.BudgetDeliveryMethod.STANDARD,
  }]);
  const budgetResource = budgets.results[0].resource_name;
  console.log(`   ✅ Budget created: $15/day`);

  // 2. Create campaign
  console.log('📋 Creating campaign...');
  const campaigns = await customer.campaigns.create([{
    name: 'Peptide Playbook - AI Engine',
    campaign_budget: budgetResource,
    advertising_channel_type: enums.AdvertisingChannelType.SEARCH,
    status: enums.CampaignStatus.ENABLED,
    network_settings: {
      target_google_search: true,
      target_search_network: false,
      target_content_network: false,
    },
    bidding_strategy_type: enums.BiddingStrategyType.MAXIMIZE_CLICKS,
    geo_target_type_setting: {
      positive_geo_target_type: enums.PositiveGeoTargetType.PRESENCE_OR_INTEREST,
    },
  }]);
  const campaignResource = campaigns.results[0].resource_name;
  console.log(`   ✅ Campaign created: "Peptide Playbook - AI Engine"`);

  // 3. Set location targeting (US)
  console.log('📍 Setting location targeting...');
  await customer.campaignCriteria.create([{
    campaign: campaignResource,
    location: { geo_target_constant: 'geoTargetConstants/2840' }, // US
  }]);
  console.log(`   ✅ Targeting: United States`);

  // 4. Create ad group
  console.log('📁 Creating ad group...');
  const adGroups = await customer.adGroups.create([{
    name: 'Peptide Playbook - Main',
    campaign: campaignResource,
    status: enums.AdGroupStatus.ENABLED,
    type: enums.AdGroupType.SEARCH_STANDARD,
  }]);
  const adGroupResource = adGroups.results[0].resource_name;
  console.log(`   ✅ Ad group created`);

  // 5. Create responsive search ad
  console.log('📝 Creating ads...');
  await customer.ads.create([{
    ad_group: adGroupResource,
    status: enums.AdGroupAdStatus.ENABLED,
    ad: {
      responsive_search_ad: {
        headlines: [
          { text: 'Explore 100+ Peptides', pinned_field: enums.ServedAssetFieldType.HEADLINE_1 },
          { text: 'Best Anti-Aging Peptides' },
          { text: 'Peptide Dosage Guide' },
          { text: 'BPC-157 Complete Guide' },
          { text: 'Build Your Peptide Stack' },
          { text: 'Peptides for Weight Loss' },
          { text: 'Free Peptide Quiz' },
          { text: 'Research-Backed Profiles' },
        ],
        descriptions: [
          { text: 'Research-backed profiles on 100+ peptides. Dosages, mechanisms, side effects & studies.' },
          { text: 'Take our free quiz and get personalized peptide recommendations based on your goals.' },
          { text: 'Explore the complete peptide encyclopedia. From BPC-157 to Epithalon, all in one place.' },
        ],
      },
      final_urls: ['https://peptideplaybook.health'],
    },
  }]);
  console.log(`   ✅ Ad created with 8 headlines + 3 descriptions`);

  // 6. Add keywords
  console.log('🔑 Adding keywords...');
  const keywords = [
    // High intent - exact match
    { text: 'peptide guide', match_type: enums.KeywordMatchType.EXACT },
    { text: 'BPC-157 dosage', match_type: enums.KeywordMatchType.EXACT },
    { text: 'best peptides for muscle growth', match_type: enums.KeywordMatchType.EXACT },
    { text: 'anti-aging peptides', match_type: enums.KeywordMatchType.EXACT },
    { text: 'peptides for weight loss', match_type: enums.KeywordMatchType.EXACT },
    { text: 'peptide stack builder', match_type: enums.KeywordMatchType.EXACT },
    { text: 'semaglutide guide', match_type: enums.KeywordMatchType.EXACT },
    { text: 'GHK-Cu benefits', match_type: enums.KeywordMatchType.EXACT },
    { text: 'Epithalon guide', match_type: enums.KeywordMatchType.EXACT },
    { text: 'tirzepatide research', match_type: enums.KeywordMatchType.EXACT },
    // High intent - phrase match
    { text: 'peptide dosage guide', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'best peptides for bodybuilding', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'peptide side effects', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'peptide research studies', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'longevity peptides', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'peptides for fat loss', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'peptide therapy benefits', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'weight loss peptides guide', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'muscle growth peptides', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'peptide encyclopedia', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'BPC-157 benefits', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'peptide combinations', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'peptide protocols', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'healing peptides', match_type: enums.KeywordMatchType.PHRASE },
    { text: 'anti-aging peptide guide', match_type: enums.KeywordMatchType.PHRASE },
  ];

  for (const kw of keywords) {
    try {
      await customer.adGroupCriteria.create([{
        ad_group: adGroupResource,
        keyword: { text: kw.text, match_type: kw.match_type },
        status: enums.AdGroupCriterionStatus.ENABLED,
      }]);
      console.log(`   ✅ [${kw.match_type === 2 ? 'exact' : 'phrase'}] "${kw.text}"`);
    } catch (e) {
      console.log(`   ❌ "${kw.text}": ${e.message?.substring(0, 80)}`);
    }
  }

  // 7. Add negative keywords
  console.log('\n🚫 Adding negative keywords...');
  const negatives = ['buy peptides', 'peptides for sale', 'cheap peptides', 'order peptides', 'peptide shop', 'peptide store', 'reddit', 'forum'];
  for (const nk of negatives) {
    try {
      await customer.campaignCriteria.create([{
        campaign: campaignResource,
        keyword: { text: nk, match_type: enums.KeywordMatchType.BROAD },
        negative: true,
      }]);
      console.log(`   ✅ Blocked: "${nk}"`);
    } catch (e) {
      console.log(`   ❌ "${nk}": ${e.message?.substring(0, 80)}`);
    }
  }

  console.log('\n🏁 PEPTIDE PLAYBOOK CAMPAIGN IS LIVE! 🎉');
  console.log('   Campaign: Peptide Playbook - AI Engine');
  console.log('   Budget: $15/day');
  console.log('   Keywords: 25 (10 exact + 15 phrase)');
  console.log('   Negatives: 8');
  console.log('   Ad: 8 headlines + 3 descriptions');
  console.log('   Targeting: US, Google Search only');
}

main().catch(e => {
  console.error('❌ Error:', e.errors?.[0]?.message || e.message);
  process.exit(1);
});
