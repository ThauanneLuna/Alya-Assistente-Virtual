// Função "pesquisa": decide se a mensagem precisa de internet, pesquisa e responde com fontes.
// Publicar com "Verify JWT" DESLIGADO: o token é conferido dentro da função (visitante não tem token).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { tratar } from './nucleo.mjs';

Deno.serve((req) => tratar(req, {
  env: (k: string) => Deno.env.get(k),
  criarDb: (url: string, chave: string) => createClient(url, chave, { auth: { persistSession: false } }),
}));
