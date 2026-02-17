/**
 * AI Copywriter - Generates and evolves ad copy
 * 
 * Uses LLMs to:
 * - Understand a product from its website
 * - Generate targeted ad copy for different platforms
 * - Create variations based on top performers
 * - Adapt tone for different audiences (students vs parents, etc.)
 */

import OpenAI from 'openai';

export class Copywriter {
  constructor(config) {
    this.config = config;
    this.openai = new OpenAI({ apiKey: config.openaiKey || process.env.OPENAI_API_KEY });
  }

  /**
   * Build a product profile from scraped site data
   */
  async buildProductProfile(siteData) {
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a marketing analyst. Analyze the following website data and create a product profile. Return JSON with:
- productName: string
- category: string  
- targetAudiences: array of audience objects with {name, painPoints, desires, searchTerms}
- uniqueSellingPoints: array of strings
- pricing: string
- tone: string (the brand's voice)
- competitors: array of likely competitor types`,
        },
        {
          role: 'user',
          content: `Website data:\n${JSON.stringify(siteData, null, 2)}`,
        },
      ],
      response_format: { type: 'json_object' },
    });

    return JSON.parse(response.choices[0].message.content);
  }

  /**
   * Generate ad copy variations for a product
   */
  async generateAds(productProfile, options = {}) {
    const { platforms = ['google'], count = 10 } = options;
    const ads = [];

    for (const platform of platforms) {
      const constraints = this.getPlatformConstraints(platform);
      
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are an elite performance marketing copywriter. Generate ${count} ad variations for ${platform}. 
            
Platform constraints:
${JSON.stringify(constraints, null, 2)}

For each ad, target a different audience segment or angle. Be specific, use numbers, create urgency. No generic filler.

Return JSON: { "ads": [{ "headline1": "", "headline2": "", "headline3": "", "description1": "", "description2": "", "targetAudience": "", "angle": "" }] }`,
          },
          {
            role: 'user',
            content: `Product profile:\n${JSON.stringify(productProfile, null, 2)}`,
          },
        ],
        response_format: { type: 'json_object' },
      });

      const generated = JSON.parse(response.choices[0].message.content);
      ads.push(...generated.ads.map(ad => ({ ...ad, platform })));
    }

    return ads;
  }

  /**
   * Generate new variations inspired by top performers
   */
  async generateVariations(topPerformers) {
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a performance marketing copywriter. Analyze these top-performing ads and create 5 new variations that build on what's working. Iterate on winning angles, try related hooks, but keep what converts.

Return JSON: { "ads": [{ "headline1": "", "headline2": "", "headline3": "", "description1": "", "description2": "", "inspiration": "which ad inspired this and why" }] }`,
        },
        {
          role: 'user',
          content: `Top performing ads:\n${JSON.stringify(topPerformers, null, 2)}`,
        },
      ],
      response_format: { type: 'json_object' },
    });

    return JSON.parse(response.choices[0].message.content).ads;
  }

  /**
   * Generate keywords for a product
   */
  async generateKeywords(productProfile, options = {}) {
    const { count = 50 } = options;
    
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a Google Ads keyword research expert. Generate ${count} keywords organized by match type and intent level.

Return JSON: {
  "keywords": [
    { "text": "", "matchType": "exact|phrase|broad", "intent": "high|medium|low", "estimatedCpc": 0.00, "audienceSegment": "" }
  ],
  "negativeKeywords": ["list of keywords to exclude"]
}`,
        },
        {
          role: 'user',
          content: `Product profile:\n${JSON.stringify(productProfile, null, 2)}`,
        },
      ],
      response_format: { type: 'json_object' },
    });

    return JSON.parse(response.choices[0].message.content);
  }

  getPlatformConstraints(platform) {
    const constraints = {
      google: {
        headline1MaxLength: 30,
        headline2MaxLength: 30,
        headline3MaxLength: 30,
        description1MaxLength: 90,
        description2MaxLength: 90,
        maxHeadlines: 15,
        maxDescriptions: 4,
      },
      meta: {
        primaryTextMaxLength: 125,
        headlineMaxLength: 40,
        descriptionMaxLength: 30,
        formats: ['single_image', 'carousel', 'video'],
      },
      tiktok: {
        adTextMaxLength: 100,
        formats: ['in_feed', 'spark_ads'],
        tone: 'casual, native, trend-aware',
      },
    };
    return constraints[platform] || constraints.google;
  }
}
