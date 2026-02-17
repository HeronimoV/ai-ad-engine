/**
 * Reporter - Generates human-readable reports from optimization data
 */

export class Reporter {
  constructor(config) {
    this.config = config;
  }

  async generate(metrics, analysis, actions) {
    const report = {
      generatedAt: new Date().toISOString(),
      summary: this.buildSummary(metrics, analysis),
      actions: actions.map(a => `${a.type}: ${a.reason || a.keyword || a.adId}`),
      insights: analysis.insights,
      metrics: {
        totalSpend: `$${analysis.totalSpend.toFixed(2)}`,
        totalClicks: analysis.totalClicks,
        totalImpressions: analysis.totalImpressions,
        totalConversions: analysis.totalConversions,
        avgCpa: analysis.totalConversions > 0 ? `$${analysis.avgCpa.toFixed(2)}` : 'N/A',
        avgCtr: `${(analysis.avgCtr * 100).toFixed(2)}%`,
      },
    };

    console.log('\n📊 === OPTIMIZATION REPORT ===');
    console.log(report.summary);
    console.log('\n📈 Metrics:', JSON.stringify(report.metrics, null, 2));
    console.log('\n🎯 Actions taken:', report.actions.length);
    report.actions.forEach(a => console.log(`   → ${a}`));
    console.log('\n💡 Insights:');
    report.insights.forEach(i => console.log(`   • ${i}`));
    console.log('========================\n');

    return report;
  }

  buildSummary(metrics, analysis) {
    const parts = [];
    parts.push(`Spent $${analysis.totalSpend.toFixed(2)} → ${analysis.totalClicks} clicks → ${analysis.totalConversions} conversions`);
    
    if (analysis.totalConversions > 0) {
      parts.push(`Cost per subscriber: $${analysis.avgCpa.toFixed(2)} (target: $${this.config.targetCpa || 20})`);
      const revenue = analysis.totalConversions * (this.config.subscriptionPrice || 39.99);
      const profit = revenue - analysis.totalSpend;
      parts.push(`Revenue: $${revenue.toFixed(2)} | Profit: $${profit.toFixed(2)}`);
    }

    return parts.join('\n');
  }

  /**
   * Format report for Discord/chat delivery
   */
  formatForChat(report) {
    let msg = `**📊 Ad Engine Report**\n`;
    msg += `${report.summary}\n\n`;
    
    if (report.actions.length > 0) {
      msg += `**Actions (${report.actions.length}):**\n`;
      report.actions.forEach(a => msg += `• ${a}\n`);
      msg += '\n';
    }

    if (report.insights.length > 0) {
      msg += `**Insights:**\n`;
      report.insights.forEach(i => msg += `• ${i}\n`);
    }

    return msg;
  }
}
