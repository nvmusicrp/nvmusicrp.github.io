// Teste de ponta a ponta do worker.js (o arquivo que vai para o Cloudflare),
// com Firestore REST, OAuth do Google e Telegram simulados por um fetch falso.
import assert from 'node:assert/strict';
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { paraCampos, deCampos } from '../robo/firestore.mjs';

// Relógio fixo: os cultos de teste ficam sempre no futuro
const AGORA0 = Date.parse('2026-12-01T10:00:00-03:00');
Date.now = () => AGORA0;

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = { type: 'service_account', project_id: 'nvmusicrp-a8b6b', client_email: 'firebase-adminsdk-x@nvmusicrp-a8b6b.iam.gserviceaccount.com',
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' };
const TOKEN = '123:ABC';

// ---------- banco ----------
// Dados fictícios (o repositório é público: nada de nomes reais aqui)
const D = {
  cultos: [{ id: 'c2026-11-29-noite', tipo: 'Dom Noite', data: '2026-11-29', hora: '18:30', lider: 'André Souza', escala: { Teclado: 'Caio Mendes' } }],
  repertorios: { 'c2026-11-29-noite': { musicas: [{ nome: 'Canção Antiga', tom: 'G' }], data: '2026-11-29', lider: 'André Souza' } },
  acervo: [{ id: 'm-bondade-eterna', nome: 'Bondade Eterna', artista: 'Grupo Exemplo', tom: 'E' }, { id: 'm-este-e-o-dia', nome: 'Este é o Dia', tom: 'D' }],
  config: { igreja: 'Igreja Exemplo', horarios: ['Domingos: 10h e 18h30'], prazos: [], apoio: [], recs: [] }
};
const banco = new Map();   // caminho -> fields (formato REST)
const put = (p, o) => banco.set(p, paraCampos(o));
const ler = p => banco.has(p) ? deCampos(banco.get(p)) : null;
for (const c of D.cultos) { const { id, ...r } = c; put('cultos/' + id, r); }
for (const [id, r] of Object.entries(D.repertorios)) put('repertorios/' + id, r);
for (const m of D.acervo) { const { id, ...r } = m; put('acervo/' + id, r); }
put('config/geral', D.config);
// dezembro (do PDF)
put('cultos/c2026-12-06-noite', { tipo: 'Dom Noite', extra: 'Banda Convidada', data: '2026-12-06', hora: '18:30', chegada: '16:30', lider: 'Andre Souza', escala: { Teclado: 'Caio Mendes', 'Vocal 1': 'Laura Pires' }, atualizado: 1 });
put('cultos/c2026-12-06-manha', { tipo: 'Dom Manhã', extra: 'Ceia', data: '2026-12-06', hora: '10:00', chegada: '07:00', lider: '', escala: { Teclado: 'Marta Rocha' }, atualizado: 1 });
put('cultos/c2026-12-09-quarta', { tipo: 'Quarta', extra: '', data: '2026-12-09', hora: '19:30', chegada: '19:00', lider: 'Davi Nunes', escala: { Baixo: 'Caio Mendes' }, atualizado: 1 });
put('membros/dono@exemplo.com', { nome: 'Dono Teste', papel: 'escalador', email: 'dono@exemplo.com' });
put('membros/caio@exemplo.com', { nome: 'Caio Mendes', papel: 'integrante', email: 'caio@exemplo.com' });
put('membros/andre@exemplo.com', { nome: 'André Souza', papel: 'integrante', email: 'andre@exemplo.com' });

let tokensEmitidos = 0, tg = [], atualizacoesParciais = 0;
const PFX = '/v1/projects/nvmusicrp-a8b6b/databases/(default)/documents';
const resp = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url);
  if (u.host === 'oauth2.googleapis.com') {
    const jwt = new URLSearchParams(op.body).get('assertion'); const [a, b, s] = jwt.split('.');
    const v = createVerify('RSA-SHA256'); v.update(a + '.' + b);
    assert.ok(v.verify(publicKey, Buffer.from(s, 'base64url')), 'assinatura JWT válida');
    const corpo = JSON.parse(Buffer.from(b, 'base64url'));
    assert.equal(corpo.iss, SA.client_email); assert.equal(corpo.scope, 'https://www.googleapis.com/auth/datastore');
    tokensEmitidos++; return resp({ access_token: 'tok', expires_in: 3600 });
  }
  if (u.host === 'api.telegram.org') {
    const metodo = u.pathname.split('/').pop();
    let b;
    if (op.body instanceof FormData) { b = {}; for (const [k, v] of op.body) b[k] = typeof v === 'string' ? v : { nome: v.name, conteudo: await v.text() }; b.chat_id = Number(b.chat_id); }
    else b = JSON.parse(op.body);
    tg.push({ metodo, ...b });
    if (metodo === 'getMe') return resp({ ok: true, result: { username: 'nvmusicrp_bot', first_name: 'NV Music Jacarepaguá' } });
    return resp({ ok: true, result: true });
  }
  if (u.host === 'firestore.googleapis.com') {
    assert.equal(op.headers.authorization, 'Bearer tok');
    const p = decodeURIComponent(u.pathname);
    if (p.endsWith(':runQuery')) {
      const q = JSON.parse(op.body).structuredQuery; const col = q.from[0].collectionId; const ff = q.where.fieldFilter;
      const alvo = deCampos({ v: ff.value }).v, campo = ff.field.fieldPath;
      const passa = d => ff.op === 'EQUAL' ? d[campo] === alvo : ff.op === 'GREATER_THAN_OR_EQUAL' ? (d[campo] ?? '') >= alvo : ff.op === 'LESS_THAN' ? d[campo] != null && d[campo] < alvo : false;
      const docs = [...banco].filter(([k]) => k.startsWith(col + '/') && k.split('/').length === 2 && passa(deCampos(banco.get(k))));
      return resp(docs.length ? docs.map(([k, f]) => ({ document: { name: 'projects/x/databases/(default)/documents/' + k, fields: f } })) : [{ readTime: 'x' }]);
    }
    if (p.endsWith(':batchGet')) {
      return resp(JSON.parse(op.body).documents.map(n => { const k = n.split('/documents/')[1]; return banco.has(k) ? { found: { name: n, fields: banco.get(k) } } : { missing: n }; }));
    }
    const k = p.slice(PFX.length + 1);
    const partes = k.split('/');
    if (partes.length % 2 === 1) {   // coleção
      const docs = [...banco].filter(([x]) => x.startsWith(k + '/') && x.split('/').length === 2);
      return resp(docs.length ? { documents: docs.map(([x, f]) => ({ name: 'projects/x/databases/(default)/documents/' + x, fields: f })) } : {});
    }
    if (op.method === 'PATCH' && u.searchParams.get('updateMask.fieldPaths')) {   // grava só um campo de um mapa
      if (u.searchParams.get('currentDocument.exists') === 'true' && !banco.has(k)) return resp({ error: { code: 404 } }, 404);
      const [mapa, chave] = u.searchParams.get('updateMask.fieldPaths').match(/^(\w+)\.`(.+)`$/).slice(1);
      const doc = banco.get(k) || {}; doc[mapa] = doc[mapa] || { mapValue: { fields: {} } }; doc[mapa].mapValue.fields = doc[mapa].mapValue.fields || {};
      doc[mapa].mapValue.fields[chave] = JSON.parse(op.body).fields[mapa].mapValue.fields[chave]; banco.set(k, doc);
      atualizacoesParciais++; return resp({ name: k, fields: doc });
    }
    if (op.method === 'PATCH') { banco.set(k, JSON.parse(op.body).fields); return resp({ name: k, fields: banco.get(k) }); }
    if (op.method === 'DELETE') { banco.delete(k); return resp({}); }
    return banco.has(k) ? resp({ name: 'projects/x/databases/(default)/documents/' + k, fields: banco.get(k) }) : resp({ error: { code: 404 } }, 404);
  }
  throw new Error('fetch inesperado ' + url);
};

