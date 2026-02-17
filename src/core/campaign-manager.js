/**
 * Campaign Manager - Interface to ad platforms
 * 
 * Handles all CRUD operations for campaigns, ad groups, ads, and keywords
 * across multiple platforms. Currently supports Google Ads.
 */

export class CampaignManager {
  constructor(config) {
    this.config = config;
    this.platforms = {};
  }

  /**
   * Initialize platform connections
   */
  async init() {
    if (this.config.google) {
      const { GoogleAdsClient } = await import('../platforms/google-ads.js');
      this.platforms.google = new GoogleAdsClient(this.config.google);
      await this.platforms.google.init();
    }
    // Future: Meta, TikTok, etc.
  }

  /**
   * Create campaigns from generated ad variations
   */
  async createFromVariations(adVariations, options = {}) {
    const results = [];

    // Group ads by platform
    const byPlatform = {};
    for (const ad of adVariations) {
      const platform = ad.platform || 'google';
      if (!byPlatform[platform]) byPlatform[platform] = [];
      byPlatform[platform].push(ad);
    }

    for (const [platform, ads] of Object.entries(byPlatform)) {
      if (!this.platforms[platform]) {
        console.warn(`Platform ${platform} not configured, skipping ${ads.length} ads`);
        continue;
      }

      const result = await this.platforms[platform].createCampaign({
        name: `${options.productName || 'AI Engine'} - ${new Date().toISOString().split('T')[0]}`,
        budget: options.budget,
        locations: options.locations,
        ads,
        keywords: options.keywords,
      });

      results.push({ platform, ...result });
    }

    return results;
  }

  /**
   * Get metrics from all platforms
   */
  async getMetrics(dateRange = 'LAST_7_DAYS') {
    const allMetrics = {
      campaigns: [],
      adGroups: [],
      ads: [],
      keywords: [],
    };

    for (const [platform, client] of Object.entries(this.platforms)) {
      const metrics = await client.getMetrics(dateRange);
      allMetrics.campaigns.push(...metrics.campaigns.map(c => ({ ...c, platform })));
      allMetrics.adGroups.push(...metrics.adGroups.map(a => ({ ...a, platform })));
      allMetrics.ads.push(...metrics.ads.map(a => ({ ...a, platform })));
      allMetrics.keywords.push(...metrics.keywords.map(k => ({ ...k, platform })));
    }

    return allMetrics;
  }

  /**
   * Add new ad variations to existing campaigns
   */
  async addVariations(newAds) {
    const actions = [];
    for (const ad of newAds) {
      const platform = ad.platform || 'google';
      if (this.platforms[platform]) {
        const result = await this.platforms[platform].addAd(ad);
        actions.push({ type: 'add_variation', platform, ...result });
      }
    }
    return actions;
  }

  /**
   * Pause an ad
   */
  async pauseAd(platform, adId) {
    return this.platforms[platform]?.pauseAd(adId);
  }

  /**
   * Update bid for a keyword
   */
  async updateBid(platform, keywordId, newBid) {
    return this.platforms[platform]?.updateBid(keywordId, newBid);
  }
}
