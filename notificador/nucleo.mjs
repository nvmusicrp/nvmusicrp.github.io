// =====================================================================
// nucleo.mjs — regras do robô do Telegram (funções puras, sem rede)
// Usado por executar.mjs. Pode ser testado sem Firebase nem Telegram.
// =====================================================================

export const FUSO = 'America/Sao_Paulo';
export const POS = ['Teclado', 'Guitarra', 'Violão', 'Baixo', 'Bateria', 'Vocal 1', 'Vocal 2', 'Vocal 3'];
export const TIPOS = { 'Dom Manhã': 1, 'Dom Noite': 1, 'Quarta': 1, 'Especial': 1 };
export const ESPERA_MS = 10 * 60 * 1000;   // espera a edição "assentar" antes de avisar
export const HORA_VESPERA = 18;             // lembrete a partir das 18h do dia anterior

export const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
export const h = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const vago = v => !v || !String(v).trim() || String(v).trim() === '-';

/** Data e hora locais (Rio) de um instante. */
export function local(agora) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(agora)).map(x => [x.type, x.value]));
  return { data: p.year + '-' + p.month + '-' + p.day, hora: Number(p.hour) };
}
export function somaDias(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export function dataCurta(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] + ' ' + String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0');
}
export const tipoDe = c => TIPOS[c.tipo] ? c.tipo : 'Especial';
export function tituloDe(c) {
  const t = tipoDe(c);
  return t === 'Especial' ? (c.extra || 'Evento especial') : t.replace('Dom ', 'Domingo ') + (c.extra ? ' · ' + c.extra : '');
}
function cabecalho(c) {
  return '<b>' + h(tituloDe(c)) + '</b> · ' + h(dataCurta(c.data));
}
function horario(c) {
  const p = [];
  if (c.hora) p.push('Culto ' + c.hora);
  if (c.chegada) p.push('chegada ' + c.chegada);
  return p.length ? h(p.join(' · ')) : '';
}

/** Pessoas de um culto: Map nome normalizado -> {nome, funcoes[]} */
export function pessoasCulto(c) {
  const m = new Map();
  const add = (nome, f) => {
    for (const parte of String(nome).split('/')) {
      if (vago(parte)) continue;
      const k = norm(parte);
      if (!m.has(k)) m.set(k, { nome: parte.trim(), funcoes: [] });
      if (!m.get(k).funcoes.includes(f)) m.get(k).funcoes.push(f);
    }
  };
  if (!vago(c.lider)) add(c.lider, 'Líder');
  for (const p of POS) { const v = (c.escala || {})[p]; if (!vago(v)) add(v, p); }
  return m;
}

function hashRep(r) {
  if (!r || !(r.musicas || []).length) return '';
  return JSON.stringify([(r.musicas || []).map(s => [s.nome, s.tom || '']), r.playlist || '', r.obs || '']);
}

/**
 * Compara o que existe agora com o que já foi avisado (estado) e diz o que avisar.
 * Nada é enviado aqui; só a lista de mudanças e o estado novo.
 */
