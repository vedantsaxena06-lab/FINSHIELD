import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  registeredEntities,
  bannedEntities,
  guidelines,
  fomoLexicon
} from "./mockDatabase.js";

const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-1.5-flash";

/* ------------------------------------------------------------------------ */
/* Step 1: Content Extraction                                               */
/* ------------------------------------------------------------------------ */
export async function extractContent(input) {
  const trimmed = input.trim();
  const looksLikeUrl = /^https?:\/\//i.test(trimmed);

  if (!looksLikeUrl) {
    return { sourceType: "text", rawText: trimmed, url: null };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(trimmed, { signal: controller.signal });
    clearTimeout(timeout);
    const html = await res.text();
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 6000);

    return {
      sourceType: "url",
      rawText: text.length > 30 ? text : trimmed,
      url: trimmed
    };
  } catch (err) {
    // Unreachable, blocked by CORS/robots, or timed out — analyze the URL
    // string itself so the user still gets a result instead of a dead end.
    return { sourceType: "url_unreachable", rawText: trimmed, url: trimmed };
  }
}

/* ------------------------------------------------------------------------ */
/* Step 2: Behavioral Analysis (NLP Module) — FOMO Index                    */
/* ------------------------------------------------------------------------ */
export function calculateFomoIndex(text) {
  const lower = text.toLowerCase();
  const hits = [];
  let rawScore = 0;

  for (const entry of fomoLexicon) {
    if (lower.includes(entry.phrase)) {
      hits.push(entry.phrase);
      rawScore += entry.weight;
    }
  }

  const percentMatches = lower.match(/(\d{2,4})\s?%/g) || [];
  for (const match of percentMatches) {
    const num = parseInt(match, 10);
    if (num >= 15) {
      hits.push(`${num}% claim`);
      rawScore += Math.min(20, Math.floor(num / 10));
    }
  }

  const fomoIndex = Math.max(0, Math.min(100, rawScore));

  return { fomoIndex, triggers: [...new Set(hits)] };
}

/* ------------------------------------------------------------------------ */
/* Step 3: Claim Detection (LLM)                                            */
/* ------------------------------------------------------------------------ */
export async function extractClaimsWithGemini(text) {
  const fallback = heuristicClaimExtraction(text);

  if (!genAI) return fallback;

  try {
    const model = genAI.getGenerativeModel({ model: MODEL_NAME });
    const prompt = `You are a financial-claims extraction engine. Read the text below and extract every distinct factual or promotional financial claim being made (e.g. "guaranteed 30% monthly return", "SEBI-registered advisor", "RBI-approved crypto exchange", "stock will 10x this month").

Return ONLY valid JSON, no markdown fences, no commentary, in this exact shape:
{
  "claims": ["claim 1", "claim 2", ...],
  "entitiesMentioned": ["entity or brand name 1", ...],
  "summary": "one sentence describing what this content is trying to get the reader to do"
}

TEXT:
"""${text.slice(0, 4000)}"""`;

    const result = await model.generateContent(prompt);
    const raw = result.response.text().trim();
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    return {
      claims: Array.isArray(parsed.claims) ? parsed.claims.slice(0, 12) : fallback.claims,
      entitiesMentioned: Array.isArray(parsed.entitiesMentioned)
        ? parsed.entitiesMentioned.slice(0, 8)
        : fallback.entitiesMentioned,
      summary: parsed.summary || fallback.summary,
      source: "gemini"
    };
  } catch (err) {
    console.error("Gemini claim extraction failed, using heuristic fallback:", err.message);
    return fallback;
  }
}

function heuristicClaimExtraction(text) {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15 && s.length < 240);

  const financialKeywords = /(return|profit|invest|stock|crypto|ipo|trading|guarantee|deposit|scheme|fund|bot|algo)/i;
  const claims = sentences.filter((s) => financialKeywords.test(s)).slice(0, 8);

  const properNouns = [...new Set((text.match(/\b[A-Z][a-zA-Z]{2,}(?:\s[A-Z][a-zA-Z]{2,}){0,2}\b/g) || []))]
    .filter((n) => n.length > 3)
    .slice(0, 6);

  return {
    claims: claims.length ? claims : [text.slice(0, 160)],
    entitiesMentioned: properNouns,
    summary: "Content promotes a financial opportunity or claim requiring verification.",
    source: "heuristic"
  };
}

