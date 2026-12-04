import fs from 'node:fs/promises';
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';
import { CATS, CONDS } from './constants.js';

// Claude powers two assists: filling a listing from one photo, and drafting a seller's reply.
// Both only pre-fill text that the user reviews; nothing is published or sent automatically.
const MODEL = 'claude-opus-5-5';
const TIMEOUT_MS = 45_000;

const client = config.anthropicKey
  ? new Anthropic({ apiKey: config.anthropicKey, timeout: TIMEOUT_MS, maxRetries: 1 })
  : null;

export const aiEnabled = Boolean(client);

export class AIError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

// Server-side fallback: if a request is declined by a safety classifier, the API
// re-runs it on a fallback model inside the same call.
const FALLBACK = { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };

async function callClaude(params) {
  if (!client) throw new AIError('AI is not set up on this server. Fill in the details by hand.', 503);
  let response;
  try {
    response = await client.beta.messages.create({ model: MODEL, ...FALLBACK, ...params });
  } catch (err) {
    if (err instanceof Anthropic.APIConnectionTimeoutError) {
      throw new AIError('Claude took too long to answer. Fill in the details by hand, or try again.', 504);
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new AIError('Claude is busy right now. Try again in a minute, or fill in the details by hand.', 503);
    }
    if (err instanceof Anthropic.AuthenticationError) {
      console.error('[ai] The Anthropic API key was rejected. Check ANTHROPIC_API_KEY in server/.env.');
      throw new AIError('AI is not available right now. Fill in the details by hand.', 503);
    }
    if (err instanceof Anthropic.APIError) {
      console.error('[ai] Claude API error', err.status, err.message);
      throw new AIError('AI is not available right now. Fill in the details by hand.');
    }
    if (err instanceof Anthropic.APIConnectionError) {
      throw new AIError("Couldn't reach Claude. Check the server's internet connection, or fill in the details by hand.");
    }
    throw err;
  }
  if (response.stop_reason === 'refusal') {
    throw new AIError("Claude couldn't help with this one. Fill in the details by hand.", 422);
  }
  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  if (!text) throw new AIError('Claude returned an empty answer. Fill in the details by hand.');
  return text;
}

const LISTING_SCHEMA = {
  type: 'object',
  properties: {
    isSellableItem: { type: 'boolean', description: 'false if the photo does not show a physical item someone could sell' },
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
  const text = await callClaude({
    max_tokens: 4000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: LISTING_SCHEMA } },
    system: LISTING_SYSTEM,
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: mediaType, data } },
        { type: 'text', text: 'Write the MoveOut listing fields for the item in this photo.' },
      ],
    }],
  });
  let out;
  try {
    out = JSON.parse(text);
  } catch {
    throw new AIError("Claude's answer couldn't be read. Fill in the details by hand.");
  }
  if (!out.isSellableItem) {
    throw new AIError("Claude couldn't find an item to sell in that photo. Try a clearer photo, or fill in the details by hand.", 422);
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
  const text = await callClaude({
    max_tokens: 4000,
    output_config: { effort: 'low' },
    system: DRAFT_SYSTEM,
    messages: [{
      role: 'user',
      content: `<listing>\n${listingFacts}\n</listing>\n\n<chat>\n${transcript}\n</chat>\n\nDraft the seller's next message.`,
    }],
  });
  return text.slice(0, 1200);
}
