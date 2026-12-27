# Pesquisa na internet

Fluxo: chat → função `pesquisa` → precisa pesquisar?
- Não: o site segue para `alya` (conta) ou `visitante`, como antes.
- Sim: Tavily busca → Groq resume → resposta com fontes.

A decisão usa regras simples (`triagem`) e, na conta, o modelo `openai/gpt-oss-20b`.
Visitante só pesquisa com pedido explícito ou sinal de assunto atual.

## Configurar (uma vez)
1. Criar uma chave em https://tavily.com (plano grátis, 1.000 créditos/mês, sem cartão).
2. Supabase → Edge Functions → Secrets → `TAVILY_API_KEY`. O `GROQ_API_KEY` já é usado pela `visitante`.
3. Publicar a função `pesquisa` com os arquivos `index.ts` e `nucleo.mjs`, com **Verify JWT desligado**.
   Pela CLI: `supabase functions deploy pesquisa --no-verify-jwt`
4. Enviar `index.html`, `js/`, `css/` ao GitHub.

Secrets opcionais:
- `PESQUISA_EMAILS`: e-mails (separados por vírgula) que podem pesquisar com conta. Recomendado.
- `PESQUISA_VISITANTE=nao`: desliga a pesquisa para visitantes.

## Limites
- Tavily grátis: 1.000 pesquisas básicas por mês; ao acabar, a Alya avisa.
- Groq grátis: há limites por minuto e por dia (ver o painel da conta).
- Visitante: cada pesquisa conta na cota diária de visitantes; a voz usada é a do navegador.
- A resposta com pesquisa não usa as memórias salvas.

## Testar
`node --test tests/*.test.mjs`