/* ------------------------------------------------------------------------ */
/* Step 4: Evidence Retrieval — RBI/SEBI cross-referencing                  */
/* ------------------------------------------------------------------------ */
export function crossReferenceWithRegistry(entitiesMentioned, fullText) {
  const lowerText = fullText.toLowerCase();
  const matchedGuidelines = [];
  const flaggedEntities = [];
  const verifiedEntities = [];

  for (const g of guidelines) {
    if (g.appliesWhen.some((kw) => lowerText.includes(kw))) {
      matchedGuidelines.push(g);
    }
  }

  const namesToCheck = new Set(entitiesMentioned.map((e) => e.toLowerCase()));

  for (const banned of bannedEntities) {
    const nameLower = banned.name.toLowerCase();
    const nameParts = nameLower.split(/[\s/]+/).filter((p) => p.length > 3);
    const mentioned =
      lowerText.includes(nameLower) ||
      nameParts.some((part) => lowerText.includes(part)) ||
      [...namesToCheck].some((n) => nameLower.includes(n) || n.includes(nameLower.split(" ")[0]));
    if (mentioned) flaggedEntities.push(banned);
  }

  for (const reg of registeredEntities) {
    const nameLower = reg.name.toLowerCase();
    const firstWord = nameLower.split(" ")[0];
    const mentioned = lowerText.includes(firstWord) && firstWord.length > 3;
    if (mentioned) verifiedEntities.push(reg);
  }

  return { matchedGuidelines, flaggedEntities, verifiedEntities };
}

/* ------------------------------------------------------------------------ */
/* Step 5: Explainable Risk Assessment                                      */
/* ------------------------------------------------------------------------ */
export function computeRiskScore({ fomoIndex, matchedGuidelines, flaggedEntities, verifiedEntities }) {
  let score = Math.round(fomoIndex * 0.45);

  score += Math.min(35, matchedGuidelines.length * 12);
  score += Math.min(30, flaggedEntities.length * 30);
  score -= Math.min(25, verifiedEntities.length * 12);

  score = Math.max(0, Math.min(100, score));

  let verdict = "Safe";
  if (score >= 70) verdict = "Fraudulent";
  else if (score >= 40) verdict = "High Risk";
  else if (score >= 20) verdict = "Caution Advised";

  const reasons = [];
  if (flaggedEntities.length) {
    reasons.push(
      `Mentions ${flaggedEntities.length} entit${flaggedEntities.length > 1 ? "ies" : "y"} on regulatory watchlists (${flaggedEntities
        .map((e) => e.name)
        .join(", ")}).`
    );
  }
  if (matchedGuidelines.length) {
    reasons.push(
      `Content pattern matches ${matchedGuidelines.length} known SEBI/RBI violation categor${matchedGuidelines.length > 1 ? "ies" : "y"}.`
    );
  }
  if (fomoIndex >= 40) {
    reasons.push(`High behavioral FOMO Index (${fomoIndex}/100) indicates manufactured urgency.`);
  } else if (fomoIndex >= 15) {
    reasons.push(`Moderate FOMO Index (${fomoIndex}/100) — some urgency language detected.`);
  }
  if (verifiedEntities.length) {
    reasons.push(
      `References ${verifiedEntities.length} SEBI/RBI-registered entit${verifiedEntities.length > 1 ? "ies" : "y"}, which offsets risk.`
    );
  }
  if (!reasons.length) {
    reasons.push("No FOMO triggers or regulatory red flags were detected in the submitted content.");
  }

  return { riskScore: score, verdict, reasons };
}

