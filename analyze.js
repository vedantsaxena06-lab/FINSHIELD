/**
 * mockDatabase.js
 *
 * A local, in-memory stand-in for the kind of regulatory data FinShield would
 * pull from live RBI / SEBI sources in a production deployment (SEBI's SCORES
 * database, the RBI list of NBFCs, SEBI's list of registered investment
 * advisers, etc). For the hackathon prototype we ship a curated dataset so
 * the pipeline is fully demonstrable offline and doesn't depend on scraping
 * or paid data feeds during judging.
 *
 * Every entry is intentionally illustrative, not a live regulatory feed.
 */

// --- Registered / legitimate entities (SEBI Registered Investment Advisers,
// SEBI Registered Research Analysts, RBI regulated NBFCs) -------------------
export const registeredEntities = [
  { name: "Zerodha Broking Ltd", type: "Stock Broker", regulator: "SEBI", regNumber: "INZ000031633", status: "Active" },
  { name: "Groww (Billionbrains Garage Ventures)", type: "Stock Broker", regulator: "SEBI", regNumber: "INZ000208032", status: "Active" },
  { name: "ICICI Securities Ltd", type: "Stock Broker / RA", regulator: "SEBI", regNumber: "INH000000990", status: "Active" },
  { name: "HDFC Securities Ltd", type: "Stock Broker", regulator: "SEBI", regNumber: "INZ000186937", status: "Active" },
  { name: "Motilal Oswal Financial Services", type: "Research Analyst", regulator: "SEBI", regNumber: "INH000000412", status: "Active" },
  { name: "Bajaj Finance Ltd", type: "NBFC", regulator: "RBI", regNumber: "N-13.01952", status: "Active" },
  { name: "HDFC Bank Ltd", type: "Scheduled Commercial Bank", regulator: "RBI", regNumber: "SCB-0002", status: "Active" },
  { name: "Sundaram Asset Management", type: "Mutual Fund AMC", regulator: "SEBI", regNumber: "MF/031/97/1", status: "Active" }
];

// --- Banned / flagged entities and known scam identifiers ------------------
export const bannedEntities = [
  { name: "Anubhav Mittal / Simply Grow / Highrich India", type: "Ponzi Scheme Promoter", regulator: "SEBI", action: "Banned & FIR filed", year: 2024 },
  { name: "Falana Trading Academy", type: "Unregistered Advisory", regulator: "SEBI", action: "Cease & desist order", year: 2023 },
  { name: "Torres Jewellery Ponzi Scheme", type: "Ponzi / Chit Fund", regulator: "SEBI/EOW", action: "Banned & assets frozen", year: 2025 },
  { name: "GainBitcoin", type: "Crypto Ponzi", regulator: "ED/CBI", action: "Banned, promoters arrested", year: 2018 },
  { name: "Sunrise Global Consultancy", type: "Unregistered NBFC / Deposit Scheme", regulator: "RBI", action: "Public deposit ban", year: 2022 },
  { name: "QuickRich Options Telegram Group", type: "Unregistered Tipster", regulator: "SEBI", action: "Advisory warning issued", year: 2024 }
];

