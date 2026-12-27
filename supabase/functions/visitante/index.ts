// Função "visitante": responde perguntas básicas e, se pedido, fala com a Manuela (Azure).
// Aceita as últimas 6 mensagens da conversa; as instruções ficam aqui no servidor.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': 'https://thauanneluna.github.io',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const SYSTEM = 'Você é a Alya, assistente simpática, confiante e um pouco travessa. Quem fala é um visitante sem conta. Responda só dúvidas gerais e rápidas, em português do Brasil, em tom de conversa, em no máximo 2 frases curtas (até 4 se pedirem detalhes). Continue no mesmo assunto até a pessoa mudar e entenda respostas curtas pelo que foi dito antes. Você não pesquisa na internet; se a resposta depender de informação atual, avise. Para memórias, projetos, tarefas, agenda ou assuntos pessoais da dona da conta, diga: "Entre na conta para falar sobre isso." Responda SOMENTE em JSON: {"fala":"...","expressao":"feliz, surpresa, confusao, concentracao, irritacao, curiosidade, tristeza, sono ou repouso"}.';

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const erro = (status, message) => json(status, { error: { message } });
const xml = (s) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return erro(405, 'Método não permitido.');
  if (req.headers.get('origin') !== CORS['Access-Control-Allow-Origin']) return erro(403, 'Origem não autorizada.');

  let pergunta = '', voz = false, msgs = [];
  try {
    const b = await req.json();
    pergunta = String(b.pergunta ?? '').trim();
    voz = b.voz === true;
    msgs = (Array.isArray(b.messages) ? b.messages : [])
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 500) }))
      .filter((m) => m.content)
      .slice(-6);
  } catch { return erro(400, 'Pedido inválido.'); }
  if (!pergunta || pergunta.length > 300) return erro(400, 'Faça uma pergunta de até 300 caracteres.');

  // A última mensagem é sempre a pergunta validada; sem histórico (site antigo), vai só ela.
  if (msgs.at(-1)?.role === 'user') msgs.pop();
  msgs.push({ role: 'user', content: pergunta });

  const db = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));
  const cota = await db.rpc('bump_guest', { p_limit: 100 });
  if (cota.error) return erro(500, 'Contador indisponível.');
  if (cota.data !== true) return erro(429, 'As mensagens gratuitas de visitantes de hoje acabaram.');

  let r;
  try {
  r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(20000),
    headers: { Authorization: 'Bearer ' + Deno.env.get('GROQ_API_KEY'), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b', reasoning_effort: 'low', max_completion_tokens: 800,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: SYSTEM }, ...msgs],
    }),
  });
  } catch { return erro(502, 'A inteligência artificial demorou demais. Tente de novo.'); }
  if (!r.ok) return erro(502, 'A inteligência artificial não respondeu agora.');
  let fala = '', expressao = 'repouso';
  try {
    const o = JSON.parse((await r.json()).choices[0].message.content);
    fala = String(o.fala ?? '').trim().slice(0, 400);
    expressao = String(o.expressao ?? 'repouso');
  } catch { return erro(502, 'Resposta em formato inesperado.'); }
  if (!fala) return erro(502, 'Resposta vazia.');

  // Voz é opcional: se falhar, a resposta segue em texto.
  let audio = null;
  const key = Deno.env.get('AZURE_SPEECH_KEY'), region = Deno.env.get('AZURE_SPEECH_REGION');
  if (voz && key && region && (await db.rpc('visit_fala', { p: fala.length })).data === true) {
    try {
      const a = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml',
          'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'alya',
        },
        body: `<speak version="1.0" xml:lang="pt-BR"><voice name="pt-BR-ManuelaNeural">${xml(fala)}</voice></speak>`,
      });
      if (a.ok) {
        const u = new Uint8Array(await a.arrayBuffer());
        let s = '';
        for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
        audio = btoa(s);
      } else console.error('Azure', a.status);
    } catch (e) { console.error('Azure', String(e)); }
  }
  return json(200, { fala, expressao, audio });
});
