// =====================================================================
// worker.mjs — entrada do robô no Cloudflare Workers (plano grátis)
// Variáveis (Settings > Variables and Secrets), do tipo Secret:
//   TELEGRAM_TOKEN            token do @BotFather
//   FIREBASE_SERVICE_ACCOUNT  conteúdo do .json da conta de serviço do Firebase
// Gatilho (Settings > Triggers > Cron): */5 * * * *
// Depois de publicar, abra uma vez: https://<seu-worker>.workers.dev/configurar
// =====================================================================
import { criarFirestore } from './firestore.mjs';
import { criarTelegram, tratarUpdate, rodadaAvisos, pessoas } from './robo.mjs';
import { processarFila } from './acoes.mjs';

const APP = 'https://nvmusicrp.github.io';
const COMANDOS = [
  ['proximos', 'Seus próximos cultos'], ['escala', 'Próximos cultos com a banda'], ['repertorio', 'Repertório do próximo culto'],
  ['confirmar', 'Confirmar presença'], ['musica', 'Procurar música no acervo'], ['avisos', 'Horários e prazos'],
  ['soberep', 'Publicar repertório (cole o texto)'], ['pendentes', 'Quem não confirmou (líder/gestor do app)'], ['ajuda', 'Tudo o que o robô faz'], ['parar', 'Deixar de receber avisos']
];

async function segredo(token) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nvmusic:' + token));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
}
function contexto(env) {
  if (!env.TELEGRAM_TOKEN || !env.FIREBASE_SERVICE_ACCOUNT) throw new Error('Faltam as variáveis TELEGRAM_TOKEN e/ou FIREBASE_SERVICE_ACCOUNT no Cloudflare.');
  return { fs: criarFirestore(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)), tg: criarTelegram(env.TELEGRAM_TOKEN), agora: Date.now(), app: APP, log: (...a) => console.log(...a) };
}
const pagina = (titulo, corpo, status = 200) => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + titulo + '</title><body style="font-family:system-ui;max-width:560px;margin:40px auto;padding:0 16px;line-height:1.5"><h1>' + titulo + '</h1>' + corpo + '</body>', { status, headers: { 'content-type': 'text/html; charset=utf-8' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (url.pathname === '/telegram' && req.method === 'POST') {
        if (req.headers.get('x-telegram-bot-api-secret-token') !== await segredo(env.TELEGRAM_TOKEN)) return new Response('não', { status: 401 });
        const u = await req.json();
        try { await tratarUpdate(u, contexto(env)); } catch (e) { console.error('update falhou', e && e.stack || e); }
        return new Response('ok');   // sempre 200, para o Telegram não repetir
      }
      if (url.pathname === '/notificar') {   // chamado pelos botões do app logo depois de gravar o pedido
        const cors = { 'access-control-allow-origin': APP, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type' };
        if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
        if (req.method !== 'POST') return new Response('use POST', { status: 405, headers: cors });
        let feitos = [];
        try { feitos = await processarFila(contexto(env), pessoas); } catch (e) { return new Response(JSON.stringify({ ok: false, erro: String(e.message || e) }), { status: 500, headers: { ...cors, 'content-type': 'application/json' } }); }
        return new Response(JSON.stringify({ ok: true, feitos }), { headers: { ...cors, 'content-type': 'application/json' } });
      }
      if (url.pathname === '/configurar') {
        const ctx = contexto(env);
        const eu = await ctx.tg('getMe', {});
        if (!eu.ok) return pagina('❌ Token do Telegram recusado', '<p>Confira a variável TELEGRAM_TOKEN.</p><pre>' + (eu.description || '') + '</pre>', 500);
        const wh = await ctx.tg('setWebhook', { url: url.origin + '/telegram', secret_token: await segredo(env.TELEGRAM_TOKEN), allowed_updates: ['message', 'callback_query'], drop_pending_updates: false });
        await ctx.tg('setMyCommands', { commands: COMANDOS.map(([command, description]) => ({ command, description })) });
        let banco = 'ok';
        try { await ctx.fs.set('config/telegram', { bot: eu.result.username, nome: eu.result.first_name || '', url: url.origin, em: Date.now() }); }
        catch (e) { banco = String(e.message || e); }
        const ok = wh.ok && banco === 'ok';
        return pagina(ok ? '✅ Robô configurado' : '⚠️ Quase lá',
          '<p>Robô: <b>@' + eu.result.username + '</b></p><p>Telegram (webhook): ' + (wh.ok ? '✅' : '❌ ' + (wh.description || '')) + '</p><p>Firebase: ' + (banco === 'ok' ? '✅' : '❌ ' + banco.replace(/</g, '&lt;')) + '</p>'
          + (ok ? '<p>Pode fechar esta página. Agora os comandos respondem na hora.</p>' : '<p>Corrija o item com ❌ e abra esta página de novo.</p>'), ok ? 200 : 500);
      }
      return pagina('Robô NV Music', '<p>No ar. Para configurar, abra <a href="/configurar">/configurar</a>.</p>');
    } catch (e) {
      return pagina('❌ Erro', '<pre>' + String(e && e.message || e).replace(/</g, '&lt;') + '</pre>', 500);
    }
  },
  async scheduled(evento, env, ctx) {
    ctx.waitUntil(rodadaAvisos(contexto(env)).catch(e => console.error('rodada falhou', e && e.stack || e)));
  }
};
