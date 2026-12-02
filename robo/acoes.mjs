// =====================================================================
// acoes.mjs — avisos disparados por uma pessoa (escalador ou líder),
// pelo Telegram (/aviso, /lembrar, /pendentes...) ou pelos botões do app
// (coleção "notificacoes"). Tudo passa pelas mesmas funções.
// =====================================================================
import * as N from '../notificador/nucleo.mjs';

export const POSICOES = ['Líder de adoração', ...N.POS];
const enviar = (ctx, chatId, texto, teclado) => ctx.tg('sendMessage', { chat_id: chatId, text: texto, parse_mode: 'HTML', disable_web_page_preview: true, ...(teclado ? { reply_markup: teclado } : {}) });

/** Quem pode disparar avisos de um culto: escalador, ou o líder daquele culto. */
export const podeNoCulto = (pessoa, c) => !!pessoa && (pessoa.papel === 'escalador' || (pessoa.papel === 'integrante' && !!c && !N.vago(c.lider) && N.ehMeuNome(pessoa, c.lider)));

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
  const naoPodem = Object.values(c.ausencias || {}).map(a => ({ k: N.norm(a.nome), nome: a.nome, funcoes: (a.funcoes || []).join(', '), status: 'nao' }));
  for (const x of todos) if (x.status === 'nao' && !naoPodem.some(y => y.k === x.k)) naoPodem.push(x);
  return { confirmaram: todos.filter(x => x.status === 'sim'), naoPodem, pendentes: todos.filter(x => !x.status) };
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

// Chats da própria pessoa: pelo chat de onde tocou, pelo e-mail e pelo nome (mesma pessoa com duas contas)
function chatsDaPessoa(dest, quem, nome) {
  const s = new Set();
  if (quem.chatId) s.add(quem.chatId);
  for (const d of dest.lista) if ((quem.email && d.email === quem.email) || N.ehMeuNome(d, nome)) s.add(d.chatId);
  return s;
}

// O robô já conta a mudança no recibo: atualiza o que ele "viu", para a rodada não mandar outro aviso
// Grava só o trecho deste culto (e a hora), para não atropelar a rodada que pode estar rodando ao mesmo tempo
async function marcarVisto(ctx, c) {
  try { await ctx.fs.setCampo('privado/telegram', 'escala', c.id, { ...N.snapCulto(c), v: ctx.agora }); }
  catch (e) { ctx.log('marcarVisto', String(e && e.message || e)); }
}

// ---------- Backup semanal (mandado aos escaladores no Telegram) ----------
export async function montarBackup(ctx) {
  const [cultos, reps, acervo, confirmacoes, membros, config] = await Promise.all(
    ['cultos', 'repertorios', 'acervo', 'confirmacoes', 'membros', 'config'].map(c => ctx.fs.list(c)));
  const repertorios = {}; for (const r of reps) { const { id, ...x } = r; repertorios[id] = x; }
  const geral = config.find(x => x.id === 'geral'); if (geral) delete geral.id;
  return JSON.stringify({ app: 'escala-louvor', schema: 1, versaoApp: 'robo', exportadoEm: new Date(ctx.agora).toISOString(),
    cultos, repertorios, acervo, config: geral || null, confirmacoes, membros });
}
export async function enviarBackup(ctx, dest, so) {
  const json = await montarBackup(ctx);
  const { data } = N.local(ctx.agora);
  const lista = so ? [so] : dest.lista.filter(d => d.papel === 'escalador');
  const vistos = new Set(); let n = 0;
  for (const d of lista) {
    if (vistos.has(d.chatId)) continue; vistos.add(d.chatId);
    const r = await ctx.tg.arquivo(d.chatId, 'backup-escala-' + data + '.json', json,
      '💾 <b>Backup do app</b> · ' + N.h(N.dataCurta(data)) + '\nGuarde este arquivo. Para restaurar: app → Gestão → Importar dados → Backup.');
    if (r && r.ok) n++;
  }
  return n;
}

// ---------- Limpeza técnica (não mexe no histórico) ----------
export async function limpar(ctx) {
  let apagados = 0; const max = 15;
  for (const c of await ctx.fs.list('telegramCodigos')) { if (apagados >= max) break; if ((ctx.agora - (c.criado || 0)) > 2 * 86400000) { await ctx.fs.del('telegramCodigos/' + c.id); apagados++; } }
  for (const n of await ctx.fs.query('notificacoes', 'feito', 'LESS_THAN', ctx.agora - 60 * 86400000)) { if (apagados >= max) break; await ctx.fs.del('notificacoes/' + n.id); apagados++; }
  for (const p of await ctx.fs.list('privado')) { if (apagados >= max) break; if (/^rasc_/.test(p.id) && (ctx.agora - (p.em || 0)) > 86400000) { await ctx.fs.del('privado/' + p.id); apagados++; } }
  return apagados;
}

