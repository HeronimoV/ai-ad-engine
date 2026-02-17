/**
 * Site Scraper - Understands what a website is selling
 * 
 * Crawls a site and extracts:
 * - Product/service info
 * - Pricing
 * - Features & benefits
 * - Target audience signals
 * - Existing copy/messaging
 */

export class SiteScraper {
  /**
   * Analyze a website and extract marketing-relevant data
   */
  async analyze(url) {
    const pages = await this.crawl(url);
    
    return {
      url,
      pages,
      extractedAt: new Date().toISOString(),
    };
  }

  /**
   * Crawl key pages of a site
   */
  async crawl(baseUrl) {
    const pages = [];
    const urlsToCrawl = [
      baseUrl,
      `${baseUrl}/pricing`,
      `${baseUrl}/about`,
      `${baseUrl}/features`,
    ];

    for (const url of urlsToCrawl) {
      try {
        const response = await fetch(url);
        if (!response.ok) continue;
        
        const html = await response.text();
        const extracted = this.extractContent(html, url);
        if (extracted) pages.push(extracted);
      } catch (e) {
        // Page doesn't exist, skip
      }
    }

    return pages;
  }

  /**
   * Extract meaningful content from HTML
   */
  extractContent(html, url) {
    // Strip scripts and styles
    let text = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Extract title
    const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : '';

    // Extract meta description
    const metaMatch = html.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"[^>]*>/i);
    const description = metaMatch ? metaMatch[1].trim() : '';

    // Extract headings
    const headings = [];
    const headingRegex = /<h[1-3][^>]*>(.*?)<\/h[1-3]>/gi;
    let match;
    while ((match = headingRegex.exec(html)) !== null) {
      headings.push(match[1].replace(/<[^>]+>/g, '').trim());
    }

    // Extract pricing signals
    const priceRegex = /\$[\d,.]+/g;
    const prices = [...new Set((text.match(priceRegex) || []))];

    return {
      url,
      title,
      description,
      headings,
      prices,
      textContent: text.substring(0, 5000), // First 5k chars
    };
  }
}
