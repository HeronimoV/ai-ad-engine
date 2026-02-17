/**
 * Google Ads Platform Client
 * 
 * Wraps the Google Ads API for campaign management.
 * Handles: campaign creation, ad management, keyword management,
 * metrics retrieval, bid adjustments.
 */

export class GoogleAdsClient {
  constructor(config) {
    this.config = config;
    this.client = null;
    this.customerId = config.customerId;
  }

  async init() {
    // Dynamic import to avoid breaking if not installed yet
    try {
      const { GoogleAdsApi } = await import('google-ads-api');
      
      const api = new GoogleAdsApi({
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        developer_token: this.config.developerToken,
      });

      this.client = api.Customer({
        customer_id: this.customerId,
        refresh_token: this.config.refreshToken,
      });

      console.log('✅ Google Ads API connected');
    } catch (e) {
      console.warn('⚠️  Google Ads API not available yet — running in dry-run mode');
      this.dryRun = true;
    }
  }

  /**
   * Create a full campaign with ad groups, ads, and keywords
   */
  async createCampaign({ name, budget, locations, ads, keywords }) {
    if (this.dryRun) {
      return this.dryRunCreateCampaign({ name, budget, locations, ads, keywords });
    }

    // 1. Create campaign budget
    const budgetResult = await this.client.campaignBudgets.create([{
      name: `${name} Budget`,
      amount_micros: budget * 1_000_000, // Convert to micros
      delivery_method: 'STANDARD',
    }]);

    // 2. Create campaign
    const campaignResult = await this.client.campaigns.create([{
      name,
      campaign_budget: budgetResult[0].resource_name,
      advertising_channel_type: 'SEARCH',
      status: 'ENABLED',
      network_settings: {
        target_google_search: true,
        target_search_network: false,
        target_content_network: false,
      },
      bidding_strategy_type: 'MAXIMIZE_CLICKS',
    }]);

    const campaignId = campaignResult[0].resource_name;

    // 3. Create ad group
    const adGroupResult = await this.client.adGroups.create([{
      name: `${name} - Main`,
      campaign: campaignId,
      status: 'ENABLED',
      type: 'SEARCH_STANDARD',
    }]);

    const adGroupId = adGroupResult[0].resource_name;

    // 4. Add responsive search ads
    for (const ad of ads) {
      await this.client.ads.create([{
        ad_group: adGroupId,
        ad: {
          responsive_search_ad: {
            headlines: [
              { text: ad.headline1, pinned_field: 'HEADLINE_1' },
              { text: ad.headline2 },
              { text: ad.headline3 },
            ],
            descriptions: [
              { text: ad.description1 },
              { text: ad.description2 },
            ],
          },
          final_urls: [this.config.finalUrl],
        },
        status: 'ENABLED',
      }]);
    }

    // 5. Add keywords
    if (keywords) {
      const keywordOps = keywords.map(kw => ({
        ad_group: adGroupId,
        keyword: {
          text: kw.text,
          match_type: (kw.matchType || 'BROAD').toUpperCase(),
        },
        status: 'ENABLED',
      }));
      await this.client.adGroupKeywords.create(keywordOps);
    }

    return {
      campaignId,
      adGroupId,
      adsCreated: ads.length,
      keywordsAdded: keywords?.length || 0,
    };
  }

  /**
   * Get performance metrics
   */
  async getMetrics(dateRange = 'LAST_7_DAYS') {
    if (this.dryRun) return this.dryRunMetrics();

    const campaigns = await this.client.report({
      entity: 'campaign',
      attributes: ['campaign.id', 'campaign.name', 'campaign.status'],
      metrics: ['metrics.impressions', 'metrics.clicks', 'metrics.cost_micros', 'metrics.conversions'],
      date_range: dateRange,
    });

    const ads = await this.client.report({
      entity: 'ad_group_ad',
      attributes: ['ad_group_ad.ad.id', 'ad_group_ad.status'],
      metrics: ['metrics.impressions', 'metrics.clicks', 'metrics.cost_micros', 'metrics.conversions', 'metrics.ctr'],
      date_range: dateRange,
    });

    const keywords = await this.client.report({
      entity: 'keyword_view',
      attributes: ['ad_group_criterion.keyword.text', 'ad_group_criterion.keyword.match_type'],
      metrics: ['metrics.impressions', 'metrics.clicks', 'metrics.cost_micros', 'metrics.conversions'],
      date_range: dateRange,
    });

    return {
      campaigns: campaigns.map(this.normalizeCampaign),
      adGroups: [],
      ads: ads.map(this.normalizeAd),
      keywords: keywords.map(this.normalizeKeyword),
    };
  }

  /**
   * Pause an ad
   */
  async pauseAd(adId) {
    if (this.dryRun) return { action: 'pause', adId, dryRun: true };
    return this.client.adGroupAds.update([{ resource_name: adId, status: 'PAUSED' }]);
  }

  /**
   * Add a new ad to existing ad group
   */
  async addAd(ad) {
    if (this.dryRun) return { action: 'add_ad', ad, dryRun: true };
    // Implementation similar to createCampaign step 4
    return { action: 'add_ad', adId: 'new' };
  }

  /**
   * Update keyword bid
   */
  async updateBid(keywordId, newBidMicros) {
    if (this.dryRun) return { action: 'update_bid', keywordId, newBidMicros, dryRun: true };
    return this.client.adGroupKeywords.update([{
      resource_name: keywordId,
      cpc_bid_micros: newBidMicros,
    }]);
  }

  // --- Normalizers ---
  normalizeCampaign(row) {
    return {
      id: row.campaign.id,
      name: row.campaign.name,
      status: row.campaign.status,
      impressions: row.metrics.impressions,
      clicks: row.metrics.clicks,
      cost: row.metrics.cost_micros / 1_000_000,
      conversions: row.metrics.conversions,
    };
  }

  normalizeAd(row) {
    return {
      id: row.ad_group_ad.ad.id,
      status: row.ad_group_ad.status,
      impressions: row.metrics.impressions,
      clicks: row.metrics.clicks,
      cost: row.metrics.cost_micros / 1_000_000,
      conversions: row.metrics.conversions,
      ctr: row.metrics.ctr,
    };
  }

  normalizeKeyword(row) {
    return {
      text: row.ad_group_criterion.keyword.text,
      matchType: row.ad_group_criterion.keyword.match_type,
      impressions: row.metrics.impressions,
      clicks: row.metrics.clicks,
      cost: row.metrics.cost_micros / 1_000_000,
      conversions: row.metrics.conversions,
    };
  }

  // --- Dry Run Mode ---
  dryRunCreateCampaign(opts) {
    console.log('🏜️  DRY RUN: Would create campaign:', opts.name);
    console.log(`   Budget: $${opts.budget}/day | Ads: ${opts.ads.length} | Keywords: ${opts.keywords?.length || 0}`);
    return { campaignId: 'dry-run', adGroupId: 'dry-run', adsCreated: opts.ads.length, dryRun: true };
  }

  dryRunMetrics() {
    return { campaigns: [], adGroups: [], ads: [], keywords: [] };
  }
}