/** Tira a pessoa das funções do culto (ficam vagas) e anota em culto.ausencias, para poder voltar. */
export async function tirarDaEscala(ctx, cid, nome) {
  const c = await ctx.fs.get('cultos/' + cid); if (!c) return null;
  const { id, ...doc } = c; const k = N.norm(nome), funcoes = [];
  if (!N.vago(doc.lider) && N.norm(doc.lider) === k) { doc.lider = ''; funcoes.push('Líder de adoração'); }
  doc.escala = { ...(doc.escala || {}) };
  for (const p of N.POS) for (const parte of String(doc.escala[p] || '').split('/')) if (N.norm(parte) === k) { doc.escala[p] = ''; funcoes.push(p); }
  if (!funcoes.length) return { culto: c, funcoes };
  doc.ausencias = { ...(doc.ausencias || {}), [N.slugNome(nome)]: { nome, funcoes, em: ctx.agora } };
  doc.atualizado = ctx.agora;
  await ctx.fs.set('cultos/' + id, doc);
  const novo = { id, ...doc }; await marcarVisto(ctx, novo);
  return { culto: novo, funcoes };
}
/** "Mudei de ideia": devolve a pessoa às funções que continuam vagas. */
export async function devolverNaEscala(ctx, cid, nome) {
  const c = await ctx.fs.get('cultos/' + cid); if (!c) return null;
  const { id, ...doc } = c; const chave = N.slugNome(nome); const a = (doc.ausencias || {})[chave];
  if (!a) return null;
  const vazio = v => !String(v || '').trim();
  const voltou = [], ocupadas = [];
  doc.escala = { ...(doc.escala || {}) };
  for (const f of a.funcoes || []) {
    if (f === 'Líder de adoração') { if (vazio(doc.lider)) { doc.lider = a.nome; voltou.push(f); } else ocupadas.push(f + ' (' + doc.lider + ')'); }
    else if (vazio(doc.escala[f])) { doc.escala[f] = a.nome; voltou.push(f); } else ocupadas.push(f + ' (' + doc.escala[f] + ')');
  }
  const aus = { ...doc.ausencias }; delete aus[chave]; doc.ausencias = aus;
  doc.atualizado = ctx.agora;
  await ctx.fs.set('cultos/' + id, doc);
  const novo = { id, ...doc }; await marcarVisto(ctx, novo);
  return { culto: novo, voltou, ocupadas, nome: a.nome };
}

/** Alguém avisou que não pode: vão escaladores, o líder de adoração e os demais escalados do culto. */
export async function avisarAusencia(ctx, c, pessoa, dest, quem) {
  const { ligados } = bandaDoCulto(c, dest);
  const meus = chatsDaPessoa(dest, quem, pessoa.nome);
  const lista = [...dest.lista.filter(d => d.papel === 'escalador').map(d => ({ d })), ...ligados]
    .filter(x => x.d.email !== quem.email && !meus.has(x.d.chatId));
  const lider = N.vago(c.lider) ? '' : c.lider;
  const texto = '⚠️ <b>' + N.h(pessoa.nome) + '</b> não poderá participar\n' + N.cabecalho(c) + '\nFunção: <b>' + N.h(pessoa.funcoes) + '</b>'
    + (lider && N.norm(lider) !== N.norm(pessoa.nome) ? '\nLíder de adoração: ' + N.h(lider) : '')
    + '\n\n' + (pessoa.funcoes ? 'A função ficou <b>vaga</b> na escala.' : '') + '\n' + N.link(ctx.app, 'ver-' + c.id, 'Ver no app');
  const nomes = [];
  const enviados = await mandarUnico(ctx, lista, () => [texto, null], nomes);
  await recibo(ctx, c, pessoa, dest, quem, 'nao', nomes);
  return { enviados, semTelegram: [] };
}

/** Recibo para quem registrou ausência (sempre) ou confirmou pelo app: o que foi registrado e quem foi avisado. */
export async function recibo(ctx, c, pessoa, dest, quem, tipo, nomes, extra) {
  const chats = chatsDaPessoa(dest, quem, pessoa.nome);
  if (!chats.size) return;
  const avisados = nomes.length ? 'Avisamos pelo Telegram: ' + N.h(nomes.join(', ')) + '.' : 'Ninguém mais deste culto está com o Telegram conectado ainda; o gestor do app vê no app.';
  const texto = (tipo === 'nao' ? '📝 Você registrou <b>ausência</b> na escala' : '📝 Você <b>confirmou presença</b> na escala')
    + '\n' + N.cabecalho(c) + (N.horario(c) ? '\n' + N.horario(c) : '') + '\nFunção: <b>' + N.h(pessoa.funcoes) + '</b>'
    + (tipo === 'nao' ? '\nSeu nome saiu da escala e a função ficou vaga.' : '') + (extra ? '\n' + extra : '') + '\n\n' + avisados;
  const teclado = (('c1|' + c.id).length <= 64) ? { inline_keyboard: [[tipo === 'nao' ? { text: '✅ Mudei de ideia, consigo ir', callback_data: 'c1|' + c.id } : { text: '❌ Não vou poder mais', callback_data: 'c0|' + c.id }]] } : null;
  for (const chat of chats) await enviar(ctx, chat, texto, teclado);
}