export function detectar({ agora, cultos, reps, pedidos, estado, espera = ESPERA_MS }) {
  const { data: hoje, hora } = local(agora);
  const amanha = somaDias(hoje, 1);
  const ant = estado || {};
  const primeira = !ant.iniciado;
  const novo = { iniciado: true, offset: ant.offset || 0, escala: {}, rep: {}, vespera: {}, pedidos: [] };
  const futuros = (cultos || []).filter(c => c.data && c.data >= hoje).sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')));
  const porId = new Map(futuros.map(c => [c.id, c]));
  const escala = new Map();   // nome normalizado -> {nome, itens:[{culto, funcoes, mudou}], saiu:[{titulo, data}]}
  const pessoa = (k, nome) => { if (!escala.has(k)) escala.set(k, { nome, itens: [], saiu: [] }); return escala.get(k); };

  // 1) Escala
  for (const c of futuros) {
    const atual = pessoasCulto(c);
    const snap = { d: c.data, t: tituloDe(c), p: {} };
    for (const [k, v] of atual) snap.p[k] = { n: v.nome, f: v.funcoes.join(', ') };
    const velho = ant.escala && ant.escala[c.id];
    if (!primeira && velho && (agora - (c.atualizado || 0)) < espera) { novo.escala[c.id] = velho; continue; }
    novo.escala[c.id] = snap;
    if (primeira) continue;
    for (const [k, v] of Object.entries(snap.p)) {
      const antes = velho && velho.p[k];
      if (!antes) pessoa(k, v.n).itens.push({ culto: c, funcoes: v.f, mudou: false });
      else if (antes.f !== v.f) pessoa(k, v.n).itens.push({ culto: c, funcoes: v.f, mudou: true });
    }
    if (velho) for (const [k, v] of Object.entries(velho.p)) if (!snap.p[k]) pessoa(k, v.n).saiu.push({ titulo: velho.t, data: velho.d });
  }
  // cultos futuros que foram apagados
  for (const [id, velho] of Object.entries(ant.escala || {})) {
    if (porId.has(id) || !velho || velho.d < hoje) continue;
    if (!primeira) for (const [k, v] of Object.entries(velho.p || {})) pessoa(k, v.n).saiu.push({ titulo: velho.t, data: velho.d });
  }

  // 2) Repertórios
  const repertorios = [];
  for (const c of futuros) {
    const r = (reps || {})[c.id];
    const hs = hashRep(r);
    const velho = (ant.rep || {})[c.id] || '';
    if (!primeira && hs && hs !== velho && (agora - (r.atualizado || 0)) < espera) { if (velho) novo.rep[c.id] = velho; continue; }
    if (hs) novo.rep[c.id] = hs;
    if (!primeira && hs && hs !== velho) repertorios.push({ culto: c, rep: r, novo: !velho });
  }

  // 3) Lembrete da véspera
  const vespera = [];
  for (const c of futuros) {
    if ((ant.vespera || {})[c.id]) { novo.vespera[c.id] = 1; continue; }
    if (c.data === amanha && hora >= HORA_VESPERA) {
      novo.vespera[c.id] = 1;
      if (!primeira) vespera.push({ culto: c, rep: (reps || {})[c.id] });
    }
  }

  // 4) Pedidos de acesso
  const antes = new Set(ant.pedidos || []);
  const pedidosNovos = [];
  for (const p of pedidos || []) { novo.pedidos.push(p.id); if (!primeira && !antes.has(p.id)) pedidosNovos.push(p); }

  for (const [k, v] of escala) if (!v.itens.length && !v.saiu.length) escala.delete(k);
  return { escala, repertorios, vespera, pedidosNovos, estado: novo, futuros };
}

export const temAlgo = d => d.escala.size || d.repertorios.length || d.vespera.length || d.pedidosNovos.length;

/** Quem recebe: a partir de membros e das ligações do Telegram. */
export function destinatarios(membros, telegram) {
  const porEmail = new Map((membros || []).map(m => [m.id, m]));
  const lista = [];
  for (const t of telegram || []) {
    if (!t.chatId) continue;
    const m = porEmail.get(t.id) || {};
    lista.push({ email: t.id, chatId: t.chatId, nome: m.nome || '', papel: m.papel || 'consulta' });
  }
  const porNome = new Map();
  for (const d of lista) if (d.nome) { const k = norm(d.nome); if (!porNome.has(k)) porNome.set(k, []); porNome.get(k).push(d); }
  return { lista, porNome };
}

function listaMusicas(r) {
  return (r.musicas || []).map((s, i) => (i + 1) + '. ' + h(s.nome) + (s.tom ? ' — <b>' + h(s.tom) + '</b>' : '')).join('\n');
}
function blocoRep(r) {
  let t = listaMusicas(r);
  if (r.playlist) t += '\n\n▶️ <a href="' + h(r.playlist) + '">Playlist</a>';
  if (r.obs && String(r.obs).trim()) t += '\n\n📝 ' + h(String(r.obs).trim());
  return t;
}
const link = (app, rota, txt) => '<a href="' + h(app + '/#' + rota) + '">' + h(txt) + '</a>';
const corta = t => t.length > 4000 ? t.slice(0, 3990) + '…' : t;

