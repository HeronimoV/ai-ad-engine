/**
 * Ad Engine - Entry Point
 * 
 * Usage:
 *   node src/index.js onboard <url>     → Analyze site & generate initial campaigns
 *   node src/index.js optimize           → Run one optimization cycle
 *   node src/index.js start              → Start autonomous mode
 *   node src/index.js report             → Generate current report
 */

import 'dotenv/config';
import { AdEngine } from './core/engine.js';

const config = {
  targetCpa: 20, // Target $20 per subscriber
  subscriptionPrice: 39.99,
  openaiKey: process.env.OPENAI_API_KEY,
  google: {
    clientId: process.env.GOOGLE_ADS_CLIENT_ID,
    clientSecret: process.env.GOOGLE_ADS_CLIENT_SECRET,
    developerToken: process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
    refreshToken: process.env.GOOGLE_ADS_REFRESH_TOKEN,
    customerId: process.env.GOOGLE_ADS_CUSTOMER_ID,
    finalUrl: 'https://tutcity.org',
  },
  optimizerRules: {
    killThreshold: 3,
    scaleMinConversions: 3,
    scaleMultiplier: 1.5,
    minImpressions: 100,
  },
};

const engine = new AdEngine(config);
const command = process.argv[2] || 'help';

async function main() {
  switch (command) {
    case 'onboard': {
      const url = process.argv[3] || 'https://tutcity.org';
      console.log(`\n🚀 Onboarding ${url}...\n`);
      const result = await engine.onboard(url, {
        platforms: ['google'],
        dailyBudget: 15,
        variationCount: 10,
      });
      console.log('\n✅ Onboarding complete!');
      console.log(`   Product: ${result.productProfile.productName}`);
      console.log(`   Audiences: ${result.productProfile.targetAudiences?.length || 0}`);
      console.log(`   Ad variations: ${result.adVariations.length}`);
      console.log(`   Campaigns created: ${result.campaigns.length}`);
      break;
    }

    case 'optimize': {
      await engine.campaignManager.init();
      const report = await engine.optimizationCycle();
      console.log('\nReport:', JSON.stringify(report, null, 2));
      break;
    }

    case 'start': {
      await engine.campaignManager.init();
      await engine.startAutonomous(4); // Every 4 hours
      console.log('Press Ctrl+C to stop');
      break;
    }

    case 'report': {
      await engine.campaignManager.init();
      const metrics = await engine.campaignManager.getMetrics();
      const analysis = await engine.optimizer.analyze(metrics);
      const report = await engine.reporter.generate(metrics, analysis, []);
      console.log('\nChat format:\n', engine.reporter.formatForChat(report));
      break;
    }

    default:
      console.log(`
🤖 Ad Engine - AI-Powered Autonomous Ad Campaigns

Commands:
  onboard <url>  → Scrape site, understand product, generate campaigns
  optimize       → Run one optimization cycle
  start          → Start autonomous optimization (every 4h)
  report         → Generate performance report

Setup:
  1. Copy .env.example to .env
  2. Add your Google Ads API credentials
  3. Add your OpenAI API key
  4. Run: node src/index.js onboard https://tutcity.org
      `);
  }
}

main().catch(console.error);
