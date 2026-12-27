# Alya: auditoria e plano

## O que existe hoje
| Módulo | Arquivos |
|---|---|
| Interface, avatar e voz | index.html, style.css, app.js |
| Memória e conta | store.js |
| Histórico, projetos, tarefas, agenda | historico.js, projetos.js, tarefas.js, lembretes.js, extras.js |
| IA | funções Supabase `alya` e `visitante` |
| Voz | função `tts` (conta), Azure Manuela (visitante) |

## Pontos encontrados
1. O código das funções `alya` e `tts` e o SQL (tabelas/RLS) não estão no ZIP. Sem eles não dá para auditar segurança nem a voz Estela.
2. O app.js envia o prompt de sistema pelo navegador. Conferir se a função `alya` o aceita; o ideal é o prompt ficar só no servidor.
3. app.js mistura avatar, voz, chat e navegação. Separar aos poucos (primeiro a voz).
4. Não há service worker: o app não funciona offline nem sincroniza alterações depois.
5. A checagem de origem de `visitante` não impede chamadas fora do navegador; a proteção real é a cota diária.

## Decisões
- `core/providers.mjs` já alterna Groq, Gemini e Ollama. **Ainda não está ligado à produção.**
- Ollama no computador não é alcançado pela função na nuvem: o modo local/híbrido precisa rodar no serviço desktop.
- Tauri: compatível em princípio (site estático). Testar no Windows: login, microfone e reconhecimento de voz no WebView2, e a origem aceita pelas funções (CORS).
- Serviço Python: só em 127.0.0.1, token local, validação de origem, lista fixa de ferramentas, sem terminal livre, confirmação e registro nas ações sensíveis.

## Próximas etapas
1. Trazer `alya`, `tts` e o SQL para o repositório; ligar o core à função `alya`.
2. Sincronização offline (IDs do cliente e conflito por versão).
3. Voz (Estela), depois experiência Android.
4. Com computador: serviço Python, Tauri, ferramentas, wake word (OpenWakeWord), Faster-Whisper, Ollama.

## Testar
`node --test tests/providers.test.mjs` (Node 18+, sem instalar nada).

Depende de internet e cotas: Groq, Gemini, Speechify, Azure e Supabase.
