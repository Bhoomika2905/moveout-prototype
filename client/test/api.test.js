import { test } from 'node:test';
import assert from 'node:assert/strict';
import { api } from '../src/api.js';

const abortError = () => Object.assign(new Error('The operation was aborted.'), { name: 'AbortError' });

// The item page cancels its first request when the login check finishes. If that request was cancelled
// while its body was being read, api() used to resolve with {} and the page crashed reading listing.price.
test('a request cancelled while its body is read rejects with AbortError', async () => {
  globalThis.fetch = async () => ({ ok: true, json: async () => { throw abortError(); } });
  await assert.rejects(api('/listings/1'), { name: 'AbortError' });
});

test('a non-JSON body still becomes an empty object', async () => {
  globalThis.fetch = async () => ({ ok: true, json: async () => { throw new SyntaxError('Unexpected token'); } });
  assert.deepEqual(await api('/health'), {});
});
