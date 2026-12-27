// Alya Core: troca de provedor de IA. Roda no servidor (Supabase/desktop), nunca no navegador.
const P = {
  groq: { url: 'https://api.groq.com/openai/v1/chat/completions', key: 'GROQ_API_KEY', model: 'openai/gpt-oss-120b' },
  gemini: { url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', key: 'GEMINI_API_KEY' },
  ollama: { url: 'http://127.0.0.1:11434/v1/chat/completions' }, // só no computador
};

// env: função que lê variável de ambiente. Modelos: GROQ_MODEL, GEMINI_MODEL, OLLAMA_MODEL.
export async function responder(messages, { ordem = ['groq', 'gemini'], env, fetchFn = fetch, timeout = 20000 }) {
  const falhas = [];
  for (const nome of ordem) {
    const p = P[nome];
    if (!p) { falhas.push(`${nome}: desconhecido`); continue; }
    const model = env(`${nome.toUpperCase()}_MODEL`) || p.model;
    const chave = p.key && env(p.key);
    if (!model || (p.key && !chave)) { falhas.push(`${nome}: não configurado`); continue; }
    try {
      const r = await fetchFn(p.url, {
        method: 'POST',
        signal: AbortSignal.timeout(timeout),
        headers: { 'Content-Type': 'application/json', ...(chave && { Authorization: `Bearer ${chave}` }) },
        body: JSON.stringify({ model, messages }),
      });
      if (!r.ok) { falhas.push(`${nome}: HTTP ${r.status}`); continue; }
      const texto = (await r.json()).choices?.[0]?.message?.content?.trim();
      if (texto) return { texto, provedor: nome };
      falhas.push(`${nome}: resposta vazia`);
    } catch (e) { falhas.push(`${nome}: ${e.name}`); }
  }
  throw new Error('Nenhum provedor respondeu (' + falhas.join('; ') + ')');
}
