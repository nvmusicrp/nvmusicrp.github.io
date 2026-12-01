// =====================================================================
// executar.mjs — uma rodada do robô: lê o banco, responde o Telegram,
// manda os avisos e guarda o que já foi avisado.
// Recebe "db" (Firestore do firebase-admin ou um falso nos testes) e
// "tg" (função que chama a API do Telegram), para poder ser testado.
// =====================================================================
import * as N from './nucleo.mjs';

const ESTADO = 'privado/telegram';   // coleção sem regra no app: só o robô lê e grava
const VALIDADE_CODIGO = 2 * 24 * 3600 * 1000;

const dados = s => s.docs.map(d => ({ id: d.id, ...d.data() }));

export async function executar({ db, tg, agora = Date.now(), app = 'https://nvmusicrp.github.io', log = console.log, semEspera = false }) {
  app = app.replace(/\/+$/, '');
  const estadoDoc = await db.doc(ESTADO).get();
  const estado = estadoDoc.exists ? estadoDoc.data() : {};

  // Nome do robô, para o app montar o botão "Conectar Telegram"
  const eu = await tg('getMe', {});
  if (!eu.ok) throw new Error('Token do Telegram recusado: ' + (eu.description || eu.status));
  const cfg = await db.doc('config/telegram').get();
  if (!cfg.exists || cfg.data().bot !== eu.result.username) {
    await db.doc('config/telegram').set({ bot: eu.result.username, nome: eu.result.first_name || '', em: agora });
  }

  // Mensagens recebidas desde a última rodada
  const up = await tg('getUpdates', { offset: estado.offset || 0, timeout: 0, allowed_updates: ['message'] });
  const updates = up.ok ? up.result : [];

  const { data: hoje } = N.local(agora);
  const cultos = dados(await db.collection('cultos').where('data', '>=', hoje).get());
  const reps = {};
  if (cultos.length) {
    const snaps = await db.getAll(...cultos.map(c => db.doc('repertorios/' + c.id)));
    for (const s of snaps) if (s.exists) reps[s.id] = s.data();
  }
  const pedidos = dados(await db.collection('pedidos').get());

  const det = N.detectar({ agora, cultos, reps, pedidos, estado, espera: semEspera ? 0 : N.ESPERA_MS });
  const futuros = det.futuros;
  const novoEstado = det.estado;
  if (updates.length) novoEstado.offset = updates[updates.length - 1].update_id + 1;

  let enviados = 0, falhas = 0;
  if (updates.length || N.temAlgo(det)) {
    const membros = dados(await db.collection('membros').get());
    let telegram = dados(await db.collection('telegram').get());
    let dest = N.destinatarios(membros, telegram);
    const responder = async (chatId, texto) => { const r = await tg('sendMessage', { chat_id: chatId, text: texto, parse_mode: 'HTML', disable_web_page_preview: true }); if (!r.ok) log('resposta falhou', chatId, r.description); };

    // 1) Comandos recebidos (/start CODIGO, /proximos, /parar)
    for (const u of updates) {
      const msg = u.message;
      if (!msg || !msg.chat || msg.chat.type !== 'private') continue;
      const chatId = msg.chat.id;
      const { cmd, arg } = N.comando(msg.text);
      const meu = dest.lista.find(d => d.chatId === chatId);
      if (cmd === 'start' && N.codigoValido(arg)) {
        const ref = db.doc('telegramCodigos/' + arg);
        const s = await ref.get();
        const c = s.exists ? s.data() : null;
        if (!c || !c.email || (agora - (c.criado || 0)) > VALIDADE_CODIGO) { await responder(chatId, N.TEXTO_CODIGO_RUIM); continue; }
        const email = String(c.email).toLowerCase();
        await db.doc('telegram/' + email).set({ chatId, nomeTelegram: [msg.from && msg.from.first_name, msg.from && msg.from.last_name].filter(Boolean).join(' '), usuario: (msg.from && msg.from.username) || '', conectado: agora });
        await ref.delete();
        telegram = telegram.filter(t => t.id !== email).concat([{ id: email, chatId }]);
        dest = N.destinatarios(membros, telegram);
        const d = dest.lista.find(x => x.email === email);
        await responder(chatId, N.textoBoasVindas(d, futuros, reps, app));
        log('conectado', email);
      } else if (cmd === 'parar' || cmd === 'stop') {
        for (const t of telegram.filter(t => t.chatId === chatId)) await db.doc('telegram/' + t.id).delete();
        telegram = telegram.filter(t => t.chatId !== chatId);
        dest = N.destinatarios(membros, telegram);
        await responder(chatId, N.TEXTO_PAROU);
      } else if (meu && cmd === 'teste') {
        for (const t of N.textosTeste(meu, futuros, reps, app)) await responder(chatId, t);
      } else if (meu && (cmd === 'proximos' || cmd === 'escala' || cmd === 'start')) {
        await responder(chatId, N.textoProximos(meu, futuros, reps, app));
      } else {
        await responder(chatId, meu ? 'Comandos:\n/proximos — seus próximos cultos\n/teste — exemplos dos avisos\n/parar — deixar de receber' : N.TEXTO_AJUDA);
      }
    }

    // 2) Avisos
    const envios = N.montarEnvios(det, dest, app);
    for (const e of envios) {
      let r = await tg('sendMessage', { chat_id: e.chatId, text: e.texto, parse_mode: 'HTML', disable_web_page_preview: true });
      if (!r.ok && r.error_code === 429) {
        await new Promise(ok => setTimeout(ok, 1000 * ((r.parameters && r.parameters.retry_after) || 2)));
        r = await tg('sendMessage', { chat_id: e.chatId, text: e.texto, parse_mode: 'HTML', disable_web_page_preview: true });
      }
      if (r.ok) enviados++;
      else {
        falhas++; log('envio falhou', e.tipo, e.email, r.description);
        if (r.error_code === 403 && e.email) await db.doc('telegram/' + e.email).delete();   // a pessoa bloqueou o robô
      }
      await new Promise(ok => setTimeout(ok, 40));
    }
  }

  if (JSON.stringify(novoEstado) !== JSON.stringify(estado)) await db.doc(ESTADO).set(novoEstado);
  const resumo = { cultosFuturos: cultos.length, mensagensRecebidas: updates.length, enviados, falhas, primeiraRodada: !estado.iniciado };
  log('rodada', JSON.stringify(resumo));
  return resumo;
}
