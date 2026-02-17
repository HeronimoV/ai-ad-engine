import 'dotenv/config';
import OpenAI from 'openai';
import { writeFileSync } from 'fs';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const profile = {
  productName: "Peptide Playbook",
  category: "Health & Biohacking Information Platform",
  url: "https://peptideplaybook.health",
  pricing: "Free content + Sponsored ads from clinics. Revenue from sponsors/advertisers.",
  scope: "Research-backed profiles on 100+ peptides. Dosages, mechanisms, side effects, studies. Includes a quiz for personalized recommendations and a Stack Builder for synergy scoring.",
  targetAudiences: [
    { name: "Biohackers & fitness enthusiasts", painPoints: ["overwhelmed by peptide info", "don't know which peptides to use", "worried about side effects"], desires: ["evidence-based info", "clear dosage guides", "optimized stacks"], searchTerms: ["best peptides for muscle growth", "peptide guide", "BPC-157 dosage"] },
    { name: "Anti-aging seekers", painPoints: ["aging skin", "low energy", "want longevity solutions"], desires: ["look younger", "feel better", "science-backed anti-aging"], searchTerms: ["anti-aging peptides", "GHK-Cu benefits", "Epithalon guide"] },
    { name: "Weight loss seekers", painPoints: ["tried everything", "want pharmaceutical help", "confused by options"], desires: ["effective weight loss", "understand semaglutide/tirzepatide", "safe protocols"], searchTerms: ["best peptides for weight loss", "semaglutide guide", "peptides for fat loss"] },
    { name: "Clinics & practitioners", painPoints: ["need to reach peptide customers", "expensive ad platforms", "niche audience"], desires: ["targeted advertising", "reach qualified leads", "brand visibility"], searchTerms: ["peptide advertising", "peptide clinic marketing"] },
  ],
  uniqueSellingPoints: ["100+ peptide profiles", "Research-backed with studies", "Free quiz for personalized recs", "Stack Builder with synergy scoring", "Complete encyclopedia format"],
  tone: "Scientific but accessible, authoritative, trustworthy",
  monetization: "Sponsor placements from peptide clinics and health brands. Goal: attract traffic to attract sponsors.",
};

async function generateAds() {
  console.log('✍️  Generating ads for Peptide Playbook...');
  const res = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: `You are an elite Google Ads copywriter for health/wellness. Generate 12 responsive search ad variations for this peptide information platform. Focus on driving organic traffic/pageviews (the site monetizes via sponsors, not subscriptions). Be careful with health claims — keep it educational, not medical advice.

Headlines max 30 chars. Descriptions max 90 chars. Target different peptide interests and audiences.

Return JSON: { "ads": [{ "headline1": "", "headline2": "", "headline3": "", "description1": "", "description2": "", "targetAudience": "", "angle": "" }] }` },
      { role: 'user', content: JSON.stringify(profile) },
    ],
    response_format: { type: 'json_object' },
  });
  return JSON.parse(res.choices[0].message.content).ads;
}

async function generateKeywords() {
  console.log('🔑 Generating keywords for peptide niche...');
  const res = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: `You are a Google Ads keyword expert for the health/peptide niche. Generate 50 keywords covering muscle growth peptides, anti-aging peptides, weight loss peptides, specific peptide names (BPC-157, GHK-Cu, Epithalon, semaglutide, etc.), and general peptide research terms.

Return JSON: { "keywords": [{ "text": "", "matchType": "exact|phrase|broad", "intent": "high|medium|low", "category": "" }], "negativeKeywords": ["buy peptides", "peptides for sale", "cheap peptides"] }` },
      { role: 'user', content: JSON.stringify(profile) },
    ],
    response_format: { type: 'json_object' },
  });
  return JSON.parse(res.choices[0].message.content);
}

async function main() {
  const ads = await generateAds();
  console.log(`   ✅ ${ads.length} ads generated`);
  const keywords = await generateKeywords();
  console.log(`   ✅ ${keywords.keywords.length} keywords generated`);

  const output = { profile, ads, keywords, generatedAt: new Date().toISOString() };
  writeFileSync('output/peptide-playbook.json', JSON.stringify(output, null, 2));

  console.log('\n📝 AD VARIATIONS:');
  ads.forEach((ad, i) => {
    console.log(`\n--- Ad ${i+1}: ${ad.angle} ---`);
    console.log(`  H1: ${ad.headline1}`);
    console.log(`  H2: ${ad.headline2}`);
    console.log(`  H3: ${ad.headline3}`);
    console.log(`  D1: ${ad.description1}`);
    console.log(`  D2: ${ad.description2}`);
  });

  console.log('\n🔑 TOP KEYWORDS:');
  const byCat = {};
  keywords.keywords.forEach(kw => { const c = kw.category || 'general'; if (!byCat[c]) byCat[c] = []; byCat[c].push(kw); });
  for (const [cat, kws] of Object.entries(byCat)) {
    console.log(`\n  ${cat.toUpperCase()}:`);
    kws.forEach(kw => console.log(`    [${kw.matchType}] ${kw.text} (${kw.intent})`));
  }

  console.log('\n✅ Saved to output/peptide-playbook.json');
}

main().catch(console.error);