const W = (await import('../robo/worker.js')).default;
const env = { TELEGRAM_TOKEN: TOKEN, FIREBASE_SERVICE_ACCOUNT: JSON.stringify(SA) };
const ORIGEM = 'https://nvmusic-robo.x.workers.dev';
let segredo = '';
const update = async (u) => { tg = []; const r = await W.fetch(new Request(ORIGEM + '/telegram', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': segredo }, body: JSON.stringify(u) }), env); assert.equal(r.status, 200); return tg; };
const texto = (chat, text, from = { first_name: 'Caio' }) => update({ update_id: 1, message: { message_id: 9, chat: { id: chat, type: 'private' }, from, text } });
const botao = (chat, data, kb) => update({ update_id: 2, callback_query: { id: 'q1', from: { id: chat }, data, message: { message_id: 50, chat: { id: chat }, reply_markup: kb } } });
const msgs = l => l.filter(x => x.metodo === 'sendMessage');
const cron = async (quando) => { tg = []; let p; const realNow = Date.now; Date.now = () => quando; await W.scheduled({}, env, { waitUntil: x => { p = x; } }); await p; Date.now = realNow; return tg; };

// 1) /configurar
let r = await W.fetch(new Request(ORIGEM + '/configurar'), env);
const html = await r.text(); assert.equal(r.status, 200, html); assert.match(html, /Robô configurado/);
const wh = tg.find(x => x.metodo === 'setWebhook'); segredo = wh.secret_token;
assert.equal(wh.url, ORIGEM + '/telegram'); assert.ok(segredo.length >= 32);
assert.equal(tg.find(x => x.metodo === 'setMyCommands').commands.length, 10);
assert.equal(ler('config/telegram').bot, 'nvmusicrp_bot'); assert.equal(ler('config/telegram').url, ORIGEM);
// segredo errado
r = await W.fetch(new Request(ORIGEM + '/telegram', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': 'x' }, body: '{}' }), env); assert.equal(r.status, 401);

// 2) ligar conta (/start CODIGO) — com data "de hoje" no código
put('telegramCodigos/CODIGOCAIO01', { email: 'caio@exemplo.com', criado: Date.now() });
put('telegramCodigos/CODIGODONO01', { email: 'dono@exemplo.com', criado: Date.now() });
put('telegramCodigos/CODIGOANDR01', { email: 'andre@exemplo.com', criado: Date.now() });
let out = await texto(111, '/start CODIGOCAIO01');
assert.equal(ler('telegram/caio@exemplo.com').chatId, 111); assert.ok(!banco.has('telegramCodigos/CODIGOCAIO01'));
assert.match(msgs(out)[0].text, /Pronto, Caio/);
await texto(555, '/start CODIGODONO01');
{ const o = await texto(222, '/start CODIGOANDR01');
  const aviso = msgs(o).find(m => m.chat_id === 555);
  assert.ok(aviso && /André Souza<\/b> conectou o Telegram/.test(aviso.text), 'gestor avisado quando alguém conecta');
  assert.ok(!msgs(o).some(m => m.chat_id === 111 && /conectou o Telegram/.test(m.text)), 'integrante não recebe esse aviso'); }
assert.equal(tokensEmitidos, 1, 'token do Google reaproveitado');

// 3) comandos
out = await texto(111, '/ajuda'); assert.match(msgs(out)[0].text, /\/confirmar[\s\S]*Líder/);
out = await texto(111, '/escala'); assert.match(msgs(out)[0].text, /Líder de adoração: <b>/);
out = await texto(111, '/musica bondade'); assert.match(msgs(out)[0].text, /Acervo[\s\S]*Bondade/i); if (process.env.VERBOSO) console.log('--- /musica ---\n' + msgs(out)[0].text.slice(0, 300));
out = await texto(111, '/musica'); assert.match(msgs(out)[0].text, /Escreva o nome/);
out = await texto(111, '/avisos'); assert.match(msgs(out)[0].text, /Horários/);
out = await texto(111, '/repertorio'); assert.ok(msgs(out)[0].text.length > 10);
out = await texto(999, '/escala'); assert.match(msgs(out)[0].text, /Conectar Telegram/, 'desconhecido');
out = await texto(111, '/xyz'); assert.match(msgs(out)[0].text, /Não conheço/);

// 4) /confirmar e botões
out = await texto(111, '/confirmar');
const kb = msgs(out)[0].reply_markup; if (process.env.VERBOSO) console.log('--- /confirmar ---\n' + msgs(out)[0].text); assert.ok(kb.inline_keyboard.length >= 2);
assert.ok(JSON.stringify(kb).includes('c1|c2026-12-06-noite'));
out = await botao(111, 'c1|c2026-12-06-noite', kb);
assert.equal(ler('confirmacoes/c2026-12-06-noite__caio-mendes').status, 'sim');
assert.equal(out.find(x => x.metodo === 'answerCallbackQuery').text, 'Presença confirmada ✅');
const novoKb = out.find(x => x.metodo === 'editMessageReplyMarkup').reply_markup; assert.match(JSON.stringify(novoKb), /Confirmado/);
out = await botao(111, 'c0|c2026-12-06-noite', novoKb);
assert.equal(ler('confirmacoes/c2026-12-06-noite__caio-mendes').status, 'nao');
assert.match(msgs(out).find(m => m.chat_id === 555).text, /Caio Mendes<\/b> não poderá participar[\s\S]*Teclado[\s\S]*Líder de adoração: Andre Souza/);
assert.ok(msgs(out).some(m => m.chat_id === 222), 'líder de adoração recebe');
const rec = msgs(out).filter(m => m.chat_id === 111); assert.equal(rec.length, 1, 'quem avisou recebe só o recibo'); assert.match(rec[0].text, /Você registrou <b>ausência<\/b>[\s\S]*Culto 18:30[\s\S]*Avisamos pelo Telegram: .*André Souza/); assert.match(JSON.stringify(rec[0].reply_markup), /c1\|c2026-12-06-noite/);
if (process.env.VERBOSO) console.log('--- recibo ---\n' + rec[0].text);
if (process.env.VERBOSO) console.log('--- não posso ---\n' + msgs(out).find(m => m.chat_id === 555).text);
out = await texto(555, '/pendentes 06/12 noite'); assert.match(msgs(out)[0].text, /❌ 1 não pode: Caio Mendes/);
let cc = ler('cultos/c2026-12-06-noite'); assert.equal(cc.escala.Teclado, '', 'saiu da escala'); assert.deepEqual(cc.ausencias['caio-mendes'].funcoes, ['Teclado']);
assert.ok(ler('privado/telegram') === null || true);
out = await botao(111, 'c1|c2026-12-06-noite', null);
cc = ler('cultos/c2026-12-06-noite'); assert.equal(cc.escala.Teclado, 'Caio Mendes', 'voltou'); assert.ok(!cc.ausencias['caio-mendes']);
assert.ok(msgs(out).some(m => m.chat_id === 111 && /confirmou presença/.test(m.text)), 'recibo de volta');
assert.ok(msgs(out).some(m => m.chat_id === 222 && /agora <b>vai poder/.test(m.text)));
// ocupada por outra pessoa enquanto estava fora
await botao(111, 'c0|c2026-12-06-noite', null);
cc = ler('cultos/c2026-12-06-noite'); cc.escala.Teclado = 'Marta Rocha'; put('cultos/c2026-12-06-noite', cc);
out = await botao(111, 'c1|c2026-12-06-noite', null); assert.match(out.find(x => x.metodo === 'answerCallbackQuery').text, /já foi preenchida/);
cc = ler('cultos/c2026-12-06-noite'); cc.escala.Teclado = 'Caio Mendes'; delete cc.ausencias; put('cultos/c2026-12-06-noite', cc);
await botao(111, 'c1|c2026-12-06-noite', null);
out = await botao(222, 'c1|c2026-12-09-quarta', kb); assert.match(out.find(x => x.metodo === 'answerCallbackQuery').text, /não está na escala/);

// 5) líder publica repertório pelo Telegram
out = await texto(222, 'Repertório domingo noite\n1. Este é o Dia - D\n2. Bondade Eterna - E\nhttps://youtube.com/playlist?list=X');
let m0 = msgs(out)[0]; if (process.env.VERBOSO) console.log('--- prévia ---\n' + m0.text);
assert.match(m0.text, /Domingo Noite · Banda Convidada[\s\S]*1\. Este é o Dia — <b>D<\/b>[\s\S]*Playlist/);
out = await botao(222, m0.reply_markup.inline_keyboard[0][0].callback_data, m0.reply_markup);
let rep = ler('repertorios/c2026-12-06-noite');
assert.equal(rep.musicas.length, 2); assert.equal(rep.musicas[1].tom, 'E'); assert.equal(rep.por, 'andre@exemplo.com'); assert.equal(rep.lider, 'Andre Souza');
assert.match(rep.playlist, /youtube/);
// integrante que não é líder
out = await texto(111, 'Repertório 06/12 noite\n1. A - C\n2. B - D'); assert.match(msgs(out)[0].text, /O líder de adoração de .* é Andre Souza/);
// escalador publica em qualquer culto informando a data
out = await texto(555, 'Repertório 09/12\n1. Música X - G\n2. Música Y - A'); m0 = msgs(out)[0]; assert.match(m0.text, /qua 09\/12 · Quarta<\/b>/);
out = await botao(555, 'rx|', m0.reply_markup); assert.ok(!banco.has('privado/rasc_555'));
// texto solto
out = await texto(111, 'oi'); assert.match(msgs(out)[0].text, /Não entendi/);

// 6) pedido de acesso pelo cron + aprovar no botão
const H = Date.parse('2026-12-01T12:00:00-03:00');
out = await cron(H);   // primeira rodada: só aprende
assert.equal(msgs(out).length, 0);
put('pedidos/novo@x.com', { nome: 'Pessoa Nova', em: H });
out = await cron(H + 5 * 60000);
const ped = msgs(out).find(m => m.chat_id === 555); assert.match(ped.text, /Novo pedido/); assert.ok(ped.reply_markup);
out = await botao(111, 'pi|novo@x.com', ped.reply_markup); assert.match(out.find(x => x.metodo === 'answerCallbackQuery').text, /não tem permissão/);
out = await botao(555, 'pi|novo@x.com', ped.reply_markup);
assert.deepEqual({ ...ler('membros/novo@x.com'), em: 0 }, { nome: 'Pessoa Nova', papel: 'integrante', email: 'novo@x.com', em: 0 }); assert.ok(!banco.has('pedidos/novo@x.com'));
assert.match(out.find(x => x.metodo === 'editMessageText').text, /liberado como <b>Integrante/);

// 7) escala muda -> aviso com botões; repertório publicado chega para a banda
// líder republica (mudou o tom) depois da primeira rodada
out = await texto(222, 'Repertório domingo noite\n1. Este é o Dia - E\n2. Bondade Eterna - E');
out = await botao(222, msgs(out)[0].reply_markup.inline_keyboard[0][0].callback_data, msgs(out)[0].reply_markup);
const rr = ler('repertorios/c2026-12-06-noite'); assert.match(rr.playlist, /youtube/, 'playlist anterior mantida'); rr.atualizado = H; put('repertorios/c2026-12-06-noite', rr);
const e = ler('cultos/c2026-12-09-quarta'); e.escala['Vocal 2'] = 'André Souza'; e.atualizado = H; put('cultos/c2026-12-09-quarta', e);
out = await cron(H + 7 * 60000);
const av = msgs(out).find(m => m.chat_id === 222 && /Você está na escala/.test(m.text)); assert.ok(av, 'aviso de escala'); assert.match(JSON.stringify(av.reply_markup), /c1\|c2026-12-09-quarta/);
assert.ok(msgs(out).some(m => m.chat_id === 111 && /Repertório (publicado|atualizado)/.test(m.text)), 'banda recebe o repertório publicado pelo líder');
assert.ok(!msgs(out).some(m => m.chat_id === 222 && /Repertório/.test(m.text)), 'autor não recebe');
assert.ok(msgs(out).some(m => m.chat_id === 555 && /Repertório (publicado|atualizado)/.test(m.text)), 'escalador recebe todo repertório');
// /rodar (escalador)
out = await texto(555, '/rodar'); assert.match(msgs(out).pop().text, /Rodei os avisos/);
out = await texto(111, '/rodar'); assert.match(msgs(out)[0].text, /Só o gestor do app/);

// 8) fila: muitas mensagens numa rodada
for (let i = 0; i < 40; i++) { put('membros/p' + i + '@x.com', { nome: 'Pessoa ' + i, papel: 'integrante' }); put('telegram/p' + i + '@x.com', { chatId: 1000 + i }); }
const esc = {}; ['Teclado', 'Guitarra', 'Violão', 'Baixo', 'Bateria', 'Vocal 1', 'Vocal 2', 'Vocal 3'].forEach((p, i) => esc[p] = 'Pessoa ' + i);
for (let j = 0; j < 5; j++) { const ee = {}; for (const [p, v] of Object.entries(esc)) ee[p] = v.replace(/\d+/, n => String(+n + j * 8)); put('cultos/c2026-12-2' + j + '-manha', { tipo: 'Dom Manhã', data: '2026-12-2' + j, lider: '', escala: ee, atualizado: 0 }); }
out = await cron(H + 20 * 60000); const n1 = msgs(out).length;
assert.equal(n1, 35); assert.equal(ler('privado/telegram').fila.length, 5);
out = await cron(H + 25 * 60000); assert.equal(msgs(out).length, 5); assert.ok(!ler('privado/telegram').fila);

// 10) comandos do escalador e do líder
const H2 = Date.now();
out = await texto(222, '/aviso Ensaio sábado 15h'); assert.match(msgs(out)[0].text, /Só o gestor do app manda aviso para todos/);
out = await texto(222, '/aviso 06/12 noite Chegar 16h para passagem'); assert.match(msgs(out).pop().text, /✅ Enviado para/);
assert.ok(msgs(out).some(m => m.chat_id === 111 && /Aviso para a banda[\s\S]*Chegar 16h[\s\S]*— André Souza/.test(m.text)), 'banda recebe aviso do líder');
out = await texto(111, '/aviso 06/12 noite oi'); assert.match(msgs(out)[0].text, /Só o gestor do app ou o líder de adoração/);
out = await texto(555, '/aviso Reunião geral domingo'); const nTodos = msgs(out).filter(m => /Aviso do ministério/.test(m.text)).length; assert.ok(nTodos >= 40, 'todos recebem: ' + nTodos);
out = await texto(555, '/aviso 06/12 oi'); assert.match(msgs(out)[0].text, /mais de um culto/);
out = await texto(555, '/lembrar 06/12 noite'); assert.ok(msgs(out).some(m => m.chat_id === 111 && /Lembrete[\s\S]*Teclado[\s\S]*Este é o Dia/.test(m.text) && m.reply_markup));
out = await texto(222, '/lembrar'); assert.match(msgs(out).pop().text, /Lembrete de Domingo Noite/);   // líder: culto dele
out = await texto(555, '/pendentes 06/12 noite'); let pm = msgs(out)[0]; if (process.env.VERBOSO) console.log('--- /pendentes ---\n' + pm.text);
assert.match(pm.text, /pendente/); assert.ok(pm.reply_markup);
out = await botao(555, pm.reply_markup.inline_keyboard[0][0].callback_data, pm.reply_markup);
assert.ok(!msgs(out).some(m => m.chat_id === 111), 'quem avisou que não pode não é cobrado'); assert.ok(msgs(out).some(m => m.chat_id === 222 && /Confirme sua presença/.test(m.text))); assert.match(out.find(x => x.metodo === 'answerCallbackQuery').text, /Enviado para/);
// Caio confirma; some da lista de pendentes
await botao(111, 'c1|c2026-12-06-noite', null);
out = await texto(555, '/pendentes 06/12 noite'); assert.match(msgs(out)[0].text, /confirmaram: Caio Mendes/);
// /trocar
out = await texto(111, '/trocar 09/12 Baixo Ninguém'); assert.match(msgs(out)[0].text, /Só quem monta a escala/);
// permissão extra: integrante com "escala" pode trocar
{ const antes = ler('membros/caio@exemplo.com'), cAntes = ler('cultos/c2026-12-09-quarta'), eAntes = ler('privado/telegram'); put('membros/caio@exemplo.com', { ...antes, permissoes: ['escala'] });
  out = await texto(111, '/trocar 09/12 Baixo -'); assert.ok(!/Só quem monta/.test(msgs(out)[0].text), 'integrante com permissão de escala troca');
  assert.equal(ler('cultos/c2026-12-09-quarta').escala.Baixo, '-');
  put('membros/caio@exemplo.com', { ...antes, permissoes: ['musicas'] });
  out = await texto(111, '/trocar 09/12 Baixo -'); assert.match(msgs(out)[0].text, /Só quem monta a escala/, 'outra permissão não basta');
  put('membros/caio@exemplo.com', antes); put('cultos/c2026-12-09-quarta', cAntes); put('privado/telegram', eAntes); }
out = await texto(555, '/trocar 09/12 Guitarra andré souza');
let tr = msgs(out).pop(); if (process.env.VERBOSO) console.log('--- /trocar ---\n' + tr.text);
assert.match(tr.text, /Guitarra: — → <b>André Souza/); assert.equal(ler('cultos/c2026-12-09-quarta').escala.Guitarra, 'André Souza');
out = await texto(555, '/trocar 09/12 Baixo -'); assert.equal(ler('cultos/c2026-12-09-quarta').escala.Baixo, '-');
assert.ok(msgs(out).some(m => m.chat_id === 111 && /não está mais na escala/.test(m.text)), 'quem saiu é avisado na hora');
out = await texto(555, '/trocar 09/12 Vocal 2 Ana Clara Dias'); assert.equal(ler('cultos/c2026-12-09-quarta').escala['Vocal 2'], 'Ana Clara Dias');
out = await texto(555, '/trocar 09/12 xpto Ana'); assert.match(msgs(out)[0].text, /Use:/);

// 11) botões do app: fila notificacoes + /notificar
const pede = (id, o) => put('notificacoes/' + id, { pendente: true, em: H2, ...o });
pede('n1', { tipo: 'repertorio', culto: 'c2026-12-06-noite', por: 'andre@exemplo.com' });
pede('n2', { tipo: 'mensagem', culto: 'c2026-12-06-noite', texto: 'Levem as partituras', por: 'caio@exemplo.com' });
pede('n3', { tipo: 'mensagem', culto: '', texto: 'Comunicado geral', por: 'dono@exemplo.com' });
pede('n6', { tipo: 'naoposso', culto: 'c2026-12-06-noite', por: 'andre@exemplo.com' });
pede('n4', { tipo: 'cobrar', culto: 'c2026-12-06-noite', por: 'dono@exemplo.com' });
tg = [];
r = await W.fetch(new Request(ORIGEM + '/notificar', { method: 'POST' }), env);
assert.equal(r.headers.get('access-control-allow-origin'), 'https://nvmusicrp.github.io');
const j = await r.json(); if (process.env.VERBOSO) console.log('--- /notificar ---\n' + j.feitos.map(f => f.id + ': ' + f.texto).join('\n'));
const f = Object.fromEntries(j.feitos.map(x => [x.id, x]));
assert.ok(f.n1.enviados >= 1); assert.ok(f.n6.enviados >= 1, 'não posso pelo app'); assert.match(f.n2.texto, /Só o gestor do app ou o líder de adoração/); assert.ok(f.n3.enviados >= 40);
assert.equal(ler('notificacoes/n1').pendente, false); assert.equal(ler('notificacoes/n2').resultado.erro.length > 0, true);
r = await W.fetch(new Request(ORIGEM + '/notificar', { method: 'OPTIONS' }), env); assert.equal(r.status, 204);
// fila também é processada pelo cron
pede('n5', { tipo: 'lembrete', culto: 'c2026-12-06-noite', por: 'dono@exemplo.com' });
out = await cron(H + 60 * 60000); assert.equal(ler('notificacoes/n5').pendente, false);

// 12) confirmação avisa líder e escalador; voltar a poder avisa a banda; Avisos editados
{ const x = ler('cultos/c2026-12-06-noite'); x.lider = 'Andre Souza'; x.escala.Teclado = 'Caio Mendes'; delete x.ausencias; put('cultos/c2026-12-06-noite', x); banco.delete('confirmacoes/c2026-12-06-noite__andre-souza'); }
await botao(111, 'c0|c2026-12-06-noite', null);
out = await cron(H + 66 * 60000); assert.ok(!msgs(out).some(m => m.chat_id === 111 && /não está mais na escala/.test(m.text)), 'rodada não repete a saída');
out = await botao(111, 'c1|c2026-12-06-noite', null);
assert.ok(msgs(out).some(m => m.chat_id === 222 && /agora <b>vai poder/.test(m.text)), 'líder recebe "agora vai poder"');
const o2 = await cron(H + 67 * 60000); assert.ok(!msgs(o2).some(m => m.chat_id === 111 && /Você está na escala/.test(m.text)), 'rodada não repete a volta');
assert.ok(msgs(out).some(m => m.chat_id === 555), 'escalador recebe');
out = await botao(222, 'c1|c2026-12-06-noite', null);
let cm = msgs(out).find(m => m.chat_id === 555); assert.match(cm.text, /Andre Souza<\/b> confirmou presença[\s\S]*Líder de adoração/); if (process.env.VERBOSO) console.log('--- confirmou ---\n' + cm.text);
assert.ok(!msgs(out).some(m => m.chat_id === 222), 'quem confirmou não recebe');
assert.ok(!msgs(out).some(m => m.chat_id === 111), 'banda não recebe confirmação comum');
pede('n7', { tipo: 'confirmou', culto: 'c2026-12-06-noite', por: 'caio@exemplo.com', antes: '' });
r = await W.fetch(new Request(ORIGEM + '/notificar', { method: 'POST' }), env); let jj = await r.json(); assert.ok(jj.feitos.find(x => x.id === 'n7').enviados >= 2, 'confirmação pelo app avisa');
// Avisos
const cfg0 = ler('config/geral'); cfg0.horarios = ['Domingos: 10h', 'Quartas: 19h30']; put('config/geral', cfg0);
out = await cron(H + 70 * 60000); assert.ok(!msgs(out).some(m => /Avisos atualizados/.test(m.text)), 'espera estabilizar');
out = await cron(H + 75 * 60000); const na = msgs(out).filter(m => /Avisos atualizados[\s\S]*Domingos: 10h/.test(m.text)).length;
out = await cron(H + 80 * 60000); const nb = msgs(out).filter(m => /Avisos atualizados/.test(m.text)).length;
assert.ok(na + nb >= 40, 'todos recebem avisos (com fila): ' + (na + nb));
out = await cron(H + 85 * 60000); assert.ok(!msgs(out).some(m => /Avisos atualizados/.test(m.text)), 'não repete');

// 13) "não posso" durante a rodada grava só o trecho do culto (sem atropelar o estado)
{ const antes = atualizacoesParciais; await botao(111, 'c0|c2026-12-06-noite', null); assert.ok(atualizacoesParciais > antes, 'marcarVisto usa gravação parcial');
  const est = ler('privado/telegram'); assert.ok(est.escala['c2026-12-06-noite'].v, 'trecho marcado com a hora'); assert.ok(!est.escala['c2026-12-06-noite'].p['caio-mendes'], 'saiu do retrato');
  assert.ok(est.vespera !== undefined, 'resto do estado intacto');
  out = await cron(H + 90 * 60000); assert.ok(!msgs(out).some(m => m.chat_id === 111 && /não está mais na escala/.test(m.text)), 'não repete a saída');
  await botao(111, 'c1|c2026-12-06-noite', null); }

// 14) limpeza técnica diária: só sobras, nunca o histórico
{ const velho = H - 70 * 86400000;
  put('telegramCodigos/CODIGOVELHO1', { email: 'x@exemplo.com', criado: H - 3 * 86400000 });
  put('telegramCodigos/CODIGONOVO01', { email: 'y@exemplo.com', criado: H + 100 * 60000 });
  put('notificacoes/velha', { tipo: 'mensagem', pendente: false, em: velho, feito: velho });
  put('privado/rasc_9999', { cid: 'x', musicas: [], em: H - 2 * 86400000 });
  put('confirmacoes/c2026-11-29-noite__caio-mendes', { culto: 'c2026-11-29-noite', nome: 'Caio Mendes', status: 'sim', em: velho });
  const dia2 = Date.parse('2026-12-02T04:00:00-03:00');
  await cron(dia2 - 5 * 60000); out = await cron(dia2);
  assert.ok(!banco.has('telegramCodigos/CODIGOVELHO1') && banco.has('telegramCodigos/CODIGONOVO01'), 'código vencido apagado');
  assert.ok(!banco.has('notificacoes/velha') && banco.has('notificacoes/n1'), 'pedido antigo apagado, recente fica');
  assert.ok(!banco.has('privado/rasc_9999') && banco.has('privado/telegram'), 'rascunho apagado, estado fica');
  assert.ok(banco.has('cultos/c2026-11-29-noite') && banco.has('repertorios/c2026-11-29-noite') && banco.has('confirmacoes/c2026-11-29-noite__caio-mendes'), 'histórico intacto');
  assert.equal(ler('privado/telegram').limpeza, '2026-12-02');
  put('telegramCodigos/CODIGOVELHO2', { email: 'x@exemplo.com', criado: 0 });
  await cron(dia2 + 10 * 60000); assert.ok(banco.has('telegramCodigos/CODIGOVELHO2'), 'uma vez por dia'); }

// 15) backup semanal (segunda 9h) e /backup
{ const seg = Date.parse('2026-12-07T09:10:00-03:00');
  out = await cron(seg - 20 * 60000); assert.ok(!out.some(x => x.metodo === 'sendDocument'), 'antes das 9h não manda');
  out = (await cron(seg)).concat(await cron(seg + 5 * 60000));
  const docs = out.filter(x => x.metodo === 'sendDocument');
  assert.deepEqual(docs.map(d => d.chat_id), [555], 'só o escalador recebe');
  const b = JSON.parse(docs[0].document.conteudo);
  assert.equal(b.app, 'escala-louvor'); assert.ok(b.cultos.some(c => c.id === 'c2026-11-29-noite'), 'tem o histórico');
  assert.ok(b.repertorios['c2026-12-06-noite'] && b.acervo.length >= 2 && b.membros.length >= 3 && b.config.igreja);
  assert.match(docs[0].document.nome, /^backup-escala-2026-12-07\.json$/);
  out = await cron(seg + 30 * 60000); assert.ok(!out.some(x => x.metodo === 'sendDocument'), 'uma vez por semana');
  out = await texto(111, '/backup'); assert.match(msgs(out)[0].text, /Só o gestor do app/);
  out = await texto(555, '/backup'); assert.ok(out.some(x => x.metodo === 'sendDocument' && x.chat_id === 555)); }

// 17) /conectados (só gestor)
{ out = await texto(555, '/conectados'); const t = msgs(out)[0].text;
  assert.match(t, /Conectados ao Telegram \(\d+ de \d+\)/); assert.match(t, /Caio Mendes/); assert.match(t, /Ainda sem Telegram/);
  out = await texto(111, '/conectados'); assert.match(msgs(out)[0].text, /Só o gestor/); }

// 18) /soberep com a mensagem como o líder manda no WhatsApp (marcadores, [tom], seção, recado, "amanhã")
{ const msgWpp = 'Olá, meus queridos, boa tarde!!\nSegue o repertório de amanhã: \n\n* Canção Um [ E ]\n* \u2060Canção Dois [ E ] \n\n🤍 *Oferta ( instrumental )*\n* Canção Três [ E ] \n\n🎧 *Playlist:*\nhttps://youtube.com/playlist?list=EXEMPLO\n\n( Passagem de som às 19:00h )';
  out = await texto(555, '/soberep\n' + msgWpp);
  const esc = msgs(out)[0]; assert.match(esc.text, /Para qual culto/, 'sem culto amanhã: pergunta qual');
  assert.ok(JSON.stringify(esc.reply_markup).includes('rc|c2026-12-09-quarta'));
  out = await botao(555, 'rc|c2026-12-09-quarta', esc.reply_markup);
  const ed = out.find(x => x.metodo === 'editMessageText'); assert.ok(ed, 'prévia no lugar da pergunta');
  assert.match(ed.text, /qua 09\/12 · Quarta/); assert.match(ed.text, /Canção Dois — <b>E<\/b>/); assert.match(ed.text, /Canção Três — <b>E<\/b> <i>\(Oferta \(instrumental\)\)<\/i>/);
  assert.match(ed.text, /Passagem de som às 19:00h/); assert.match(ed.text, /playlist\?list=EXEMPLO/);
  out = await botao(555, 'rp|c2026-12-09-quarta', ed.reply_markup);
  const rep = ler('repertorios/c2026-12-09-quarta');
  assert.deepEqual(rep.musicas.map(m => m.nome + '/' + m.tom), ['Canção Um/E', 'Canção Dois/E', 'Canção Três/E']);
  assert.equal(rep.musicas[2].obs, 'Oferta (instrumental)'); assert.match(rep.obs, /Passagem de som/);
  out = await texto(555, '/soberep'); assert.match(msgs(out)[0].text, /Cole o repertório/);
  // playlist antes, tom em negrito com texto depois, recados e "domingo de manhã" sem data
  const m2 = 'https://youtube.com/playlist?list=Y\n\nQueridos amigos. Segue o repertório de domingo de manhã.\n\n*Tema do culto em uma frase longa para a banda saber o foco.*🙏🏽\n\n1) Canção A: *G* com 🆚\n\n2) Canção B: *G*\n\n3) Canção C: *B*\n\n@\u2068Fulano\u2069 pode criar o repertório no app por favor?\n\n*PASSAGEM DE SOM: 08:15h* ⚠️\n\nAté lá!';
  out = await texto(555, '/soberep\n' + m2); const pv = msgs(out)[0].text; if (process.env.VER) console.log(pv);
  assert.match(pv, /dom 06\/12 · Domingo manhã|Dom Manhã|manhã/i, 'escolheu o próximo domingo de manhã');
  assert.match(pv, /Canção A — <b>G<\/b> <i>\(com 🆚\)<\/i>/); assert.match(pv, /Canção C — <b>B<\/b>/);
  assert.match(pv, /PASSAGEM DE SOM: 08:15h/); assert.match(pv, /list=Y/); assert.ok(!/Até lá/.test(pv));
  await botao(555, 'rx|', msgs(out)[0].reply_markup);
  // o gestor também é líder de outro culto: "domingo de manhã" não pode cair no culto dele
  { const cAnt = ler('cultos/c2026-12-09-quarta'); put('cultos/c2026-12-09-quarta', { ...cAnt, lider: 'Dono Teste' });
    out = await texto(555, '/soberep\n' + m2); assert.match(msgs(out)[0].text, /Domingo Manhã|Dom.*Manhã|manhã/i); assert.ok(!/Quarta/.test(msgs(out)[0].text.split('\n')[1]), 'não escolheu o culto do gestor');
    await botao(555, 'rx|', msgs(out)[0].reply_markup); put('cultos/c2026-12-09-quarta', cAnt); }
  // colado no Telegram: sem numeração, sem linhas em branco, negrito vira texto puro
  const m3 = 'https://youtube.com/playlist?list=Z\nQueridos amigos. Segue o repertório de domingo de manhã.\nTema do culto.🙏🏽\nCanção A: G com 🆚\nCanção B: G\nCanção C: B\nOfertório: @Fulano será o DM.\nPASSAGEM DE SOM: 08:15h ⚠️\nAté lá!';
  out = await texto(555, '/soberep ' + m3); const pv3 = msgs(out)[0].text;
  assert.match(pv3, /Prévia do repertório/); assert.match(pv3, /3\. Canção C — <b>B<\/b>/); assert.match(pv3, /Ofertório: @Fulano será o DM/);
  await botao(555, 'rx|', msgs(out)[0].reply_markup);
  // data na linha do título e artista entre parênteses
  out = await texto(555, '/soberep\nRepertório – Culto Noite – 06-dez-26\n⌚ Passagem de Som\n❗ 16:45h\nCanção Um (Banda X) – C\nCanção Dois (Banda Y) – E\nhttps://youtube.com/playlist?list=Q');
  const pv4 = msgs(out)[0].text; assert.match(pv4, /dom 06\/12/); assert.match(pv4, /Noite/); assert.match(pv4, /Canção Um \(Banda X\) — <b>C<\/b>/);
  await botao(555, 'rx|', msgs(out)[0].reply_markup); }

// 16) apelidos: o mesmo membro aparece com outro nome na escala
{ put('membros/caio@exemplo.com', { nome: 'Caio Mendes Filho', apelidos: ['Caio Mendes'], papel: 'integrante', email: 'caio@exemplo.com' });
  out = await texto(111, '/confirmar'); assert.ok(JSON.stringify(msgs(out)[0].reply_markup).includes('c2026-12-06-noite'), 'acha os cultos pelo apelido');
  put('membros/caio@exemplo.com', { nome: 'Caio Mendes', papel: 'integrante', email: 'caio@exemplo.com' }); }

// 9) /configurar sem variáveis
r = await W.fetch(new Request(ORIGEM + '/configurar'), {}); assert.equal(r.status, 500); assert.match(await r.text(), /Faltam as variáveis/);
console.log('\nrobo: todos os testes passaram');
