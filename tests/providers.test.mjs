import test from 'node:test';
import assert from 'node:assert/strict';
import { responder } from '../core/providers.mjs';

const env = (k) => ({ GROQ_API_KEY: 'x', GEMINI_API_KEY: 'y', GEMINI_MODEL: 'm' })[k];
const ok = { ok: true, json: async () => ({ choices: [{ message: { content: 'oi' } }] }) };

test('passa para o Gemini quando o Groq falha', async () => {
  const r = await responder([], { env, fetchFn: async (u) => u.includes('groq') ? { ok: false, status: 429 } : ok });
  assert.deepEqual(r, { texto: 'oi', provedor: 'gemini' });
});
test('ignora provedor sem chave', async () => {
  await assert.rejects(responder([], { env: () => undefined, fetchFn: async () => ok }), /não configurado/);
});