export function textoEscala(p, app) {
  const partes = [];
  const novos = p.itens.filter(i => !i.mudou), mud = p.itens.filter(i => i.mudou);
  const bloco = i => cabecalho(i.culto) + '\n' + (horario(i.culto) ? horario(i.culto) + '\n' : '') + 'Sua função: <b>' + h(i.funcoes) + '</b>';
  if (novos.length) partes.push('🗓️ <b>Você está na escala</b>\n\n' + novos.map(bloco).join('\n\n'));
  if (mud.length) partes.push('🔁 <b>Sua escala mudou</b>\n\n' + mud.map(bloco).join('\n\n'));
  if (p.saiu.length) partes.push('➖ <b>Você não está mais na escala de:</b>\n' + p.saiu.map(s => '• ' + h(s.titulo) + ' · ' + h(dataCurta(s.data))).join('\n'));
  if (p.itens.some(i => /Líder/.test(i.funcoes))) partes.push('🎤 Como líder, publique o repertório no app.');
  partes.push(link(app, 'agenda', 'Abrir o app'));
  return corta(partes.join('\n\n'));
}
export function textoRepertorio(x, app) {
  const c = x.culto;
  return corta('🎵 <b>Repertório ' + (x.novo ? 'publicado' : 'atualizado') + '</b>\n' + cabecalho(c) + (c.lider ? '\nLíder: ' + h(c.lider) : '')
    + '\n\n' + blocoRep(x.rep) + '\n\n' + link(app, 'ver-' + c.id, 'Ver no app'));
}
export function textoVespera(x, funcoes, app) {
  const c = x.culto;
  return corta('⏰ <b>Amanhã você está na escala</b>\n' + cabecalho(c) + (horario(c) ? '\n' + horario(c) : '') + '\nSua função: <b>' + h(funcoes) + '</b>'
    + '\n\n' + (x.rep && (x.rep.musicas || []).length ? '<b>Repertório</b>\n' + blocoRep(x.rep) : 'O repertório ainda não foi publicado.')
    + '\n\n' + link(app, 'ver-' + c.id, 'Ver no app'));
}
export function textoPedido(p, app) {
  return '🔔 <b>Novo pedido de acesso</b>\n' + h(p.nome || '(sem nome)') + '\n' + h(p.id)
    + '\n\nLibere em Minha conta → Membros e acessos.\n' + link(app, 'membros', 'Abrir Membros e acessos');
}
export function textoProximos(d, futuros, reps, app) {
  const k = norm(d.nome);
  const meus = k ? futuros.filter(c => pessoasCulto(c).has(k)) : [];
  if (meus.length) {
    return '<b>Seus próximos cultos</b>\n\n' + meus.slice(0, 8).map(c => cabecalho(c) + '\n' + h(pessoasCulto(c).get(k).funcoes.join(', '))
      + ((reps || {})[c.id] && (reps[c.id].musicas || []).length ? ' · repertório ✓' : '')).join('\n\n') + '\n\n' + link(app, 'agenda', 'Abrir o app');
  }
  if (!futuros.length) return 'Ainda não há cultos na escala. ' + link(app, 'agenda', 'Abrir o app');
  return (k ? 'Você não está em nenhum culto marcado. ' : '') + '<b>Próximos cultos</b>\n\n' + futuros.slice(0, 5).map(c => cabecalho(c) + (c.lider ? '\nLíder: ' + h(c.lider) : '')
    + ((reps || {})[c.id] && (reps[c.id].musicas || []).length ? ' · repertório ✓' : '')).join('\n\n') + '\n\n' + link(app, 'agenda', 'Abrir o app');
}
export function textoBoasVindas(d, futuros, reps, app) {
  const oque = d.papel === 'consulta'
    ? '• os repertórios de cada culto, assim que forem publicados'
    : '• quando você entrar ou sair da escala\n• o repertório dos cultos em que você está\n• um lembrete na véspera, às 18h'
      + (d.papel === 'escalador' ? '\n• pedidos de acesso ao app' : '');
  return corta('✅ <b>Pronto' + (d.nome ? ', ' + h(d.nome.split(' ')[0]) : '') + '!</b> Este Telegram está ligado ao app NV Music.\n\nVocê vai receber aqui:\n' + oque
    + '\n\nComandos:\n/proximos — seus próximos cultos\n/teste — exemplos dos avisos\n/parar — deixar de receber\n\n' + textoProximos(d, futuros, reps, app));
}
export const TEXTO_AJUDA = 'Para receber os avisos, abra o app NV Music, vá em <b>Minha conta</b> e toque em <b>Conectar Telegram</b>.';
export const TEXTO_CODIGO_RUIM = 'Este link de conexão não vale mais. Abra o app, vá em <b>Minha conta</b> e toque em <b>Conectar Telegram</b> de novo.';
export const TEXTO_PAROU = 'Pronto, você não vai mais receber avisos aqui. Para voltar, use <b>Conectar Telegram</b> no app.';