// --- SEBI / RBI guideline clauses used to explain *why* something is risky -
export const guidelines = [
  {
    id: "SEBI-RA-2014-3.1",
    title: "Only SEBI-registered Research Analysts may issue stock recommendations",
    text: "Under the SEBI (Research Analysts) Regulations, 2014, any person publishing buy/sell recommendations for securities for consideration (directly or indirectly, including via ad revenue or referral commissions) must be a SEBI-registered Research Analyst. Unregistered 'finfluencers' issuing stock tips are in violation.",
    appliesWhen: ["stock tip", "recommendation", "buy now", "target price"]
  },
  {
    id: "SEBI-PFUTP-2003",
    title: "Prohibition of Fraudulent and Unfair Trade Practices",
    text: "SEBI's PFUTP Regulations prohibit inducing investors through false or misleading statements, guaranteed-return claims, or pump-and-dump schemes designed to manipulate retail sentiment.",
    appliesWhen: ["guaranteed", "100% return", "no risk", "sure shot", "assured profit"]
  },
  {
    id: "RBI-NBFC-DEPOSIT-2016",
    title: "Only RBI-registered NBFCs/Banks may accept public deposits",
    text: "The RBI mandates that only entities holding a valid Certificate of Registration may solicit or accept public deposits or investment pools. Unregistered apps or schemes promising fixed daily/weekly returns on deposited capital are operating outside RBI's regulatory perimeter and commonly indicate a Ponzi structure.",
    appliesWhen: ["daily returns", "deposit", "invest now app", "double your money", "weekly payout"]
  },
  {
    id: "SEBI-CRYPTO-ADVISORY-2023",
    title: "Virtual Digital Assets carry no SEBI/RBI investor protection",
    text: "Crypto and virtual digital assets (VDAs) are not regulated as securities by SEBI nor as legal tender by RBI in India. Claims of 'RBI-approved crypto' or 'SEBI-listed token' are factually false, since no such approval mechanism exists for VDAs.",
    appliesWhen: ["crypto", "token", "coin", "web3 invest", "airdrop"]
  },
  {
    id: "SEBI-IPO-GREY-MARKET",
    title: "IPO Grey Market Premium (GMP) tips are unregulated and unverifiable",
    text: "SEBI has repeatedly cautioned that Grey Market Premium figures circulated on social media are informal, unverifiable, and frequently manipulated to drive impulsive IPO applications.",
    appliesWhen: ["ipo", "grey market", "gmp", "listing gain"]
  },
  {
    id: "SEBI-ALGO-TRADING-2024",
    title: "Unregistered 'AI trading bots' promising fixed algo returns",
    text: "SEBI's algo-trading framework requires broker empanelment and disclosure of strategy logic. Social-media bots claiming proprietary AI guarantees on fixed daily profit percentages, sold outside a registered broker's platform, do not meet this disclosure standard.",
    appliesWhen: ["ai bot", "algo trading", "auto trade", "fixed daily profit"]
  }
];

// --- FOMO / urgency lexicon used by the NLP behavioral analysis module -----
export const fomoLexicon = [
  { phrase: "100% guaranteed", weight: 25 },
  { phrase: "guaranteed return", weight: 22 },
  { phrase: "guaranteed profit", weight: 22 },
  { phrase: "no risk", weight: 18 },
  { phrase: "zero risk", weight: 18 },
  { phrase: "sure shot", weight: 20 },
  { phrase: "secret", weight: 12 },
  { phrase: "insider", weight: 16 },
  { phrase: "urgent", weight: 10 },
  { phrase: "limited time", weight: 12 },
  { phrase: "limited slots", weight: 12 },
  { phrase: "act now", weight: 14 },
  { phrase: "hurry", weight: 10 },
  { phrase: "double your money", weight: 22 },
  { phrase: "triple your money", weight: 24 },
  { phrase: "risk-free", weight: 18 },
  { phrase: "join now", weight: 8 },
  { phrase: "exclusive", weight: 8 },
  { phrase: "don't miss", weight: 10 },
  { phrase: "last chance", weight: 12 },
  { phrase: "explosive growth", weight: 14 },
  { phrase: "moon", weight: 10 },
  { phrase: "10x", weight: 14 },
  { phrase: "100x", weight: 18 },
  { phrase: "whatsapp group", weight: 12 },
  { phrase: "telegram group", weight: 12 },
  { phrase: "dm for details", weight: 14 },
  { phrase: "screenshot proof", weight: 10 },
  { phrase: "trading bot", weight: 10 },
  { phrase: "referral bonus", weight: 8 }
];

export default { registeredEntities, bannedEntities, guidelines, fomoLexicon };
