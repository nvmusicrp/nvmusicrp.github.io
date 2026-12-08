// =====================================================================
// robo.mjs — o robô do Telegram do NV Music
//   tratarUpdate(): responde na hora a comandos e botões (webhook)
//   rodadaAvisos(): de tempos em tempos, avisa mudanças (cron)
// Recebe ctx = { fs, tg, agora, app, log } para poder ser testado.
// =====================================================================
import * as N from '../notificador/nucleo.mjs';
import Imp from '../importadores.js';
import * as A from './acoes.mjs';

export const ESTADO = 'privado/telegram';
const LIMITE_ENVIOS = 35;                 // o plano grátis do Cloudflare permite ~50 chamadas por execução
const VALIDADE_CODIGO = 2 * 24 * 3600 * 1000;
const PAPEL_NOME = { integrante: 'Integrante', consulta: 'Consulta', escalador: 'Gestor do App' };

export const confId = (cid, nome) => cid + '__' + N.norm(nome).replace(/[^a-z0-9]+/g, '-');

/** Telegram Bot API */
export function criarTelegram(token, http = fetch) {
  const url = m => 'https://api.telegram.org/bot' + token + '/' + m;
  const tg = async (metodo, corpo) => {
    try {
      const r = await http(url(metodo), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
      const j = await r.json().catch(() => ({}));
      return { status: r.status, ...j };
    } catch (e) { return { ok: false, description: String((e && e.message) || e) }; }
  };
  /** Manda um arquivo (sendDocument). */
  tg.arquivo = async (chatId, nome, conteudo, legenda) => {
    try {
      const f = new FormData();
      f.append('chat_id', String(chatId)); f.append('caption', legenda || ''); f.append('parse_mode', 'HTML');
      f.append('document', new Blob([conteudo], { type: 'application/json' }), nome);
      const r = await http(url('sendDocument'), { method: 'POST', body: f });
      return await r.json().catch(() => ({ ok: r.ok }));
    } catch (e) { return { ok: false, description: String((e && e.message) || e) }; }
  };
  return tg;
}
const enviar = (ctx, chatId, texto, teclado) => ctx.tg('sendMessage', { chat_id: chatId, text: texto, parse_mode: 'HTML', disable_web_page_preview: true, ...(teclado ? { reply_markup: teclado } : {}) });

async function cultosFuturos(ctx) {
  const { data: hoje } = N.local(ctx.agora);
  const cultos = (await ctx.fs.cultosDesde(hoje)).sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')));
  const reps = await ctx.fs.getMany(cultos.map(c => 'repertorios/' + c.id));
  return { cultos, reps };
}
export async function pessoas(ctx) {
  const [membros, telegram] = await Promise.all([ctx.fs.list('membros'), ctx.fs.list('telegram')]);
  return { membros, telegram, dest: N.destinatarios(membros, telegram) };
}

// =====================================================================
// Avisos periódicos (cron)
// =====================================================================
export async function rodadaAvisos(ctx, { semEspera = false, fila = true } = {}) {
  if (fila) { try { await A.processarFila(ctx, pessoas); } catch (e) { ctx.log('fila falhou', String(e && e.message || e)); } }
  const estado = (await ctx.fs.get(ESTADO)) || {};
  delete estado.id;
  const { cultos, reps } = await cultosFuturos(ctx);
  const pedidos = await ctx.fs.list('pedidos');
  const det = N.detectar({ agora: ctx.agora, cultos, reps, pedidos, estado, espera: semEspera ? 0 : N.ESPERA_MS });
  const novo = det.estado;
  let envios = [...(estado.fila || [])];
  if (N.temAlgo(det)) {
    const { dest } = await pessoas(ctx);
    envios.push(...N.montarEnvios(det, dest, ctx.app));
  }
  // Avisos (horários, prazos...) editados no app ou vindos do PDF: comunicado para todos.
  // Só avisa quando o texto fica igual por duas rodadas seguidas (não avisa no meio da edição).
  const cfg = await ctx.fs.get('config/geral');
  const hCfg = cfg ? JSON.stringify(['horarios', 'prazos', 'apoio', 'recs'].map(k => cfg[k] || [])) : '';
  if (!estado.iniciado || estado.avisos === undefined) { novo.avisos = hCfg; novo.avisosVisto = hCfg; }
  else {
    novo.avisos = estado.avisos; novo.avisosVisto = hCfg;
    if (hCfg && hCfg !== estado.avisos && hCfg === estado.avisosVisto) {
      const { dest } = await pessoas(ctx);
      const texto = '📌 <b>Avisos atualizados</b>\n\n' + N.textoAvisos(cfg) + '\n\n' + N.link(ctx.app, 'avisos', 'Ver no app');
      const vistos = new Set();
      for (const d of dest.lista) if (!vistos.has(d.chatId)) { vistos.add(d.chatId); envios.push({ chatId: d.chatId, email: d.email, texto, tipo: 'avisos' }); }
      novo.avisos = hCfg;
    }
  }
  novo.backup = estado.backup; novo.limpeza = estado.limpeza;
  const agora = envios.slice(0, LIMITE_ENVIOS), resto = envios.slice(LIMITE_ENVIOS);
  let enviados = 0, falhas = 0;
  for (const e of agora) {
    const r = await enviar(ctx, e.chatId, e.texto, e.teclado);
    if (r.ok) enviados++;
    else {
      falhas++; ctx.log('envio falhou', e.tipo, e.email, r.description);
      if (r.error_code === 403 && e.email) await ctx.fs.del('telegram/' + e.email);
    }
  }
  if (resto.length) novo.fila = resto;
  // Rodada tranquila (nada para enviar): backup de segunda-feira e limpeza diária.
  // Marca o dia antes de fazer, para que uma falha não fique se repetindo a cada 5 minutos.
  let tarefa = null;
  if (!envios.length && estado.iniciado) {
    const { data: hoje, hora } = N.local(ctx.agora);
    const [y, m, d] = hoje.split('-').map(Number), diaSemana = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (diaSemana === 1 && hora >= 9 && estado.backup !== hoje) { tarefa = 'backup'; novo.backup = hoje; }
    else if (hora >= 3 && estado.limpeza !== hoje) { tarefa = 'limpeza'; novo.limpeza = hoje; }
  }
  if (JSON.stringify(novo) !== JSON.stringify(estado)) {
    // Se um botão (não posso / mudei de ideia) atualizou algum culto durante a rodada, preserva o que ele gravou
    const atual = await ctx.fs.get(ESTADO);
    for (const [cid, v] of Object.entries((atual && atual.escala) || {})) {
      const antes = (estado.escala || {})[cid];
      if (v && v.v && (!antes || (antes.v || 0) < v.v)) novo.escala[cid] = v;
    }
    await ctx.fs.set(ESTADO, novo);
  }
  if (tarefa === 'backup') {
    try { const { dest } = await pessoas(ctx); ctx.log('backup', await A.enviarBackup(ctx, dest)); }
    catch (e) { ctx.log('backup falhou', String(e && e.message || e)); }
  } else if (tarefa === 'limpeza') {
    try { ctx.log('limpeza', await A.limpar(ctx)); }
    catch (e) { ctx.log('limpeza falhou', String(e && e.message || e)); }
  }
  const resumo = { cultosFuturos: cultos.length, enviados, falhas, naFila: resto.length, primeiraRodada: !estado.iniciado };
  ctx.log('rodada', JSON.stringify(resumo));
  return resumo;
}

// =====================================================================
// Mensagens e botões recebidos (webhook)
// =====================================================================
export async function tratarUpdate(u, ctx) {
  if (u.callback_query) return tratarBotao(u.callback_query, ctx);
  const msg = u.message;
  if (!msg || !msg.chat || msg.chat.type !== 'private' || typeof msg.text !== 'string') return;
  const chatId = msg.chat.id;
  const { cmd, arg } = N.comando(msg.text);
  const resto = msg.text.replace(/^\/\w+(@\w+)?\s*/, '').trim();
  let { membros, telegram, dest } = await pessoas(ctx);
  const meu = dest.lista.find(d => d.chatId === chatId);
  const responder = (t, k) => enviar(ctx, chatId, t, k);

  // ligação da conta
  if (cmd === 'start' && N.codigoValido(arg)) {
    const c = await ctx.fs.get('telegramCodigos/' + arg);
    if (!c || !c.email || (ctx.agora - (c.criado || 0)) > VALIDADE_CODIGO) return responder(N.TEXTO_CODIGO_RUIM);
    const email = String(c.email).toLowerCase();
    await ctx.fs.set('telegram/' + email, { chatId, nomeTelegram: [msg.from && msg.from.first_name, msg.from && msg.from.last_name].filter(Boolean).join(' '), usuario: (msg.from && msg.from.username) || '', conectado: ctx.agora });
    await ctx.fs.del('telegramCodigos/' + arg);
    telegram = telegram.filter(t => t.id !== email).concat([{ id: email, chatId }]);
    const d = N.destinatarios(membros, telegram).lista.find(x => x.email === email);
    const { cultos, reps } = await cultosFuturos(ctx);
    ctx.log('conectado', email);
    await responder(N.textoBoasVindas(d, cultos, reps, ctx.app));
    // avisa os gestores (e quem cuida dos acessos) que a pessoa passou a receber os avisos
    const nome = (d && d.nome) || (membros.find(m => m.id === email) || {}).nome || email;
    for (const g of N.destinatarios(membros, telegram).lista.filter(x => N.temPerm(x, 'acessos') && x.chatId !== chatId))
      await enviar(ctx, g.chatId, '📲 <b>' + N.h(nome) + '</b> conectou o Telegram e já recebe os avisos.');
    return;
  }
  if (cmd === 'parar' || cmd === 'stop') {
    for (const t of telegram.filter(t => t.chatId === chatId)) await ctx.fs.del('telegram/' + t.id);
    if (meu) for (const g of dest.lista.filter(x => N.temPerm(x, 'acessos') && x.chatId !== chatId))
      await enviar(ctx, g.chatId, '🔕 <b>' + N.h(meu.nome || meu.email) + '</b> desligou o Telegram e não recebe mais os avisos.');
    return responder(N.TEXTO_PAROU);
  }
  if (!meu) return responder(N.TEXTO_AJUDA);

  switch (cmd) {
    case 'start': case 'ajuda': case 'help': case 'comandos':
      return responder(N.textoAjuda(meu.papel));
    case 'proximos': case 'meus': {
      const { cultos, reps } = await cultosFuturos(ctx);
      return responder(N.textoProximos(meu, cultos, reps, ctx.app));
    }
    case 'escala': {
      const { cultos, reps } = await cultosFuturos(ctx);
      return responder(N.textoEscalaProximos(cultos, reps, ctx.app, 3));
    }
    case 'repertorio': case 'repertório': {
      const { cultos, reps } = await cultosFuturos(ctx);
      const c = cultos.find(x => N.chaveNoCulto(x, N.nomesDe(meu))) || cultos[0];
      return responder(N.textoRepertorioDe(c, c && reps[c.id], ctx.app));
    }
    case 'confirmar': {
      const { cultos } = await cultosFuturos(ctx);
      const meus = cultos.filter(x => N.chaveNoCulto(x, N.nomesDe(meu))).slice(0, 6);
      if (!meus.length) return responder('Você não está em nenhum culto marcado. Se acha que está, confira se o seu nome no app é igual ao da escala.');
      return responder('<b>Confirmar presença</b>\n\n' + meus.map(c => '• ' + c.data.split('-').reverse().slice(0, 2).join('/') + ' — ' + N.h(N.tituloDe(c)) + ': ' + N.h(N.pessoasCulto(c).get(N.chaveNoCulto(c, N.nomesDe(meu))).funcoes.join(', '))).join('\n'), N.tecladoConfirmar(meus));
    }
    case 'musica': case 'música': case 'tom': {
      const acervo = await ctx.fs.list('acervo');
      return responder(N.textoMusicas(N.buscarMusicas(acervo, resto), resto));
    }
    case 'avisos': {
      return responder(N.textoAvisos(await ctx.fs.get('config/geral')));
    }
    case 'teste': {
      const { cultos, reps } = await cultosFuturos(ctx);
      for (const t of N.textosTeste(meu, cultos, reps, ctx.app)) await responder(t);
      return;
    }
    case 'aviso': case 'avisar': {
      const { cultos } = await cultosFuturos(ctx);
      const ref = A.acharCultoRef(resto, cultos, { padrao: false });
      if (ref.ref && ref.ambiguo) return responder('Tem mais de um culto nesse dia. Diga qual: <code>/aviso 06/12 noite texto</code>');
      if (ref.ref && !ref.culto) return responder('Não achei esse culto.');
      if (!ref.resto) return responder('Escreva o aviso depois do comando.\n<code>/aviso texto</code> — para todos\n<code>/aviso 06/12 noite texto</code> — só para a banda desse culto');
      if (ref.culto ? !A.podeNoCulto(meu, ref.culto) : !N.temPerm(meu, 'avisos')) return responder(ref.culto ? 'Só o gestor do app ou o líder de adoração desse culto podem avisar a banda.' : 'Só o gestor do app manda aviso para todos. Para a banda do seu culto: <code>/aviso 06/12 noite texto</code>');
      const r = await A.mensagem(ctx, ref.culto, ref.resto, dest, meu.nome);
      return responder('✅ ' + A.resumo(r));
    }
    case 'lembrar': case 'pendentes': {
      const { cultos, reps } = await cultosFuturos(ctx);
      const ref = A.acharCultoRef(resto, cultos, { padrao: false });
      if (ref.ref && ref.ambiguo) return responder('Tem mais de um culto nesse dia. Diga qual, ex.: <code>/' + cmd + ' 06/12 noite</code>');
      const c = ref.ref ? ref.culto : (N.temPerm(meu, 'escala') ? cultos[0] : cultos.find(x => A.podeNoCulto(meu, x)));
      if (!c) return responder(ref.ref ? 'Não achei esse culto.' : 'Não achei um culto seu. Use <code>/' + cmd + ' 06/12 noite</code>');
      if (!A.podeNoCulto(meu, c)) return responder('Só o gestor do app ou o líder de adoração desse culto podem usar /' + cmd + '.');
      if (cmd === 'lembrar') return responder('✅ Lembrete de ' + N.h(N.tituloDe(c)) + ' · ' + N.dataCurta(c.data) + ': ' + A.resumo(await A.lembrar(ctx, c, reps[c.id], dest, meu.nome)));
      const { confirmaram, naoPodem, pendentes } = await A.pendentesDoCulto(ctx, c);
      const ligado = p => (dest.porNome.get(p.k) || []).length ? '' : ' <i>(sem Telegram)</i>';
      const t = '<b>Confirmações</b> · ' + N.cabecalho(c) + '\n\n✅ ' + confirmaram.length + ' confirmaram' + (confirmaram.length ? ': ' + confirmaram.map(p => N.h(p.nome)).join(', ') : '')
        + (naoPodem.length ? '\n❌ ' + naoPodem.length + ' não pode' + (naoPodem.length === 1 ? '' : 'm') + ': ' + naoPodem.map(p => N.h(p.nome) + ' (' + N.h(p.funcoes) + ')').join(', ') : '')
        + '\n⏳ ' + pendentes.length + ' pendente' + (pendentes.length === 1 ? '' : 's') + (pendentes.length ? ':\n' + pendentes.map(p => '• ' + N.h(p.nome) + ' — ' + N.h(p.funcoes) + ligado(p)).join('\n') : '');
      return responder(t, pendentes.length ? { inline_keyboard: [[{ text: '🔔 Cobrar os pendentes', callback_data: ('cb|' + c.id).slice(0, 64) }]] } : null);
    }
    case 'trocar': {
      if (!N.temPerm(meu, 'escala')) return responder('Só quem monta a escala pode alterá-la.');
      const { cultos } = await cultosFuturos(ctx);
      const ref = A.acharCultoRef(resto, cultos, { padrao: false });
      const uso = 'Use: <code>/trocar 06/12 noite Teclado Nome da Pessoa</code>\nFunções: Líder de adoração, Teclado, Guitarra, Violão, Baixo, Bateria, Vocal 1, Vocal 2, Vocal 3. Use <code>-</code> para ninguém.';
      if (!ref.ref) return responder(uso);
      if (ref.ambiguo) return responder('Tem mais de um culto nesse dia. Diga qual: manhã ou noite.\n' + uso);
      if (!ref.culto) return responder('Não achei esse culto.');
      const m = /^(l[ií]der(?:\s+de\s+adora[cç][aã]o)?|teclado|guitarra|viol[aã]o|baixo|bateria|vocal\s*([123]))\s+(.+)$/i.exec(ref.resto);
      if (!m) return responder(uso);
      const pos = /^l/i.test(m[1]) ? 'Líder de adoração' : m[2] ? 'Vocal ' + m[2] : N.POS.find(p => N.norm(p) === N.norm(m[1]));
      let nome = m[3].trim();
      if (/^(-|ningu[eé]m|nenhum)$/i.test(nome)) nome = '-';
      else { const mm = membros.find(x => N.norm(x.nome) === N.norm(nome)); nome = mm ? mm.nome : nome.split(/\s+/).map(w => /^(da|de|do|das|dos|e)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(' '); }
      const c = await ctx.fs.get('cultos/' + ref.culto.id); const { id, ...doc } = c;
      const antes = pos === 'Líder de adoração' ? doc.lider : (doc.escala || {})[pos];
      if (pos === 'Líder de adoração') doc.lider = nome; else doc.escala = { ...(doc.escala || {}), [pos]: nome };
      doc.atualizado = ctx.agora;
      await ctx.fs.set('cultos/' + id, doc);
      const r = await rodadaAvisos(ctx, { semEspera: true, fila: false });
      return responder('✅ <b>' + N.h(N.tituloDe(c)) + '</b> · ' + N.dataCurta(c.data) + '\n' + N.h(pos) + ': ' + N.h(antes || '—') + ' → <b>' + N.h(nome === '-' ? 'ninguém' : nome) + '</b>\nAvisos enviados: ' + r.enviados + '.');
    }
    case 'conectados': {
      if (!N.temPerm(meu, 'acessos')) return responder('Só o gestor do app vê essa lista.');
      const lig = new Set(telegram.map(t => t.id));
      const nome = m => m.nome || m.id;
      const com = membros.filter(m => lig.has(m.id)).map(nome).sort((a, b) => a.localeCompare(b, 'pt-BR'));
      const sem = membros.filter(m => !lig.has(m.id)).map(nome).sort((a, b) => a.localeCompare(b, 'pt-BR'));
      return responder('📲 <b>Conectados ao Telegram (' + com.length + ' de ' + membros.length + ')</b>\n'
        + (com.length ? com.map(n => '• ' + N.h(n)).join('\n') : '— ninguém ainda')
        + (sem.length ? '\n\n🔕 <b>Ainda sem Telegram (' + sem.length + ')</b>\n' + sem.map(n => '• ' + N.h(n)).join('\n')
          + '\n\nPara conectar: no app, Minha conta → "Conectar Telegram".' : ''));
    }
    case 'backup': {
      if (meu.papel !== 'escalador') return responder('Só o gestor do app recebe o backup.');
      await responder('Preparando o backup…');
      const n = await A.enviarBackup(ctx, dest, meu);
      return n ? undefined : responder('Não consegui mandar o arquivo agora. Tente de novo em alguns minutos.');
    }
    case 'rodar': {
      if (meu.papel !== 'escalador') return responder('Só o gestor do app pode usar /rodar.');
      const r = await rodadaAvisos(ctx, { semEspera: true });
      return responder('Rodei os avisos agora: ' + r.enviados + ' enviado(s)' + (r.falhas ? ', ' + r.falhas + ' falha(s)' : '') + (r.naFila ? ', ' + r.naFila + ' na fila' : '') + '.');
    }
    case 'soberep': case 'subirrep': case 'repertorionovo':
      return rascunhoRepertorio(resto, meu, chatId, ctx, true);
    case '':
      return rascunhoRepertorio(msg.text, meu, chatId, ctx);
    default:
      return responder('Não conheço esse comando. ' + N.textoAjuda(meu.papel));
  }
}

// ---------- Líder publica o repertório mandando a lista ----------
async function rascunhoRepertorio(texto, meu, chatId, ctx, pedido) {
  const linhasMus = texto.split(/\r?\n/).filter(l => Imp.lerMusicasDeLinha(l.trim())).length;
  if (linhasMus < (pedido ? 1 : 2)) return enviar(ctx, chatId, pedido
    ? 'Cole o repertório depois do comando, uma música por linha. Exemplo:\n<code>/soberep\nRepertório 09/12 quarta\n* Nome da música [ E ]\n* Outra música - D</code>'
    : 'Não entendi. ' + N.textoAjuda(meu.papel));
  if (meu.papel === 'consulta') return enviar(ctx, chatId, 'Seu perfil é de consulta: só o líder de adoração do culto ou o gestor do app publicam repertório.');
  const txt = /repert[oó]rio/i.test(texto) ? texto : 'Repertório\n' + texto;
  const r = (Imp.lerWhatsApp(txt) || [])[0];
  if (!r || !r.musicas.length) return enviar(ctx, chatId, 'Não consegui ler as músicas. Use uma por linha: <code>* Nome da música [ E ]</code>');
  const { cultos } = await cultosFuturos(ctx);
  const { data: hoje } = N.local(ctx.agora);
  const tit = String(r.titulo || '').replace(/(^|[^\p{L}])(amanh[ãa]|hoje)(?![\p{L}])/giu, '$1');
  let data = '';
  // "repertório de amanhã" / "de hoje"
  if (r.relativo === 0 || r.relativo === 1) { const d = new Date(hoje + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + r.relativo); data = d.toISOString().slice(0, 10); }
  // data escrita no título ("Repertório 06/12 domingo noite") ou numa linha logo abaixo
  const dt = /(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/.exec(tit);
  if (!data && dt) {
    let ano = dt[3] ? (+dt[3] < 100 ? 2000 + +dt[3] : +dt[3]) : +hoje.slice(0, 4);
    if (!dt[3] && +dt[2] < +hoje.slice(5, 7) - 6) ano++;
    data = ano + '-' + String(dt[2]).padStart(2, '0') + '-' + String(dt[1]).padStart(2, '0');
  }
  if (!data && r.dataExplicita && r.data) data = r.data;
  const podeEm = x => N.temPerm(meu, 'escala') || N.ehMeuNome(meu, x.lider);
  // Escolha do culto. O tipo escrito ("manhã", "noite", "quarta", "domingo") é obrigatório quando aparece:
  // nunca cai num culto de outro tipo só porque a pessoa é líder dele.
  const temTipo = /manh|noite|quarta/i.test(tit), domingo = !temTipo && /domingo/i.test(tit);
  const casaTipo = x => temTipo ? N.tipoDe(x) === r.tipo : domingo ? /^Dom/.test(N.tipoDe(x)) : true;
  const gestor = N.temPerm(meu, 'escala');
  let candidatos;
  if (data) candidatos = cultos.filter(x => x.data === data && casaTipo(x));
  else if (temTipo || domingo) {
    const doTipo = cultos.filter(casaTipo), meus = doTipo.filter(x => N.ehMeuNome(meu, x.lider));
    const prox = doTipo.length ? doTipo.filter(x => x.data === doTipo[0].data) : [];   // o próximo dia que tem esse tipo
    candidatos = !gestor && meus.length ? [meus[0]] : prox;
  } else candidatos = gestor ? [] : cultos.filter(x => N.ehMeuNome(meu, x.lider));
  if (candidatos.length === 1 && !podeEm(candidatos[0])) { const x = candidatos[0];
    return enviar(ctx, chatId, 'O líder de adoração de ' + N.h(N.tituloDe(x)) + ' · ' + N.dataCurta(x.data) + ' é ' + N.h(x.lider || 'a definir') + '. Só o líder de adoração do culto ou o gestor do app publicam o repertório.'); }
  const c = candidatos.length === 1 && podeEm(candidatos[0]) ? candidatos[0] : null;
  await ctx.fs.set('privado/rasc_' + chatId, { cid: c ? c.id : '', musicas: r.musicas.map(m => ({ nome: m.nome, tom: m.tom || '', link: '', ...(m.obs ? { obs: m.obs } : {}) })),
    playlist: r.playlist || '', obs: r.obs || '', em: ctx.agora, email: meu.email });
  if (c) return mostrarPrevia(ctx, chatId, c);
  return escolherCulto(ctx, chatId, meu, cultos, data ? 'Não achei um culto seu em ' + N.dataCurta(data) + '. ' : '');
}
// Lista os próximos cultos em que a pessoa pode publicar, para ela tocar no certo
async function escolherCulto(ctx, chatId, meu, cultos, prefixo, editar) {
  const lista = cultos.filter(x => N.temPerm(meu, 'escala') || N.ehMeuNome(meu, x.lider)).slice(0, 8);
  if (!lista.length) return enviar(ctx, chatId, (prefixo || '') + 'Você não é o líder de adoração de nenhum culto próximo. Só o líder do culto ou o gestor do app publicam o repertório.');
  const teclado = { inline_keyboard: lista.map(x => [{ text: N.dataCurta(x.data) + ' · ' + N.tituloDe(x) + (x.lider ? ' · ' + x.lider.split(' ')[0] : ''), callback_data: 'rc|' + x.id.slice(0, 60) }]).concat([[{ text: 'Cancelar', callback_data: 'rx|' }]]) };
  const t = (prefixo || '') + '📅 <b>Para qual culto é este repertório?</b>';
  return editar ? editar(t, teclado) : enviar(ctx, chatId, t, teclado);
}
async function mostrarPrevia(ctx, chatId, c, editar) {
  const rasc = await ctx.fs.get('privado/rasc_' + chatId); if (!rasc) return;
  const atual = await ctx.fs.get('repertorios/' + c.id);
  const prev = '📝 <b>Prévia do repertório</b>\n📅 <b>' + N.h(N.dataCurta(c.data)) + ' · ' + N.h(N.tituloDe(c)) + '</b>' + (c.hora ? ' · ' + N.h(c.hora) : '') + (c.lider ? '\nLíder de adoração: ' + N.h(c.lider) : '') + '\n\n'
    + rasc.musicas.map((m, i) => (i + 1) + '. ' + N.h(m.nome) + (m.tom ? ' — <b>' + N.h(m.tom) + '</b>' : ' — <i>sem tom</i>') + (m.obs ? ' <i>(' + N.h(m.obs) + ')</i>' : '')).join('\n')
    + (rasc.playlist ? '\n\n▶️ Playlist: ' + N.h(rasc.playlist) : '')
    + (rasc.obs ? '\n\n📌 ' + N.h(rasc.obs).replace(/\n/g, '\n📌 ') : '')
    + (atual && (atual.musicas || []).length ? '\n\n⚠️ Este culto já tem um repertório (' + atual.musicas.length + ' músicas). Publicar vai substituir.' : '')
    + '\n\nConfira a data e o culto. A banda é avisada alguns minutos depois de publicar.';
  const teclado = { inline_keyboard: [[{ text: '📤 Publicar', callback_data: 'rp|' + c.id.slice(0, 60) }], [{ text: '📅 Outro culto', callback_data: 'ro|' }, { text: 'Cancelar', callback_data: 'rx|' }]] };
  return editar ? editar(prev, teclado) : enviar(ctx, chatId, prev, teclado);
}

// ---------- Botões ----------
async function tratarBotao(q, ctx) {
  const chatId = q.message && q.message.chat && q.message.chat.id;
  const [acao, valor] = String(q.data || '').split('|');
  const aviso = (texto, alerta) => ctx.tg('answerCallbackQuery', { callback_query_id: q.id, text: texto, show_alert: !!alerta });
  const trocarBotoes = teclado => ctx.tg('editMessageReplyMarkup', { chat_id: chatId, message_id: q.message.message_id, reply_markup: teclado || { inline_keyboard: [] } });
  const { dest } = await pessoas(ctx);
  const meu = dest.lista.find(d => d.chatId === chatId);
  if (!meu) return aviso('Este Telegram não está ligado ao app. Use Conectar Telegram em Minha conta.', true);

  // Confirmar presença / Não posso
  if (acao === 'c1' || acao === 'c0') {
    const c = await ctx.fs.get('cultos/' + valor);
    if (!c) return aviso('Esse culto não existe mais.', true);
    const linha = q.message.reply_markup && q.message.reply_markup.inline_keyboard || [];
    const novaLinha = acao === 'c1'
      ? [{ text: '✅ Confirmado · ' + N.dataCurta(c.data) + ' — não posso mais', callback_data: 'c0|' + c.id }]
      : [{ text: '❌ Avisado · ' + N.dataCurta(c.data) + ' — consigo ir', callback_data: 'c1|' + c.id }];
    const teclado = { inline_keyboard: linha.map(l => l.some(b => String(b.callback_data || '').endsWith('|' + c.id)) ? novaLinha : l) };
    const quem = { email: meu.email, chatId };
    if (acao === 'c1') {
      const r = await A.confirmarComo(ctx, c, N.nomesDe(meu), dest, quem);
      if (r.erro) return aviso(r.erro, true);
      await trocarBotoes(teclado);
      return aviso('Presença confirmada ✅');
    }
    const r = await A.naoPossoComo(ctx, c, N.nomesDe(meu), dest, quem);
    if (r.erro) return aviso(r.erro, true);
    await trocarBotoes(teclado);
    if (r.jaAvisou) return aviso('Você já tinha avisado que não pode.');
    return aviso('Ok! Seu nome saiu da escala e avisamos ' + r.enviados + ' pessoa(s).');
  }

  // Cobrar pendentes (botão do /pendentes)
  if (acao === 'cb') {
    const c = await ctx.fs.get('cultos/' + valor);
    if (!c) return aviso('Esse culto não existe mais.', true);
    if (!A.podeNoCulto(meu, c)) return aviso('Só o gestor do app ou o líder de adoração desse culto podem cobrar.', true);
    const r = await A.cobrar(ctx, c, dest, meu.nome);
    await trocarBotoes({ inline_keyboard: [[{ text: '🔔 Cobrança enviada (' + r.enviados + ')', callback_data: 'cb|' + c.id }]] });
    return aviso(A.resumo(r), true);
  }

  // Pedido de acesso
  if (acao === 'pi' || acao === 'pc' || acao === 'pr') {
    if (!N.temPerm(meu, 'acessos')) return aviso('Você não tem permissão para liberar acessos.', true);
    const p = await ctx.fs.get('pedidos/' + valor);
    if (!p) { await trocarBotoes(null); return aviso('Esse pedido já foi resolvido.'); }
    if (acao === 'pr') {
      await ctx.fs.del('pedidos/' + valor);
      await ctx.tg('editMessageText', { chat_id: chatId, message_id: q.message.message_id, parse_mode: 'HTML', text: '🚫 Pedido de ' + N.h(p.nome || valor) + ' recusado.' });
      return aviso('Recusado.');
    }
    const papel = acao === 'pi' ? 'integrante' : 'consulta';
    await ctx.fs.set('membros/' + valor, { nome: p.nome || '', papel, email: valor, em: ctx.agora });
    await ctx.fs.del('pedidos/' + valor);
    await ctx.tg('editMessageText', { chat_id: chatId, message_id: q.message.message_id, parse_mode: 'HTML', disable_web_page_preview: true,
      text: '✅ <b>' + N.h(p.nome || valor) + '</b> liberado como <b>' + PAPEL_NOME[papel] + '</b>.\n' + N.h(valor)
        + (papel === 'integrante' ? '\n\nConfira em Minha conta → Membros e acessos se o nome está igual ao da escala.' : '') });
    return aviso('Liberado como ' + PAPEL_NOME[papel] + '.');
  }

  // Publicar repertório
  const editarMsg = (texto, teclado) => ctx.tg('editMessageText', { chat_id: chatId, message_id: q.message.message_id, text: texto, parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: teclado });
  if (acao === 'rc' || acao === 'ro') {
    const rasc = await ctx.fs.get('privado/rasc_' + chatId);
    if (!rasc || (ctx.agora - (rasc.em || 0)) > 24 * 3600 * 1000) { await trocarBotoes(null); return aviso('Essa prévia expirou. Mande a lista de novo.', true); }
    const { cultos } = await cultosFuturos(ctx);
    if (acao === 'ro') { await escolherCulto(ctx, chatId, meu, cultos, '', editarMsg); return aviso(''); }
    const c = cultos.find(x => x.id.startsWith(valor));
    if (!c) return aviso('Esse culto não está mais na lista.', true);
    if (!N.temPerm(meu, 'escala') && !N.ehMeuNome(meu, c.lider)) return aviso('Só o líder de adoração desse culto ou o gestor do app publicam.', true);
    await ctx.fs.set('privado/rasc_' + chatId, { ...rasc, cid: c.id });
    await mostrarPrevia(ctx, chatId, c, editarMsg); return aviso('');
  }
  if (acao === 'rx') { await ctx.fs.del('privado/rasc_' + chatId); await trocarBotoes(null); return aviso('Cancelado.'); }
  if (acao === 'rp') {
    const r = await ctx.fs.get('privado/rasc_' + chatId);
    if (!r || !String(r.cid).startsWith(valor) || (ctx.agora - (r.em || 0)) > 24 * 3600 * 1000) { await trocarBotoes(null); return aviso('Essa prévia expirou. Mande a lista de novo.', true); }
    const c = await ctx.fs.get('cultos/' + r.cid);
    if (!c) return aviso('Esse culto não existe mais.', true);
    if (!N.temPerm(meu, 'escala') && !N.ehMeuNome(meu, c.lider)) return aviso('Só o líder de adoração do culto ou o gestor do app publicam.', true);
    const atual = await ctx.fs.get('repertorios/' + c.id);
    await ctx.fs.set('repertorios/' + c.id, { musicas: r.musicas, playlist: r.playlist || (atual && atual.playlist) || '', obs: r.obs || (atual && atual.obs) || '',
      data: c.data || '', titulo: N.tituloDe(c), lider: c.lider || '', atualizado: ctx.agora, por: meu.email });
    await ctx.fs.del('privado/rasc_' + chatId);
    await trocarBotoes({ inline_keyboard: [[{ text: '✅ Publicado — ver no app', url: ctx.app + '/#ver-' + c.id }]] });
    return aviso('Repertório publicado ✅');
  }
  return aviso('Botão antigo. Tente de novo pelo comando.');
}