/** Alguém confirmou presença: avisa o líder de adoração e os escaladores.
 *  Se antes tinha avisado que não podia, avisa também a banda ("agora vai poder"). */
export async function avisarConfirmacao(ctx, c, pessoa, dest, quem, antes) {
  const voltou = antes === 'nao';
  const lider = N.vago(c.lider) ? '' : c.lider;
  let lista = [...dest.lista.filter(d => d.papel === 'escalador').map(d => ({ d })), ...(lider ? (dest.porNome.get(N.norm(lider)) || []).map(d => ({ d })) : [])];
  if (voltou) lista.push(...bandaDoCulto(c, dest).ligados);
  const meus = chatsDaPessoa(dest, quem, pessoa.nome);
  lista = lista.filter(x => x.d.email !== quem.email && !meus.has(x.d.chatId));
  const texto = (voltou ? '🔄 <b>' + N.h(pessoa.nome) + '</b> agora <b>vai poder</b> participar' : '✅ <b>' + N.h(pessoa.nome) + '</b> confirmou presença')
    + '\n' + N.cabecalho(c) + '\nFunção: <b>' + N.h(pessoa.funcoes) + '</b>' + '\n\n' + N.link(ctx.app, 'ver-' + c.id, 'Ver no app');
  const nomes = [];
  const enviados = await mandarUnico(ctx, lista, () => [texto, null], nomes);
  if (quem.recibo || voltou) await recibo(ctx, c, pessoa, dest, quem, 'sim', nomes, quem.extra);
  return { enviados, semTelegram: [] };
}

/** Fluxos completos (usados pelo botão do Telegram e pela fila do app). */
const lista = x => Array.isArray(x) ? x : [x];
const ausenciaDe = (c, nomes) => lista(nomes).map(n => (c.ausencias || {})[N.slugNome(n)]).find(Boolean);
export async function naoPossoComo(ctx, c, nomes, dest, quem) {
  const p = N.pessoasCulto(c).get(N.chaveNoCulto(c, lista(nomes)));
  if (!p) return ausenciaDe(c, nomes) ? { enviados: 0, semTelegram: [], jaAvisou: true } : { erro: 'Você não está na escala deste culto.' };
  const pessoa = { nome: p.nome, funcoes: p.funcoes.join(', ') };
  await ctx.fs.set('confirmacoes/' + c.id + '__' + N.norm(p.nome).replace(/[^a-z0-9]+/g, '-'), { culto: c.id, nome: p.nome, status: 'nao', em: ctx.agora, por: quem.email || '' });
  await tirarDaEscala(ctx, c.id, p.nome);
  return avisarAusencia(ctx, c, pessoa, dest, quem);
}
export async function confirmarComo(ctx, c, nomes, dest, quem) {
  let p = N.pessoasCulto(c).get(N.chaveNoCulto(c, lista(nomes))), antes = '', extra = '';
  const aus = !p && ausenciaDe(c, nomes);
  if (aus) {
    const d = await devolverNaEscala(ctx, c.id, aus.nome);
    if (d && d.voltou.length) { c = d.culto; p = N.pessoasCulto(c).get(N.norm(aus.nome)); antes = 'nao'; }
    if (d && d.ocupadas.length) extra = 'Já preenchida por outra pessoa: ' + N.h(d.ocupadas.join(', ')) + '. Fale com o gestor do app.';
    if (!p) return { erro: 'Sua função já foi preenchida por outra pessoa. Fale com o gestor do app.', enviados: 0, semTelegram: [] };
  }
  if (!p) return { erro: 'Você não está na escala deste culto.' };
  const prev = await ctx.fs.get('confirmacoes/' + c.id + '__' + N.norm(p.nome).replace(/[^a-z0-9]+/g, '-'));
  if (prev && prev.status === 'nao') antes = 'nao';
  await ctx.fs.set('confirmacoes/' + c.id + '__' + N.norm(p.nome).replace(/[^a-z0-9]+/g, '-'), { culto: c.id, nome: p.nome, status: 'sim', em: ctx.agora, por: quem.email || '' });
  return avisarConfirmacao(ctx, c, { nome: p.nome, funcoes: p.funcoes.join(', ') }, dest, { ...quem, extra }, antes);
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
      else if (n.tipo === 'confirmou') r = await confirmarComo(ctx, c, N.nomesDe(autor), dest, { email: autor.id, recibo: true });
      else if (n.tipo === 'naoposso') r = await naoPossoComo(ctx, c, N.nomesDe(autor), dest, { email: autor.id });
      else if (c ? !podeNoCulto(autor, c) : autor.papel !== 'escalador') r = { erro: c ? 'Só o gestor do app ou o líder de adoração deste culto podem avisar.' : 'Só o gestor do app manda aviso para todos.' };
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
