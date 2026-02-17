/**
 * Generate ad copy + product profile + keywords for TutCity
 * Standalone script — doesn't need Google Ads API
 */

import 'dotenv/config';
import { Copywriter } from '../src/ai/copywriter.js';
import { SiteScraper } from '../src/ai/site-scraper.js';
import { writeFileSync } from 'fs';

const config = { openaiKey: process.env.OPENAI_API_KEY };

async function main() {
  console.log('🔍 Scraping TutCity...');
  const scraper = new SiteScraper();
  const siteData = await scraper.analyze('https://tutcity.org');
  console.log(`   Scraped ${siteData.pages.length} pages\n`);

  console.log('🧠 Building product profile...');
  const copywriter = new Copywriter(config);
  const profile = await copywriter.buildProductProfile(siteData);
  console.log(`   Product: ${profile.productName}`);
  console.log(`   Category: ${profile.category}`);
  console.log(`   Audiences: ${profile.targetAudiences?.length || 0}`);
  console.log(`   USPs: ${profile.uniqueSellingPoints?.length || 0}\n`);

  console.log('✍️  Generating 10 ad variations...');
  const ads = await copywriter.generateAds(profile, { platforms: ['google'], count: 10 });
  console.log(`   Generated ${ads.length} ads\n`);

  console.log('🔑 Generating keywords...');
  const keywords = await copywriter.generateKeywords(profile, { count: 50 });
  console.log(`   Generated ${keywords.keywords?.length || 0} keywords`);
  console.log(`   Negative keywords: ${keywords.negativeKeywords?.length || 0}\n`);

  // Save everything
  const output = { profile, ads, keywords, siteData, generatedAt: new Date().toISOString() };
  writeFileSync('output/tutcity-campaign.json', JSON.stringify(output, null, 2));

  // Print human-readable summary
  console.log('\n' + '='.repeat(60));
  console.log('📋 PRODUCT PROFILE');
  console.log('='.repeat(60));
  console.log(JSON.stringify(profile, null, 2));

  console.log('\n' + '='.repeat(60));
  console.log('📝 AD VARIATIONS');
  console.log('='.repeat(60));
  ads.forEach((ad, i) => {
    console.log(`\n--- Ad ${i + 1} (${ad.angle || ad.targetAudience}) ---`);
    console.log(`H1: ${ad.headline1}`);
    console.log(`H2: ${ad.headline2}`);
    console.log(`H3: ${ad.headline3}`);
    console.log(`D1: ${ad.description1}`);
    console.log(`D2: ${ad.description2}`);
  });

  console.log('\n' + '='.repeat(60));
  console.log('🔑 TOP KEYWORDS');
  console.log('='.repeat(60));
  keywords.keywords?.slice(0, 20).forEach(kw => {
    console.log(`  [${kw.matchType}] ${kw.text} — intent: ${kw.intent}, est CPC: $${kw.estimatedCpc}`);
  });

  console.log('\n✅ Full output saved to output/tutcity-campaign.json');
}

main().catch(console.error);
