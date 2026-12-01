// =====================================================================
// acoes.mjs — avisos disparados por uma pessoa (escalador ou líder),
// pelo Telegram (/aviso, /lembrar, /pendentes...) ou pelos botões do app
// (coleção "notificacoes"). Tudo passa pelas mesmas funções.
// =====================================================================
import * as N from '../notificador/nucleo.mjs';

export const POSICOES = ['Líder de adoração', ...N.POS];
const enviar = (ctx, chatId, texto, teclado) => ctx.tg('sendMessage', { chat_id: chatId, text: texto, parse_mode: 'HTML', disable_web_page_preview: true, ...(teclado ? { reply_markup: teclado } : {}) });

/** Quem pode disparar avisos de um culto: escalador, ou o líder daquele culto. */
export const podeNoCulto = (pessoa, c) => !!pessoa && (pessoa.papel === 'escalador' || (pessoa.papel === 'integrante' && !!c && !N.vago(c.lider) && N.norm(c.lider) === N.norm(pessoa.nome)));

/**
 * Lê uma referência de culto no começo do texto: "06/12", "06/12 noite", "quarta 09/12", "proximo".
 * Sem referência, devolve o próximo culto (se padrao=true). Retorna { culto, resto }.
 */
export function acharCultoRef(texto, cultos, { padrao = true } = {}) {
  let t = String(texto || '').trim();
  const TIPO = /^(manh[aã]|noite|quarta|especial|dom(?:ingo)?(?:\s+(?:manh[aã]|noite))?)\b\s*/i;
  let tipo = '', data = '';
  const pegaTipo = () => { const m = TIPO.exec(t); if (m) { tipo = N.norm(m[1]); t = t.slice(m[0].length); } };
  pegaTipo();
  const md = /^(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b\s*/.exec(t);
  if (md) { data = String(md[2]).padStart(2, '0') + '-' + String(md[1]).padStart(2, '0'); t = t.slice(md[0].length); pegaTipo(); }
  else if (/^pr[oó]ximo\b\s*/i.test(t)) t = t.replace(/^pr[oó]ximo\b\s*/i, '');
  const casaTipo = c => !tipo || (/manh/.test(tipo) ? N.tipoDe(c) === 'Dom Manhã' : /noite/.test(tipo) ? N.tipoDe(c) === 'Dom Noite' : /quarta/.test(tipo) ? N.tipoDe(c) === 'Quarta' : /especial/.test(tipo) ? N.tipoDe(c) === 'Especial' : /dom/.test(tipo) ? /^Dom/.test(N.tipoDe(c)) : true);
  let lista = cultos;
  if (data) lista = lista.filter(c => c.data && c.data.slice(5) === data);
  if (data || tipo) lista = lista.filter(casaTipo);
  const achou = data || tipo;
  if (!achou && !padrao) return { culto: null, resto: t, ref: false };
  return { culto: lista[0] || null, resto: t.trim(), ref: !!achou, ambiguo: !!data && lista.length > 1 };
}

/** Pessoas do culto ligadas ao Telegram, e quem não está ligado. */
export function bandaDoCulto(c, dest) {
  const ligados = [], semTelegram = [];
  for (const [k, p] of N.pessoasCulto(c)) {
    const ds = dest.porNome.get(k) || [];
    if (ds.length) for (const d of ds) ligados.push({ d, nome: p.nome, funcoes: p.funcoes.join(', ') });
    else semTelegram.push(p.nome);
  }
  return { ligados, semTelegram };
}

async function mandarUnico(ctx, lista, montar, nomes) {
  const vistos = new Set(); let enviados = 0;
  for (const x of lista) {
    const chat = x.d.chatId; if (vistos.has(chat)) continue; vistos.add(chat);
    const [texto, teclado] = montar(x);
    const r = await enviar(ctx, chat, texto, teclado);
    if (r.ok) { enviados++; if (nomes && x.d.nome && !nomes.includes(x.d.nome)) nomes.push(x.d.nome); }
    else if (r.error_code === 403 && x.d.email) await ctx.fs.del('telegram/' + x.d.email);
  }
  return enviados;
}

// ---------- textos ----------
const assinatura = autor => autor ? '\n\n— ' + N.h(autor) : '';
export function textoLembrete(c, rep, funcoes, app, autor) {
  return N.corta('⏰ <b>Lembrete</b>\n' + N.cabecalho(c) + (N.horario(c) ? '\n' + N.horario(c) : '') + '\nSua função: <b>' + N.h(funcoes) + '</b>'
    + '\n\n' + (rep && (rep.musicas || []).length ? '<b>Repertório</b>\n' + N.blocoRep(rep) : 'O repertório ainda não foi publicado.')
    + assinatura(autor) + '\n\n' + N.link(app, 'ver-' + c.id, 'Ver no app'));
}
export function textoCobranca(c, funcoes, app, autor) {
  return '🔔 <b>Confirme sua presença</b>\n' + N.cabecalho(c) + (N.horario(c) ? '\n' + N.horario(c) : '') + '\nSua função: <b>' + N.h(funcoes) + '</b>'
    + '\n\nToque em um dos botões abaixo.' + assinatura(autor);
}
export function textoMensagem(c, texto, app, autor) {
  return N.corta('📣 <b>' + (c ? 'Aviso para a banda' : 'Aviso do ministério') + '</b>' + (c ? '\n' + N.cabecalho(c) : '') + '\n\n' + N.h(texto) + assinatura(autor)
    + '\n\n' + N.link(app, c ? 'ver-' + c.id : 'agenda', 'Abrir o app'));
}

// ---------- ações ----------
export async function avisarEscala(ctx, c, dest, autor) {
  const { ligados, semTelegram } = bandaDoCulto(c, dest);
  const enviados = await mandarUnico(ctx, ligados, x => [N.textoEscala({ nome: x.nome, itens: [{ culto: c, funcoes: x.funcoes, mudou: false }], saiu: [] }, ctx.app).replace(/\n\n(<a [^>]+>Abrir o app<\/a>)$/, assinatura(autor) + '\n\n$1'), N.tecladoConfirmar([c])]);
  return { enviados, semTelegram };
}
export async function enviarRepertorio(ctx, c, rep, dest, autor) {
  if (!rep || !(rep.musicas || []).length) return { enviados: 0, semTelegram: [], erro: 'Este culto ainda não tem repertório publicado.' };
  const { ligados, semTelegram } = bandaDoCulto(c, dest);
  const futuros = await ctx.fs.cultosDesde(N.local(ctx.agora).data);
  const consulta = N.acompanhamRepertorios(dest, futuros).map(d => ({ d }));
  const texto = N.textoRepertorio({ culto: c, rep, novo: true }, ctx.app).replace('Repertório publicado', 'Repertório').replace(/\n\n(<a [^>]+>Ver no app<\/a>)$/, assinatura(autor) + '\n\n$1');
  const enviados = await mandarUnico(ctx, [...ligados, ...consulta], () => [texto, null]);
  return { enviados, semTelegram };
}
export async function lembrar(ctx, c, rep, dest, autor) {
  const { ligados, semTelegram } = bandaDoCulto(c, dest);
  const enviados = await mandarUnico(ctx, ligados, x => [textoLembrete(c, rep, x.funcoes, ctx.app, autor), N.tecladoConfirmar([c])]);
  return { enviados, semTelegram };
}
export async function pendentesDoCulto(ctx, c) {
  const confs = await ctx.fs.query('confirmacoes', 'culto', 'EQUAL', c.id);
  const st = new Map(confs.map(x => [N.norm(x.nome), x.status === 'nao' ? 'nao' : 'sim']));
  const todos = [...N.pessoasCulto(c)].map(([k, p]) => ({ k, nome: p.nome, funcoes: p.funcoes.join(', '), status: st.get(k) || '' }));
  return { confirmaram: todos.filter(x => x.status === 'sim'), naoPodem: todos.filter(x => x.status === 'nao'), pendentes: todos.filter(x => !x.status) };
}
export async function cobrar(ctx, c, dest, autor) {
  const { pendentes } = await pendentesDoCulto(ctx, c);
  const ligados = [], semTelegram = [];
  for (const p of pendentes) { const ds = dest.porNome.get(p.k) || []; if (ds.length) for (const d of ds) ligados.push({ d, nome: p.nome, funcoes: p.funcoes }); else semTelegram.push(p.nome); }
  const enviados = await mandarUnico(ctx, ligados, x => [textoCobranca(c, x.funcoes, ctx.app, autor), N.tecladoConfirmar([c])]);
  return { enviados, semTelegram, pendentes: pendentes.length };
}
export async function mensagem(ctx, c, texto, dest, autor) {
  if (!String(texto || '').trim()) return { enviados: 0, semTelegram: [], erro: 'Mensagem vazia.' };
  let lista, semTelegram = [];
  if (c) ({ ligados: lista, semTelegram } = bandaDoCulto(c, dest));
  else lista = dest.lista.map(d => ({ d }));
  const enviados = await mandarUnico(ctx, lista, () => [textoMensagem(c, texto, ctx.app, autor), null]);
  return { enviados, semTelegram };
}

/** Alguém avisou que não pode: vão escaladores, o líder de adoração e os demais escalados do culto. */
export async function avisarAusencia(ctx, c, pessoa, dest, quem) {
  const { ligados } = bandaDoCulto(c, dest);
  const lista = [...dest.lista.filter(d => d.papel === 'escalador').map(d => ({ d })), ...ligados]
    .filter(x => x.d.email !== quem.email && x.d.chatId !== (quem.chatId || (dest.lista.find(d => d.email === quem.email) || {}).chatId));
  const lider = N.vago(c.lider) ? '' : c.lider;
  const texto = '⚠️ <b>' + N.h(pessoa.nome) + '</b> não poderá participar\n' + N.cabecalho(c) + '\nFunção: <b>' + N.h(pessoa.funcoes) + '</b>'
    + (lider && N.norm(lider) !== N.norm(pessoa.nome) ? '\nLíder de adoração: ' + N.h(lider) : '')
    + '\n\n' + N.link(ctx.app, 'ver-' + c.id, 'Ver no app');
  const nomes = [];
  const enviados = await mandarUnico(ctx, lista, () => [texto, null], nomes);
  await recibo(ctx, c, pessoa, dest, quem, 'nao', nomes);
  return { enviados, semTelegram: [] };
}

/** Recibo para quem registrou ausência (sempre) ou confirmou pelo app: o que foi registrado e quem foi avisado. */
export async function recibo(ctx, c, pessoa, dest, quem, tipo, nomes) {
  const chat = quem.chatId || (dest.lista.find(d => d.email === quem.email) || {}).chatId;
  if (!chat) return;
  const avisados = nomes.length ? 'Avisamos pelo Telegram: ' + N.h(nomes.join(', ')) + '.' : 'Ninguém mais deste culto está com o Telegram conectado ainda; o escalador vê no app.';
  const texto = (tipo === 'nao' ? '📝 Você registrou <b>ausência</b> na escala' : '📝 Você <b>confirmou presença</b> na escala')
    + '\n' + N.cabecalho(c) + (N.horario(c) ? '\n' + N.horario(c) : '') + '\nFunção: <b>' + N.h(pessoa.funcoes) + '</b>\n\n' + avisados;
  const teclado = (('c1|' + c.id).length <= 64) ? { inline_keyboard: [[tipo === 'nao' ? { text: '✅ Mudei de ideia, consigo ir', callback_data: 'c1|' + c.id } : { text: '❌ Não vou poder mais', callback_data: 'c0|' + c.id }]] } : null;
  await enviar(ctx, chat, texto, teclado);
}

/** Alguém confirmou presença: avisa o líder de adoração e os escaladores.
 *  Se antes tinha avisado que não podia, avisa também a banda ("agora vai poder"). */
export async function avisarConfirmacao(ctx, c, pessoa, dest, quem, antes) {
  const voltou = antes === 'nao';
  const lider = N.vago(c.lider) ? '' : c.lider;
  let lista = [...dest.lista.filter(d => d.papel === 'escalador').map(d => ({ d })), ...(lider ? (dest.porNome.get(N.norm(lider)) || []).map(d => ({ d })) : [])];
  if (voltou) lista.push(...bandaDoCulto(c, dest).ligados);
  lista = lista.filter(x => x.d.email !== quem.email && x.d.chatId !== (quem.chatId || (dest.lista.find(d => d.email === quem.email) || {}).chatId));
  const texto = (voltou ? '🔄 <b>' + N.h(pessoa.nome) + '</b> agora <b>vai poder</b> participar' : '✅ <b>' + N.h(pessoa.nome) + '</b> confirmou presença')
    + '\n' + N.cabecalho(c) + '\nFunção: <b>' + N.h(pessoa.funcoes) + '</b>' + '\n\n' + N.link(ctx.app, 'ver-' + c.id, 'Ver no app');
  const nomes = [];
  const enviados = await mandarUnico(ctx, lista, () => [texto, null], nomes);
  if (quem.recibo) await recibo(ctx, c, pessoa, dest, quem, 'sim', nomes);
  return { enviados, semTelegram: [] };
}

/** Resumo para mostrar a quem disparou. */
export function resumo(r) {
  if (r.erro) return '⚠️ ' + r.erro;
  let t = 'Enviado para ' + r.enviados + ' pessoa' + (r.enviados === 1 ? '' : 's') + '.';
  if (r.semTelegram && r.semTelegram.length) t += ' Sem Telegram: ' + r.semTelegram.join(', ') + '.';
  return t;
}

// ---------- fila do app (coleção notificacoes) ----------
export async function processarFila(ctx, pessoas) {
  const itens = await ctx.fs.query('notificacoes', 'pendente', 'EQUAL', true);
  if (!itens.length) return [];
  const { membros, dest } = await pessoas(ctx);
  const out = [];
  for (const n of itens.slice(0, 5)) {
    let r;
    try {
      const m = membros.find(x => x.id === String(n.por || '').toLowerCase());
      const autor = m ? { ...m, papel: m.papel || 'consulta' } : null;
      const c = n.culto ? await ctx.fs.get('cultos/' + n.culto) : null;
      if (!autor) r = { erro: 'Quem enviou não está cadastrado.' };
      else if (n.culto && !c) r = { erro: 'Culto não encontrado.' };
      else if (n.tipo === 'confirmou') {
        const p = c && N.pessoasCulto(c).get(N.norm(autor.nome));
        r = p ? await avisarConfirmacao(ctx, c, { nome: p.nome, funcoes: p.funcoes.join(', ') }, dest, { email: autor.id, recibo: true }, n.antes || '') : { erro: 'Você não está na escala deste culto.' };
      }
      else if (n.tipo === 'naoposso') {
        const p = c && N.pessoasCulto(c).get(N.norm(autor.nome));
        r = p ? await avisarAusencia(ctx, c, { nome: p.nome, funcoes: p.funcoes.join(', ') }, dest, { email: autor.id }) : { erro: 'Você não está na escala deste culto.' };
      }
      else if (c ? !podeNoCulto(autor, c) : autor.papel !== 'escalador') r = { erro: c ? 'Só o escalador ou o líder de adoração deste culto podem avisar.' : 'Só o escalador manda aviso para todos.' };
      else {
        const nome = autor.nome || '';
        const rep = c ? await ctx.fs.get('repertorios/' + c.id) : null;
        if (n.tipo === 'escala') r = await avisarEscala(ctx, c, dest, nome);
        else if (n.tipo === 'repertorio') r = await enviarRepertorio(ctx, c, rep, dest, nome);
        else if (n.tipo === 'lembrete') r = await lembrar(ctx, c, rep, dest, nome);
        else if (n.tipo === 'cobrar') r = await cobrar(ctx, c, dest, nome);
        else if (n.tipo === 'mensagem') r = await mensagem(ctx, c, n.texto, dest, nome);
        else r = { erro: 'Tipo de aviso desconhecido.' };
      }
    } catch (e) { r = { erro: 'Falha: ' + String((e && e.message) || e).slice(0, 200) }; }
    const { id, ...dados } = n;
    await ctx.fs.set('notificacoes/' + id, { ...dados, pendente: false, feito: ctx.agora, resultado: { enviados: r.enviados || 0, semTelegram: r.semTelegram || [], erro: r.erro || '' } });
    out.push({ id, ...r, texto: resumo(r) });
  }
  return out;
}
