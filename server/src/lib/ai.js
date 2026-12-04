import fs from 'node:fs/promises';
import { GoogleGenAI, ApiError } from '@google/genai';
import { config } from '../config.js';
import { CATS, CONDS } from './constants.js';

// Google Gemini (free tier) powers two assists: suggesting a listing from one photo, and drafting a
// seller's reply. Both only suggest text that the user reviews; nothing is published or sent automatically.
const MODEL = config.geminiModel;
// Google sometimes answers 503 "high demand" on the free tier. Then we try once more, on a second free model.
const FALLBACK_MODEL = config.geminiFallbackModel;
const TIMEOUT_MS = 45_000;

const client = config.geminiKey ? new GoogleGenAI({ apiKey: config.geminiKey }) : null;

export const aiEnabled = Boolean(client);

export class AIError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

function generate(model, { system, contents, schema }, signal) {
  return client.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction: system,
      abortSignal: signal,
      ...(schema ? { responseMimeType: 'application/json', responseJsonSchema: schema } : {}),
    },
  });
}

const isBusy = (err) => err instanceof ApiError && [500, 503].includes(err.status);

async function callGemini(req) {
  if (!client) throw new AIError('AI is not set up on this server. Fill in the details by hand.', 503);
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let response;
  try {
    try {
      response = await generate(MODEL, req, signal);
    } catch (err) {
      if (!isBusy(err) || !FALLBACK_MODEL || FALLBACK_MODEL === MODEL) throw err;
      console.warn(`[ai] ${MODEL} is busy (${err.status}), trying ${FALLBACK_MODEL}`);
      response = await generate(FALLBACK_MODEL, req, signal);
    }
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new AIError('The AI took too long to answer. Fill in the details by hand, or try again.', 504);
    }
    if (err instanceof ApiError) {
      if (isBusy(err)) throw new AIError("Google's free AI is busy right now. Try again in a minute, or fill in the details by hand.", 503);
      if (err.status === 429) throw new AIError('The free AI limit was reached for now. Wait a minute and try again, or fill in the details by hand.', 503);
      if (err.status === 400 && /api key/i.test(err.message)) {
        console.error('[ai] Gemini rejected the API key. Check GEMINI_API_KEY in server/.env.');
        throw new AIError('AI is not available right now. Fill in the details by hand.', 503);
      }
      if (err.status === 401 || err.status === 403) {
        console.error('[ai] Gemini rejected the API key. Check GEMINI_API_KEY in server/.env.');
        throw new AIError('AI is not available right now. Fill in the details by hand.', 503);
      }
      console.error('[ai] Gemini API error', err.status, err.message);
      throw new AIError('AI is not available right now. Fill in the details by hand.');
    }
    console.error('[ai] could not reach Gemini', err?.message);
    throw new AIError("Couldn't reach the AI service. Check the internet connection, or fill in the details by hand.");
  }
  if (response.promptFeedback?.blockReason) {
    throw new AIError("The AI couldn't help with this one. Fill in the details by hand.", 422);
  }
  const text = (response.text || '').trim();
  if (!text) throw new AIError('The AI returned an empty answer. Fill in the details by hand.');
  return text;
}

const LISTING_SCHEMA = {
  type: 'object',
  properties: {
    isSellableItem: { type: 'boolean', description: 'true if any physical object is shown, even in a simple or plain photo. false only when there is no object at all, e.g. a selfie, a landscape or a screenshot of text' },
    title: { type: 'string', description: 'Short listing title, at most 60 characters, e.g. "IKEA Linnmon desk, white"' },
    desc: { type: 'string', description: '2 to 3 plain sentences: what it is, approximate size, visible condition and flaws, anything included' },
    cat: { type: 'string', enum: CATS },
    cond: { type: 'string', enum: CONDS },
    condReason: { type: 'string', description: 'One short sentence on what in the photo supports the condition grade' },
  },
  required: ['isSellableItem', 'title', 'desc', 'cat', 'cond', 'condReason'],
  additionalProperties: false,
};

const LISTING_SYSTEM = `You help University of Illinois students list belongings for sale on MoveOut, a campus move-out marketplace.
From one photo, write the listing fields. The seller will check and edit everything before publishing, so be accurate and modest:
describe only what is visible, say "about" for sizes you estimate, never invent brands or specs you cannot see, and mention visible wear.
Condition grades: New = never used or still boxed; Like new = used briefly, no visible wear; Good = light wear, works; Fair = visible wear or a small flaw.
If you can't tell the condition, choose Good. Write in a friendly, plain student voice without emoji or marketing hype.`;

const MEDIA_TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };

export async function listingFromPhoto(filePath, ext) {
  const mediaType = MEDIA_TYPES[ext.toLowerCase()];
  if (!mediaType) throw new AIError('That photo type is not supported.', 400);
  const data = (await fs.readFile(filePath)).toString('base64');
  const text = await callGemini({
    system: LISTING_SYSTEM,
    schema: LISTING_SCHEMA,
    contents: [{
      role: 'user',
      parts: [
        { inlineData: { mimeType: mediaType, data } },
        { text: 'Write the MoveOut listing fields for the item in this photo.' },
      ],
    }],
  });
  let out;
  try {
    out = JSON.parse(text);
  } catch {
    throw new AIError("The AI's answer couldn't be read. Fill in the details by hand.");
  }
  if (!out.isSellableItem && !String(out.title || "").trim()) {
    throw new AIError("The AI couldn't find an item to sell in that photo. Try a clearer photo, or fill in the details by hand.", 422);
  }
  return {
    title: String(out.title).slice(0, 70),
    desc: String(out.desc).slice(0, 2000),
    cat: CATS.includes(out.cat) ? out.cat : 'Other',
    cond: CONDS.includes(out.cond) ? out.cond : 'Good',
    condReason: String(out.condReason || ''),
  };
}

const DRAFT_SYSTEM = `You draft chat replies for a student selling an item on MoveOut, a University of Illinois move-out marketplace.
The seller reads your draft and edits or discards it before anything is sent, so write exactly the message the seller would send.
Rules:
- Reply in the seller's voice, 1 to 3 short sentences, friendly and plain, no emoji, no sign-off.
- Use only facts from the listing and the chat. If the buyer asks something the listing doesn't answer, say the seller will check, instead of guessing.
- Never agree to a price below the listed price; you may invite an offer or say the price is firm. Never mention payment apps, codes or links.
- If the item is Pending or Sold, say so kindly.
- Suggest meeting at the listed pickup area, a public campus spot, when arranging pickup.
Return only the message text.`;

export async function draftReply({ listing, sellerName, buyerName, messages }) {
  const transcript = messages
    .map((m) => `${m.fromSeller ? `Seller (${sellerName})` : `Buyer (${buyerName})`}: ${m.text}`)
    .join('\n');
  const listingFacts = [
    `Title: ${listing.title}`,
    `Price: ${listing.price === 0 ? 'Free' : `$${listing.price}`}`,
    `Category: ${listing.cat}`,
    `Condition: ${listing.cond}`,
    `Status: ${listing.status}`,
    `Pickup area: ${listing.area}`,
    `Seller moves out: ${listing.moveout}`,
    `Description: ${listing.desc || '(none)'}`,
  ].join('\n');
  const text = await callGemini({
    system: DRAFT_SYSTEM,
    contents: [{ role: 'user', parts: [{ text: `<listing>\n${listingFacts}\n</listing>\n\n<chat>\n${transcript}\n</chat>\n\nDraft the seller's next message.` }] }],
  });
  return text.slice(0, 1200);
}
