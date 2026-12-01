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

async function mandarUnico(ctx, lista, montar) {
  const vistos = new Set(); let enviados = 0;
  for (const x of lista) {
    const chat = x.d.chatId; if (vistos.has(chat)) continue; vistos.add(chat);
    const [texto, teclado] = montar(x);
    const r = await enviar(ctx, chat, texto, teclado);
    if (r.ok) enviados++;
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
  const consulta = dest.lista.filter(d => d.papel === 'consulta').map(d => ({ d }));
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
  const ok = new Set(confs.map(x => N.norm(x.nome)));
  const todos = [...N.pessoasCulto(c)].map(([k, p]) => ({ k, nome: p.nome, funcoes: p.funcoes.join(', '), confirmou: ok.has(k) }));
  return { confirmaram: todos.filter(x => x.confirmou), pendentes: todos.filter(x => !x.confirmou) };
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
