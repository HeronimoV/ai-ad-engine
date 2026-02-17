import 'dotenv/config';
import { GoogleAdsApi, enums } from 'google-ads-api';

const client = new GoogleAdsApi({
  client_id: process.env.GOOGLE_ADS_CLIENT_ID,
  client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET,
  developer_token: process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
});

const customer = client.Customer({
  customer_id: '7710311903',
  refresh_token: process.env.GOOGLE_ADS_REFRESH_TOKEN,
});

const AD_GROUP = 'customers/7710311903/adGroups/194830710433';

// Keywords to pause (too broad or freebie seekers)
const keywordsToPause = [
  '194830710433~10242421',  // math
  '194830710433~10242441',  // addition
  '194830710433~14385080',  // subtraction
  '194830710433~10379801',  // elementary
  '194830710433~11377720',  // highschool
  '194830710433~105789074', // middleschool
  '194830710433~314178098', // free geometry
  '194830710433~542808562305', // math dilemma
  '194830710433~312833633891', // math issues
  '194830710433~763942505169', // a problem in mathematics
  '194830710433~412317481185', // a mathematical problem
  '194830710433~296083582542', // mathematical problem
];

console.log('⏸️  Pausing low-quality keywords...');
for (const kwId of keywordsToPause) {
  try {
    await customer.adGroupCriteria.update([{
      resource_name: `customers/7710311903/adGroupCriteria/${kwId}`,
      status: enums.AdGroupCriterionStatus.PAUSED,
    }]);
    console.log(`   ✅ Paused: ${kwId}`);
  } catch (e) {
    console.log(`   ❌ Failed to pause ${kwId}: ${e.message?.substring(0, 100)}`);
  }
}

// Add negative keywords to campaign
console.log('\n🚫 Adding negative keywords...');
const negativeKeywords = ['free', 'definition', 'meme', 'game', 'games', 'worksheet', 'pdf', 'wikipedia', 'what is'];
for (const nk of negativeKeywords) {
  try {
    await customer.campaignCriteria.create([{
      campaign: 'customers/7710311903/campaigns/23565903831',
      keyword: {
        text: nk,
        match_type: enums.KeywordMatchType.BROAD,
      },
      negative: true,
    }]);
    console.log(`   ✅ Added negative: "${nk}"`);
  } catch (e) {
    console.log(`   ❌ Failed negative "${nk}": ${e.message?.substring(0, 100)}`);
  }
}

// Add high-intent keywords
console.log('\n➕ Adding high-intent keywords...');
const newKeywords = [
  { text: 'online math tutor', match: enums.KeywordMatchType.PHRASE },
  { text: 'math tutoring service', match: enums.KeywordMatchType.PHRASE },
  { text: 'geometry tutor online', match: enums.KeywordMatchType.PHRASE },
  { text: 'algebra help online', match: enums.KeywordMatchType.PHRASE },
  { text: 'math homework help', match: enums.KeywordMatchType.PHRASE },
  { text: 'online math tutoring', match: enums.KeywordMatchType.EXACT },
  { text: 'math tutor for kids', match: enums.KeywordMatchType.PHRASE },
  { text: 'geometry homework help', match: enums.KeywordMatchType.PHRASE },
  { text: 'algebra tutoring online', match: enums.KeywordMatchType.PHRASE },
  { text: 'math test prep', match: enums.KeywordMatchType.PHRASE },
  { text: 'trigonometry tutor', match: enums.KeywordMatchType.EXACT },
  { text: 'pre calculus tutor', match: enums.KeywordMatchType.EXACT },
  { text: 'homeschool math curriculum', match: enums.KeywordMatchType.EXACT },
  { text: 'math tutor online 24/7', match: enums.KeywordMatchType.PHRASE },
  { text: 'affordable math tutor', match: enums.KeywordMatchType.PHRASE },
];

for (const kw of newKeywords) {
  try {
    await customer.adGroupCriteria.create([{
      ad_group: AD_GROUP,
      keyword: {
        text: kw.text,
        match_type: kw.match,
      },
      status: enums.AdGroupCriterionStatus.ENABLED,
    }]);
    console.log(`   ✅ Added: [${kw.match === 2 ? 'exact' : 'phrase'}] "${kw.text}"`);
  } catch (e) {
    console.log(`   ❌ Failed "${kw.text}": ${e.message?.substring(0, 100)}`);
  }
}

console.log('\n🏁 Optimization complete!');
