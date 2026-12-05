import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { mock } from 'node:test';
import mongoose from 'mongoose';
import listingRoutes from '../src/routes/listings.js';
import conversationRoutes from '../src/routes/conversations.js';
import aiRoutes from '../src/routes/ai.js';
import { Listing } from '../src/models/Listing.js';
import { Conversation } from '../src/models/Conversation.js';
import { Message } from '../src/models/Message.js';
import { User } from '../src/models/User.js';
import { todayISO } from '../src/lib/constants.js';
import { config } from '../src/config.js';

// Exercise the real route handlers and permission middleware with an isolated data layer.
// These tests neither connect to MongoDB nor send requests to Gemini or the hosted app.
afterEach(() => mock.restoreAll());

const id = () => new mongoose.Types.ObjectId();
const buyer = { _id: id(), name: 'Buyer', blocked: [], saved: [], createdAt: new Date(0) };
const seller = { _id: id(), name: 'Seller', blocked: [], saved: [] };
const listing = (changes = {}) => ({
  _id: id(), seller, title: 'Study desk', cat: 'Desks', cond: 'Good', price: 30,
  area: 'Main Quad', moveout: '9999-12-31', status: 'Available', deleted: false, reportCount: 0,
  ...changes,
});
const conversation = (item) => ({
  _id: id(), listing: item, buyer, seller, buyerReadAt: new Date(0), sellerReadAt: new Date(0),
  lastSender: buyer._id, lastMessageAt: new Date(0), lastText: 'Hello', save: async () => {},
});
const populated = (value) => ({
  populate() { return this; },
  then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); },
});

async function request(router, method, path, { user = buyer, body = {}, params = {} } = {}) {
  const route = router.stack.find((layer) => layer.route?.path === path && layer.route.methods[method]);
  assert.ok(route, `${method} ${path} exists`);
  const req = { user, body, params, query: {} };
  const res = {
    statusCode: 200, sent: false,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; this.sent = true; return this; },
  };
  for (const layer of route.route.stack) {
    if (res.sent) break;
    await layer.handle(req, res, (error) => { if (error) throw error; });
  }
  assert.ok(res.sent, 'route completed with a response');
  return res;
}

function mockSend(item) {
  mock.method(Listing, 'findById', () => populated(item));
  mock.method(User, 'findById', async () => seller);
  mock.method(Conversation, 'findOne', async () => null);
  const createConversation = mock.method(Conversation, 'create', async () => conversation(item));
  const createMessage = mock.method(Message, 'create', async (fields) => ({ ...fields, _id: id(), createdAt: new Date() }));
  return { createConversation, createMessage };
}

for (const [name, user, expected] of [
  ['anonymous visitor', null, 404], ['buyer', buyer, 404],
  ['seller', seller, 200], ['admin', { ...buyer, isAdmin: true }, 200],
]) {
  test(`hidden listing detail: ${name} gets ${expected}`, async () => {
    const item = listing({ reportCount: config.reportHideThreshold });
    mock.method(Listing, 'findById', () => populated(item));
    mock.method(Conversation, 'findOne', async () => null);
    const res = await request(listingRoutes, 'get', '/:id', { user, params: { id: String(item._id) } });
    assert.equal(res.statusCode, expected);
    if (expected === 404) assert.equal(res.body.listing, undefined);
    else assert.equal(res.body.listing.hidden, true);
  });
}

test('expired listing stays readable without enabling a new inquiry', async () => {
  const item = listing({ moveout: '2000-01-01' });
  mock.method(Listing, 'findById', () => populated(item));
  mock.method(Conversation, 'findOne', async () => null);
  const res = await request(listingRoutes, 'get', '/:id', { user: null, params: { id: String(item._id) } });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.listing.expired, true);
});

for (const [name, changes, expected] of [
  ['hidden', { reportCount: config.reportHideThreshold }, 409],
  ['expired', { moveout: '2000-01-01' }, 409],
  ['sold', { status: 'Sold' }, 409],
  ['deleted', { deleted: true }, 404],
]) {
  test(`${name} listing rejects new inquiries without writing a conversation or message`, async () => {
    const item = listing(changes);
    const { createConversation, createMessage } = mockSend(item);
    const res = await request(conversationRoutes, 'post', '/', { body: { listingId: String(item._id), text: 'Available?' } });
    assert.equal(res.statusCode, expected);
    assert.equal(createConversation.mock.callCount(), 0);
    assert.equal(createMessage.mock.callCount(), 0);
  });
}

