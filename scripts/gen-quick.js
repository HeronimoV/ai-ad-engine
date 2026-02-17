import 'dotenv/config';
import OpenAI from 'openai';
import { writeFileSync } from 'fs';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// TutCity product profile (pre-built from scrape)
const profile = {
  productName: "Tut City",
  category: "Online Geometry Tutoring",
  url: "https://tutcity.org",
  pricing: "$39.99/month subscription",
  targetAudiences: [
    { name: "Students struggling with geometry", painPoints: ["failing grades", "confusing proofs", "homework stress"], desires: ["pass the class", "understand concepts", "better grades"], searchTerms: ["geometry help", "geometry tutor online"] },
    { name: "Parents of struggling students", painPoints: ["child failing math", "expensive tutors", "no time to help"], desires: ["affordable help", "see improvement", "peace of mind"], searchTerms: ["online math tutor for kids", "geometry tutoring service"] },
    { name: "Test prep students", painPoints: ["upcoming exam", "need to review fast", "gaps in knowledge"], desires: ["ace the test", "quick review", "practice problems"], searchTerms: ["geometry practice problems", "geometry exam prep"] },
  ],
  uniqueSellingPoints: ["AI-powered interactive tutor", "Available 24/7", "Step-by-step problem solving", "Made for students by students"],
  tone: "Friendly, approachable, student-focused",
};

async function generateAds() {
  console.log('✍️  Generating ads...');
  const res = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: `You are an elite Google Ads copywriter. Generate 10 responsive search ad variations for this product. Each ad targets a different angle/audience.

Constraints: Headlines max 30 chars each. Descriptions max 90 chars each.

Return JSON: { "ads": [{ "headline1": "", "headline2": "", "headline3": "", "description1": "", "description2": "", "targetAudience": "", "angle": "" }] }` },
      { role: 'user', content: JSON.stringify(profile) },
    ],
    response_format: { type: 'json_object' },
  });
  return JSON.parse(res.choices[0].message.content).ads;
}

async function generateKeywords() {
  console.log('🔑 Generating keywords...');
  const res = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: `You are a Google Ads keyword expert. Generate 40 keywords for this product organized by intent.

Return JSON: { "keywords": [{ "text": "", "matchType": "exact|phrase|broad", "intent": "high|medium|low" }], "negativeKeywords": ["free geometry", "geometry definition"] }` },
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
  writeFileSync('output/tutcity-campaign.json', JSON.stringify(output, null, 2));

  // Print results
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
  keywords.keywords.forEach(kw => {
    console.log(`  [${kw.matchType}] ${kw.text} (${kw.intent})`);
  });

  console.log('\n✅ Saved to output/tutcity-campaign.json');
}

main().catch(console.error);