/* ------------------------------------------------------------------------ */
/* Knowledge Gate: Micro-lesson + dynamic 3-question quiz                   */
/* ------------------------------------------------------------------------ */
export async function generateKnowledgeGate({ text, fomoResult, crossRef, riskResult }) {
  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ model: MODEL_NAME });
      const prompt = `You are FinShield's financial education engine. A user just submitted content that produced this analysis:

- Verdict: ${riskResult.verdict} (Risk Score ${riskResult.riskScore}/100)
- FOMO triggers detected: ${fomoResult.triggers.join(", ") || "none"}
- Flagged entities: ${crossRef.flaggedEntities.map((e) => e.name).join(", ") || "none"}
- Matched SEBI/RBI guideline categories: ${crossRef.matchedGuidelines.map((g) => g.title).join("; ") || "none"}
- Original content excerpt: "${text.slice(0, 500)}"

Generate a short, specific micro-lesson (120-180 words) that teaches the user about the exact scam tactic or financial concept relevant to THIS content — not a generic lecture. Then generate exactly 3 multiple-choice questions that test understanding of that lesson plus general safe-trading knowledge. Each question has exactly 4 options and one correct answer (0-indexed).

Return ONLY valid JSON, no markdown fences, in this exact shape:
{
  "lessonTitle": "short punchy title",
  "lesson": "the micro-lesson text",
  "quiz": [
    { "question": "...", "options": ["...","...","...","..."], "correctIndex": 0, "explanation": "one sentence on why" },
    { "question": "...", "options": ["...","...","...","..."], "correctIndex": 0, "explanation": "..." },
    { "question": "...", "options": ["...","...","...","..."], "correctIndex": 0, "explanation": "..." }
  ]
}`;

      const result = await model.generateContent(prompt);
      const raw = result.response.text().trim();
      const cleaned = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);

      if (parsed.lesson && Array.isArray(parsed.quiz) && parsed.quiz.length === 3) {
        return { ...parsed, source: "gemini" };
      }
      throw new Error("Malformed Gemini quiz payload");
    } catch (err) {
      console.error("Gemini knowledge-gate generation failed, using fallback:", err.message);
    }
  }

  return heuristicKnowledgeGate({ fomoResult, crossRef, riskResult });
}

function heuristicKnowledgeGate({ fomoResult, crossRef, riskResult }) {
  const bank = [
    {
      question: "A message promises 'guaranteed 100% returns in 7 days.' What should you do?",
      options: [
        "Invest a small test amount first",
        "Treat 'guaranteed' + fixed short-term returns as a major red flag and verify the entity on SEBI's site",
        "Share it with friends so they don't miss out",
        "Invest immediately before the offer closes"
      ],
      correctIndex: 1,
      explanation: "No legitimate market-linked investment can guarantee fixed returns — this phrasing is a classic Ponzi indicator."
    },
    {
      question: "Where can you verify if someone is a legitimate SEBI-Registered Investment Adviser?",
      options: [
        "Their Instagram follower count",
        "The number of testimonials on their website",
        "SEBI's official RIA/RA verification portal",
        "Whether they appear in a WhatsApp forward"
      ],
      correctIndex: 2,
      explanation: "SEBI publishes a searchable, official register of licensed advisers and analysts."
    },
    {
      question: "What is 'Weaponized FOMO' in the context of finfluencer scams?",
      options: [
        "A legitimate trading strategy taught in finance courses",
        "The deliberate use of urgency, secrecy, and social proof to rush impulsive investment decisions",
        "A SEBI-certified risk disclosure format",
        "A type of mutual fund"
      ],
      correctIndex: 1,
      explanation: "Scammers manufacture urgency ('limited slots', 'act now') to short-circuit due diligence."
    },
    {
      question: "An app promises fixed 'daily returns' on deposits and isn't listed as an RBI-regulated NBFC. This is most consistent with:",
      options: [
        "A standard fixed deposit product",
        "An unregistered deposit-taking scheme, a common Ponzi structure",
        "A SEBI mutual fund",
        "A government savings bond"
      ],
      correctIndex: 1,
      explanation: "Only RBI-licensed entities may legally solicit public deposits; fixed 'daily returns' outside this perimeter is a classic Ponzi signal."
    },
    {
      question: "Someone claims a token is 'RBI-approved crypto.' Is this claim credible?",
      options: [
        "Yes, RBI regularly approves specific cryptocurrencies",
        "No — RBI does not approve or regulate virtual digital assets as legal tender",
        "Only if the token is listed on an exchange",
        "Yes, if it has a high market cap"
      ],
      correctIndex: 1,
      explanation: "No VDA has RBI approval as legal tender — this exact claim pattern is a known red flag."
    },
    {
      question: "Grey Market Premium (GMP) figures for an upcoming IPO circulating on Telegram are:",
      options: [
        "Officially published by SEBI",
        "Guaranteed listing-day prices",
        "Informal, unverifiable estimates that SEBI has warned can be manipulated",
        "Audited by the IPO's lead bank"
      ],
      correctIndex: 2,
      explanation: "GMP is an unofficial, off-market figure — useful as sentiment, not as a guarantee."
    },
    {
      question: "You see a Telegram group with a screenshot of 'proof' of past 300% gains and pressure to join before slots close. Best response?",
      options: [
        "Join immediately to lock in the slot",
        "Screenshots are trivially fabricated; verify the promoter's SEBI registration before acting",
        "Ask a friend to join first as a test",
        "Assume it's real since it has many members"
      ],
      correctIndex: 1,
      explanation: "Fabricated screenshots plus artificial scarcity is a textbook social-engineering pattern."
    },
    {
      question: "What does FinShield's 'FOMO Index' primarily measure?",
      options: [
        "The stock's actual volatility",
        "The density of urgency/scarcity/guarantee language designed to trigger impulsive action",
        "The company's market capitalization",
        "The number of registered SEBI advisers"
      ],
      correctIndex: 1,
      explanation: "It's a behavioral-linguistics signal, not a market metric — it flags manipulation tactics in the text itself."
    }
  ];

  const relevant = [];
  if (crossRef.flaggedEntities.length) relevant.push(bank[0], bank[6]);
  if (fomoResult.fomoIndex >= 30) relevant.push(bank[2], bank[6]);
  if (crossRef.matchedGuidelines.some((g) => g.id.includes("CRYPTO"))) relevant.push(bank[4]);
  if (crossRef.matchedGuidelines.some((g) => g.id.includes("IPO"))) relevant.push(bank[5]);
  if (crossRef.matchedGuidelines.some((g) => g.id.includes("DEPOSIT"))) relevant.push(bank[3]);

  const pool = [...new Set([...relevant, ...bank])];
  const shuffled = pool.sort(() => Math.random() - 0.5).slice(0, 3);

  const lessonTitle =
    riskResult.verdict === "Safe"
      ? "Staying Sharp Even When Content Looks Clean"
      : "Spotting the Tactic Behind This Content";

  const lesson =
    riskResult.verdict === "Safe"
      ? "This particular submission didn't trigger FinShield's fraud signals, but 'looks clean' is not the same as 'verified.' Always independently check any adviser or platform against SEBI's official RIA/RA register and RBI's NBFC list before acting, regardless of how professional a post looks. Scammers increasingly mimic legitimate formatting, disclaimers, and even fake registration numbers. Treat verification as a habit, not a one-time check triggered only by suspicion."
      : `This content shows classic markers of manufactured urgency${
          fomoResult.triggers.length ? ` (phrases like "${fomoResult.triggers.slice(0, 3).join('", "')}")` : ""
        }. Fraudulent schemes rely on short decision windows to prevent you from verifying claims. The single most effective defense is procedural, not emotional: before moving money, check the promoter's name against SEBI's RIA/RA database and RBI's NBFC registry. Legitimate opportunities remain legitimate an hour from now — anything that can't survive a 10-minute verification pause is designed to be believed quickly, not to be true.`;

  return {
    lessonTitle,
    lesson,
    quiz: shuffled,
    source: "heuristic"
  };
}

