import test from 'node:test';
import assert from 'node:assert';
import { tratar } from '../supabase/functions/agir/nucleo.mjs';
const req = (auth) => new Request('http://x', { method: 'POST', headers: auth ? { authorization: 'Bearer t' } : {}, body: JSON.stringify({ pergunta: 'dentista sexta' }) });
const deps = (calls) => ({ env: () => '', criarDb: () => ({ auth: { getUser: async () => ({ data: { user: { email: 'a@b' } } }) } }),
  fetchFn: async () => Response.json({ choices: [{ message: { tool_calls: calls } }] }) });
test('sem token', async () => assert.equal((await tratar(req(false), deps())).status, 401));
test('conversa comum', async () => assert.equal((await (await tratar(req(true), deps())).json()).acao, null));
test('ação', async () => {
  const c = [{ function: { name: 'criar_tarefa', arguments: '{"titulo":"Dentista","quando":"2027-01-01T09:00"}' } }];
  assert.deepEqual(await (await tratar(req(true), deps(c))).json(), { acao: 'criar_tarefa', titulo: 'Dentista', quando: '2027-01-01T09:00' });
});
