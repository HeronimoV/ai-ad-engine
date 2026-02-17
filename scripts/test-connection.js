import 'dotenv/config';
import { GoogleAdsApi } from 'google-ads-api';

const client = new GoogleAdsApi({
  client_id: process.env.GOOGLE_ADS_CLIENT_ID,
  client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET,
  developer_token: process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
});

const customer = client.Customer({
  customer_id: process.env.GOOGLE_ADS_CUSTOMER_ID,
  refresh_token: process.env.GOOGLE_ADS_REFRESH_TOKEN,
});

console.log('🔌 Testing Google Ads API connection...');

try {
  // Try listing accessible customers first
  const customers = await client.listAccessibleCustomers(process.env.GOOGLE_ADS_REFRESH_TOKEN);
  console.log('✅ Connected! Accessible accounts:', customers);
} catch (e) {
  console.log('❌ listAccessibleCustomers error:', e.message);
}

try {
  // Try querying campaigns
  const campaigns = await customer.query(`
    SELECT campaign.id, campaign.name, campaign.status
    FROM campaign
    ORDER BY campaign.id
    LIMIT 10
  `);
  console.log(`✅ Found ${campaigns.length} campaigns:`);
  campaigns.forEach(c => {
    console.log(`   - ${c.campaign.name} (${c.campaign.status})`);
  });
} catch (e) {
  console.log('❌ Campaign query error:', e.message?.substring(0, 200));
}
