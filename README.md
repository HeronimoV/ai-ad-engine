# 🤖 Ad Engine - AI-Powered Autonomous Ad Campaigns

Fully autonomous ad campaign engine that scrapes your site, generates optimized ad copy, creates campaigns, and continuously optimizes performance — all without human intervention.

## Architecture

```
┌─────────────────────────────────────────────┐
│                  Ad Engine                   │
│                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │   Site    │  │    AI    │  │ Campaign  │  │
│  │ Scraper   │→│Copywriter│→│ Manager   │  │
│  └──────────┘  └──────────┘  └────┬─────┘  │
│                                    │         │
│  ┌──────────┐  ┌──────────┐  ┌────▼─────┐  │
│  │ Reporter  │←│Optimizer │←│ Platforms │  │
│  └──────────┘  └──────────┘  └──────────┘  │
│                                              │
│  Platforms: Google Ads │ Meta (soon) │ TikTok│
└─────────────────────────────────────────────┘
```

## How It Works

1. **Onboard** → Scrape your site, understand your product, generate ad copy
2. **Launch** → Create campaigns across platforms with AI-generated ads
3. **Optimize** → Every 4 hours: pull metrics, kill losers, scale winners, generate new variations
4. **Report** → Daily summaries with spend, conversions, revenue, and insights

## Quick Start

```bash
# Install
npm install

# Configure
cp .env.example .env
# Fill in your API keys

# Onboard a site
node src/index.js onboard https://tutcity.org

# Run optimization
node src/index.js optimize

# Start autonomous mode
node src/index.js start
```

## Modules

- **`core/engine.js`** — Main orchestrator
- **`core/optimizer.js`** — Decision engine (kill/scale/adjust)
- **`core/campaign-manager.js`** — Platform-agnostic campaign CRUD
- **`core/reporter.js`** — Performance reports
- **`ai/copywriter.js`** — AI ad copy generation
- **`ai/site-scraper.js`** — Website analysis
- **`platforms/google-ads.js`** — Google Ads API client

## Optimization Rules

| Rule | Default | Description |
|------|---------|-------------|
| Kill Threshold | 3x CPA | Pause ad after spending 3x target CPA with 0 conversions |
| Scale Min Conversions | 3 | Need 3+ conversions before scaling |
| Scale Multiplier | 1.5x | Budget increase when scaling winners |
| Min Impressions | 100 | Don't make decisions without enough data |
| Variation Refresh | 15% CTR drop | Generate new ad copy when top performers decline |

## Roadmap

- [x] Core engine architecture
- [x] Google Ads integration
- [x] AI ad copy generation
- [x] Autonomous optimizer
- [x] Performance reporter
- [ ] Meta/Facebook Ads integration
- [ ] TikTok Ads integration
- [ ] Web dashboard
- [ ] Multi-tenant SaaS mode
- [ ] Stripe billing integration