/* ------------------------------------------------------------------------ */
/* Orchestration: full 5-step pipeline                                      */
/* ------------------------------------------------------------------------ */
export async function runPipeline(input) {
  const extracted = await extractContent(input);
  const fomoResult = calculateFomoIndex(extracted.rawText);
  const claimResult = await extractClaimsWithGemini(extracted.rawText);
  const crossRef = crossReferenceWithRegistry(claimResult.entitiesMentioned, extracted.rawText);
  const riskResult = computeRiskScore({
    fomoIndex: fomoResult.fomoIndex,
    matchedGuidelines: crossRef.matchedGuidelines,
    flaggedEntities: crossRef.flaggedEntities,
    verifiedEntities: crossRef.verifiedEntities
  });
  const knowledgeGate = await generateKnowledgeGate({
    text: extracted.rawText,
    fomoResult,
    crossRef,
    riskResult
  });

  return {
    pipeline: {
      contentExtraction: { sourceType: extracted.sourceType, url: extracted.url },
      fomoAnalysis: fomoResult,
      claimDetection: claimResult,
      evidenceRetrieval: crossRef,
      riskAssessment: riskResult
    },
    knowledgeGate
  };
}

/* ------------------------------------------------------------------------ */
/* Quiz grading — stateless, the quiz + answer key travel with the request  */
/* ------------------------------------------------------------------------ */
export function gradeQuiz(quiz, answers) {
  let correctCount = 0;
  const results = quiz.map((q, i) => {
    const isCorrect = answers[i] === q.correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      question: q.question,
      selectedIndex: answers[i] ?? null,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation
    };
  });

  const scorePercent = Math.round((correctCount / quiz.length) * 100);
  return { correctCount, total: quiz.length, scorePercent, results };
}