/** Monta todas as mensagens a partir das mudanças detectadas. Uma mensagem por pessoa e assunto; sem repetir chat. */
export function montarEnvios(det, dest, app) {
  const envios = [];
  const manda = (lista, texto, tipo) => { const vistos = new Set(); for (const d of lista) { if (vistos.has(d.chatId)) continue; vistos.add(d.chatId); envios.push({ chatId: d.chatId, email: d.email, texto, tipo }); } };
  for (const [k, p] of det.escala) manda(dest.porNome.get(k) || [], textoEscala(p, app), 'escala');
  for (const x of det.repertorios) {
    const nomes = [...pessoasCulto(x.culto).keys()];
    const lista = [...nomes.flatMap(k => dest.porNome.get(k) || []), ...dest.lista.filter(d => d.papel === 'consulta')]
      .filter(d => !x.rep.por || d.email !== x.rep.por);
    manda(lista, textoRepertorio(x, app), 'repertorio');
  }
  for (const x of det.vespera) {
    for (const [k, v] of pessoasCulto(x.culto)) manda(dest.porNome.get(k) || [], textoVespera(x, v.funcoes.join(', '), app), 'vespera');
  }
  for (const p of det.pedidosNovos) manda(dest.lista.filter(d => d.papel === 'escalador'), textoPedido(p, app), 'pedido');
  return envios;
}

/** /teste: exemplos de cada aviso, com dados reais dos próximos cultos. */
export function textosTeste(d, futuros, reps, app) {
  const k = norm(d.nome);
  const c = futuros.find(x => pessoasCulto(x).has(k)) || futuros[0];
  if (!c) return ['🧪 <b>TESTE</b>\n\nNão há cultos futuros na escala para montar os exemplos.'];
  const f = (pessoasCulto(c).get(k) || { funcoes: ['Teclado'] }).funcoes.join(', ');
  const out = [textoEscala({ nome: d.nome, itens: [{ culto: c, funcoes: f, mudou: false }], saiu: [] }, app)];
  const cr = futuros.find(x => reps[x.id] && (reps[x.id].musicas || []).length);
  out.push(cr ? textoRepertorio({ culto: cr, rep: reps[cr.id], novo: true }, app) : 'Exemplo de repertório: nenhum culto futuro tem repertório publicado ainda.');
  out.push(textoVespera({ culto: c, rep: reps[c.id] }, f, app));
  if (d.papel === 'escalador') out.push(textoPedido({ id: 'exemplo@gmail.com', nome: 'Pessoa de Exemplo' }, app));
  return out.map((t, i) => '🧪 <b>TESTE ' + (i + 1) + '/' + out.length + '</b>\n\n' + t);
}

/** Lê um comando recebido no chat privado. */
export function comando(texto) {
  const m = /^\/(\w+)(?:@\w+)?(?:\s+(\S+))?/.exec(String(texto || '').trim());
  if (!m) return { cmd: '' };
  return { cmd: m[1].toLowerCase(), arg: m[2] || '' };
}
export const codigoValido = s => /^[A-Za-z0-9]{8,40}$/.test(String(s || ''));