for (const changes of [{ status: 'Available' }, { status: 'Pending' }, { moveout: todayISO() }]) {
  test(`valid inquiry still sends: ${JSON.stringify(changes)}`, async () => {
    const item = listing(changes);
    const { createMessage } = mockSend(item);
    const res = await request(conversationRoutes, 'post', '/', { body: { listingId: String(item._id), text: 'Available?' } });
    assert.equal(res.statusCode, 201);
    assert.equal(createMessage.mock.callCount(), 1);
    assert.ok(res.body.conversationId);
  });
}

for (const [name, changes, expected] of [
  ['hidden', { reportCount: config.reportHideThreshold }, 409],
  ['expired', { moveout: '2000-01-01' }, 201],
]) {
  test(`existing ${name} conversation: sending returns ${expected}`, async () => {
    const item = listing(changes);
    const conv = conversation(item);
    const { createMessage } = mockSend(item);
    mock.method(Conversation, 'findById', () => populated(conv));
    const res = await request(conversationRoutes, 'post', '/:id/messages', { params: { id: String(conv._id) }, body: { text: 'Pickup update' } });
    assert.equal(res.statusCode, expected);
    assert.equal(createMessage.mock.callCount(), expected === 201 ? 1 : 0);
  });
}

test('hidden listing cannot generate an AI reply', async () => {
  const conv = conversation(listing({ reportCount: config.reportHideThreshold }));
  mock.method(Conversation, 'findById', () => populated(conv));
  const history = mock.method(Message, 'find', () => { throw new Error('should reject before querying messages or calling Gemini'); });
  const res = await request(aiRoutes, 'post', '/draft-reply', { user: seller, body: { conversationId: String(conv._id) } });
  assert.equal(res.statusCode, 409);
  assert.equal(history.mock.callCount(), 0);
});

function mockHistory(conv, count) {
  // Each group of three has the same timestamp, exercising deterministic ordering by ID.
  const rows = Array.from({ length: count }, (_, n) => ({
    _id: new mongoose.Types.ObjectId((n + 1).toString(16).padStart(24, '0')),
    sender: seller._id, text: `message ${n + 1}`, createdAt: new Date(1700000000000 + Math.floor(n / 3)),
  }));
  mock.method(Conversation, 'findById', () => populated(conv));
  mock.method(Conversation, 'updateOne', async () => {});
  mock.method(Message, 'find', () => ({
    sort(order) {
      rows.sort((a, b) => {
        for (const [key, direction] of Object.entries(order)) {
          const av = key === '_id' ? String(a[key]) : +a[key];
          const bv = key === '_id' ? String(b[key]) : +b[key];
          if (av !== bv) return (av > bv ? 1 : -1) * direction;
        }
        return 0;
      });
      return this;
    },
    limit(n) { return Promise.resolve(rows.slice(0, n)); },
  }));
}

for (const count of [0, 3, 500, 501, 525]) {
  test(`${count} messages: returns the latest window in chronological order`, async () => {
    // Reports must pause writes without taking away the participants' readable history.
    const conv = conversation(listing({ reportCount: config.reportHideThreshold }));
    mockHistory(conv, count);
    const res = await request(conversationRoutes, 'get', '/:id', { params: { id: String(conv._id) } });
    assert.equal(res.statusCode, 200);
    const expected = Array.from({ length: Math.min(count, 500) }, (_, n) => `message ${Math.max(0, count - 500) + n + 1}`);
    assert.deepEqual(res.body.messages.map((m) => m.text), expected);
    assert.equal(res.body.hasOlderMessages, count > 500);
  });
}

test('a nonparticipant cannot read the newest message window', async () => {
  const conv = conversation(listing());
  mockHistory(conv, 501);
  const res = await request(conversationRoutes, 'get', '/:id', { user: { ...buyer, _id: id() }, params: { id: String(conv._id) } });
  assert.equal(res.statusCode, 404);
  assert.equal(res.body.messages, undefined);
});
