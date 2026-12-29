// Function calling: a IA escolhe a ação; quem executa (com confirmação) é o site.
const CORS = { 'Access-Control-Allow-Origin': 'https://thauanneluna.github.io', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const s = { type: 'string' };
const quando = { type: 'string', description: 'Data e hora local, AAAA-MM-DDTHH:mm' };
const f = (name, description, properties = {}, required = []) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties, required } } });
export const FERRAMENTAS = [
  f('criar_tarefa', 'Algo que a pessoa precisa fazer, com ou sem prazo', { titulo: s, quando }, ['titulo']),
  f('criar_lembrete', 'Aviso ou compromisso em um momento específico', { titulo: s, quando }, ['titulo', 'quando']),
  f('listar_tarefas', 'Mostrar as tarefas pendentes'),
  f('concluir_tarefa', 'A pessoa diz que já fez uma tarefa', { titulo: s }, ['titulo']),
];
export async function tratar(req, { env, criarDb, fetchFn = fetch }) {
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return json(405, {});
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return json(401, {});
  const { data } = await criarDb(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY')).auth.getUser(token);
  if (!data?.user) return json(401, {});
  const ok = (env('PESQUISA_EMAILS') ?? '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
  if (ok.length && !ok.includes(String(data.user.email).toLowerCase())) return json(403, {});
  let b;
  try { b = await req.json(); } catch { return json(400, {}); }
  const pergunta = String(b?.pergunta ?? '').trim();
  if (!pergunta || pergunta.length > 500) return json(200, { acao: null });
  try {
    const r = await fetchFn('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', signal: AbortSignal.timeout(10000),
      headers: { Authorization: 'Bearer ' + env('GROQ_API_KEY'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'openai/gpt-oss-20b', reasoning_effort: 'low', tools: FERRAMENTAS, tool_choice: 'auto',
        messages: [{ role: 'system', content: `Agora é ${String(b.agora ?? '').slice(0, 80)} (horário local). Use uma ferramenta só se a pessoa quiser registrar, ver ou concluir algo dela. Perguntas e conversa: não use ferramenta. Sem horário informado, use 09:00.` },
          { role: 'user', content: pergunta }] }),
    });
    if (!r.ok) return json(502, {});
    const c = (await r.json()).choices?.[0]?.message?.tool_calls?.[0]?.function;
    if (!c || !FERRAMENTAS.some((t) => t.function.name === c.name)) return json(200, { acao: null });
    const a = JSON.parse(c.arguments || '{}');
    return json(200, { acao: c.name, titulo: String(a.titulo ?? '').slice(0, 200), quando: /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(a.quando) ? a.quando.slice(0, 16) : '' });
  } catch { return json(502, {}); }
}
