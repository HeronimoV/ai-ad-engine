import 'dotenv/config';
import OpenAI from 'openai';
import { writeFileSync } from 'fs';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const profile = {
  productName: "Tut City",
  category: "Online Math Tutoring Platform",
  url: "https://tutcity.org",
  pricing: "$39.99/month subscription",
  scope: "Full math curriculum from elementary through high school — arithmetic, pre-algebra, algebra, geometry, trigonometry, pre-calculus, and more",
  targetAudiences: [
    { name: "Students struggling with math (any level)", painPoints: ["failing grades", "can't keep up with class", "homework stress", "math anxiety"], desires: ["pass the class", "understand concepts", "better grades", "confidence in math"], searchTerms: ["math tutor online", "math help", "online math tutoring"] },
    { name: "Parents of K-12 students", painPoints: ["child falling behind in math", "expensive private tutors", "can't help with homework anymore", "worried about grades"], desires: ["affordable help", "see grades improve", "child gains confidence", "peace of mind"], searchTerms: ["online math tutor for kids", "math tutoring service", "affordable math tutor"] },
    { name: "Test prep / exam crammers", painPoints: ["big test coming up", "need to review fast", "gaps in knowledge"], desires: ["ace the test", "quick targeted review", "practice problems"], searchTerms: ["math test prep", "algebra practice problems", "math exam help"] },
    { name: "Homeschool parents", painPoints: ["need structured math curriculum", "not confident teaching math", "looking for supplemental resources"], desires: ["complete math curriculum", "self-paced learning", "progress tracking"], searchTerms: ["homeschool math curriculum", "online math program for homeschool"] },
  ],
  uniqueSellingPoints: ["AI-powered interactive tutor", "Available 24/7", "Step-by-step problem solving", "Elementary through high school coverage", "Made for students by students", "$39.99/mo — cheaper than one hour with a private tutor"],
  tone: "Friendly, approachable, student-focused",
};

async function generateAds() {
  console.log('✍️  Generating ads for full math platform...');
  const res = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: `You are an elite Google Ads copywriter. Generate 15 responsive search ad variations for this online math tutoring platform. Cover ALL math subjects (not just geometry). Target different audiences, angles, and math levels.

Constraints: Headlines max 30 chars each. Descriptions max 90 chars each. Be specific — use numbers, urgency, emotions.

Return JSON: { "ads": [{ "headline1": "", "headline2": "", "headline3": "", "description1": "", "description2": "", "targetAudience": "", "angle": "", "mathLevel": "" }] }` },
      { role: 'user', content: JSON.stringify(profile) },
    ],
    response_format: { type: 'json_object' },
  });
  return JSON.parse(res.choices[0].message.content).ads;
}

async function generateKeywords() {
  console.log('🔑 Generating keywords across all math subjects...');
  const res = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: `You are a Google Ads keyword expert. Generate 60 keywords for an online math tutoring platform covering elementary through high school math (arithmetic, algebra, geometry, trig, pre-calc). Organize by subject and intent.

Return JSON: { "keywords": [{ "text": "", "matchType": "exact|phrase|broad", "intent": "high|medium|low", "subject": "" }], "negativeKeywords": ["free math help", "math definition", "math memes"] }` },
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
  writeFileSync('output/tutcity-full-math.json', JSON.stringify(output, null, 2));

  console.log('\n📝 AD VARIATIONS:');
  ads.forEach((ad, i) => {
    console.log(`\n--- Ad ${i+1}: ${ad.angle} [${ad.mathLevel || 'all'}] ---`);
    console.log(`  H1: ${ad.headline1}`);
    console.log(`  H2: ${ad.headline2}`);
    console.log(`  H3: ${ad.headline3}`);
    console.log(`  D1: ${ad.description1}`);
    console.log(`  D2: ${ad.description2}`);
  });

  console.log('\n🔑 KEYWORDS BY SUBJECT:');
  const bySubject = {};
  keywords.keywords.forEach(kw => {
    const s = kw.subject || 'general';
    if (!bySubject[s]) bySubject[s] = [];
    bySubject[s].push(kw);
  });
  for (const [subject, kws] of Object.entries(bySubject)) {
    console.log(`\n  ${subject.toUpperCase()}:`);
    kws.forEach(kw => console.log(`    [${kw.matchType}] ${kw.text} (${kw.intent})`));
  }

  console.log('\n✅ Saved to output/tutcity-full-math.json');
}

main().catch(console.error);
