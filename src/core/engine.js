/**
 * Ad Engine Core - The Brain
 * 
 * Orchestrates the entire autonomous ad optimization loop:
 * 1. Scrape site → understand the product
 * 2. Generate ad copy variations
 * 3. Create/manage campaigns via platform APIs
 * 4. Monitor performance metrics
 * 5. Optimize: pause losers, scale winners, generate new variations
 * 6. Report results
 */

import { Optimizer } from './optimizer.js';
import { CampaignManager } from './campaign-manager.js';
import { Copywriter } from '../ai/copywriter.js';
import { SiteScraper } from '../ai/site-scraper.js';
import { Reporter } from './reporter.js';

export class AdEngine {
  constructor(config) {
    this.config = config;
    this.optimizer = new Optimizer(config);
    this.campaignManager = new CampaignManager(config);
    this.copywriter = new Copywriter(config);
    this.scraper = new SiteScraper();
    this.reporter = new Reporter(config);
  }

  /**
   * Onboard a new site — scrape it, understand the product, generate initial campaigns
   */
  async onboard(siteUrl, options = {}) {
    console.log(`🔍 Scraping ${siteUrl}...`);
    const siteData = await this.scraper.analyze(siteUrl);
    
    console.log(`🧠 Understanding product...`);
    const productProfile = await this.copywriter.buildProductProfile(siteData);
    
    console.log(`✍️  Generating ad copy variations...`);
    const adVariations = await this.copywriter.generateAds(productProfile, {
      platforms: options.platforms || ['google'],
      count: options.variationCount || 10,
    });

    console.log(`🚀 Creating campaigns...`);
    const campaigns = await this.campaignManager.createFromVariations(adVariations, {
      budget: options.dailyBudget || 15,
      locations: options.locations || ['US'],
      ...options,
    });

    return {
      siteData,
      productProfile,
      adVariations,
      campaigns,
    };
  }

  /**
   * Run one optimization cycle — this is what runs every few hours autonomously
   */
  async optimizationCycle() {
    console.log(`\n⚡ Running optimization cycle at ${new Date().toISOString()}`);
    
    // 1. Pull latest metrics from all platforms
    const metrics = await this.campaignManager.getMetrics();
    
    // 2. Analyze performance
    const analysis = await this.optimizer.analyze(metrics);
    
    // 3. Execute optimizations
    const actions = await this.optimizer.execute(analysis);
    
    // 4. Generate new ad variations if needed
    if (analysis.needsNewVariations) {
      const newAds = await this.copywriter.generateVariations(analysis.topPerformers);
      actions.push(...await this.campaignManager.addVariations(newAds));
    }
    
    // 5. Generate report
    const report = await this.reporter.generate(metrics, analysis, actions);
    
    console.log(`✅ Cycle complete. ${actions.length} actions taken.`);
    return report;
  }

  /**
   * Start the autonomous loop
   */
  async startAutonomous(intervalHours = 4) {
    console.log(`🤖 Ad Engine starting autonomous mode (every ${intervalHours}h)`);
    
    // Run immediately
    await this.optimizationCycle();
    
    // Then schedule
    const intervalMs = intervalHours * 60 * 60 * 1000;
    this.interval = setInterval(() => this.optimizationCycle(), intervalMs);
    
    return this;
  }

  stop() {
    if (this.interval) clearInterval(this.interval);
    console.log('🛑 Ad Engine stopped');
  }
}
