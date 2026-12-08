// =====================================================================
// nucleo.mjs — regras do robô do Telegram (funções puras, sem rede)
// Usado por executar.mjs. Pode ser testado sem Firebase nem Telegram.
// =====================================================================

export const FUSO = 'America/Sao_Paulo';
export const POS = ['Teclado', 'Guitarra', 'Violão', 'Baixo', 'Bateria', 'Vocal 1', 'Vocal 2', 'Vocal 3'];
export const TIPOS = { 'Dom Manhã': 1, 'Dom Noite': 1, 'Quarta': 1, 'Especial': 1 };
export const ESPERA_MS = 5 * 60 * 1000;    // espera a edição "assentar" antes de avisar
export const HORA_VESPERA = 18;             // lembrete a partir das 18h do dia anterior

export const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
export const h = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const vago = v => !v || !String(v).trim() || String(v).trim() === '-';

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
export function cabecalho(c) {
  return '<b>' + h(tituloDe(c)) + '</b> · ' + h(dataCurta(c.data));
}
export function horario(c) {
  const p = [];
  if (c.hora) p.push('Culto ' + c.hora);
  if (c.chegada) p.push('chegada ' + c.chegada);
  return p.length ? h(p.join(' · ')) : '';
}

// Apelidos: o cadastro pode ter outros nomes da mesma pessoa na escala ("Zé Silva" = "José Silva")
export const nomesDe = d => [d && d.nome, ...((d && d.apelidos) || [])].filter(Boolean);
/** Permissão extra (gestor tem todas; integrante só as que o gestor deu: escala, musicas, acessos, avisos). */
export const temPerm = (d, x) => !!d && (d.papel === 'escalador' || (d.papel === 'integrante' && (d.permissoes || []).includes(x)));
export const ehMeuNome = (d, n) => !!n && nomesDe(d).some(x => norm(x) === norm(n));
export function chaveNoCulto(c, nomes) { const pc = pessoasCulto(c); for (const n of nomes || []) { const k = norm(n); if (k && pc.has(k)) return k; } return ''; }

export const slugNome = n => norm(n).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/** Fotografia de um culto no formato que o robô guarda para comparar depois. */
export function snapCulto(c) {
  const snap = { d: c.data, t: tituloDe(c), p: {} };
  for (const [k, v] of pessoasCulto(c)) snap.p[k] = { n: v.nome, f: v.funcoes.join(', ') };
  return snap;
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
  if (!vago(c.lider)) add(c.lider, 'Líder de adoração');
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
    lista.push({ email: t.id, chatId: t.chatId, nome: m.nome || '', apelidos: m.apelidos || [], papel: m.papel || 'consulta', permissoes: m.permissoes || [] });
  }
  const porNome = new Map();
  for (const d of lista) for (const n of nomesDe(d)) { const k = norm(n); if (!porNome.has(k)) porNome.set(k, []); if (!porNome.get(k).includes(d)) porNome.get(k).push(d); }
  return { lista, porNome };
}

function listaMusicas(r) {
  return (r.musicas || []).map((s, i) => (i + 1) + '. ' + h(s.nome) + (s.tom ? ' — <b>' + h(s.tom) + '</b>' : '')).join('\n');
}
export function blocoRep(r) {
  let t = listaMusicas(r);
  if (r.playlist) t += '\n\n▶️ <a href="' + h(r.playlist) + '">Playlist</a>';
  if (r.obs && String(r.obs).trim()) t += '\n\n📝 ' + h(String(r.obs).trim());
  return t;
}
export const link = (app, rota, txt) => '<a href="' + h(app + '/#' + rota) + '">' + h(txt) + '</a>';
export const corta = t => t.length > 4000 ? t.slice(0, 3990) + '…' : t;

export function textoEscala(p, app) {
  const partes = [];
  const novos = p.itens.filter(i => !i.mudou), mud = p.itens.filter(i => i.mudou);
  const bloco = i => cabecalho(i.culto) + '\n' + (horario(i.culto) ? horario(i.culto) + '\n' : '') + 'Sua função: <b>' + h(i.funcoes) + '</b>';
  if (novos.length) partes.push('🗓️ <b>Você está na escala</b>\n\n' + novos.map(bloco).join('\n\n'));
  if (mud.length) partes.push('🔁 <b>Sua escala mudou</b>\n\n' + mud.map(bloco).join('\n\n'));
  if (p.saiu.length) partes.push('➖ <b>Você não está mais na escala de:</b>\n' + p.saiu.map(s => '• ' + h(s.titulo) + ' · ' + h(dataCurta(s.data))).join('\n'));
  if (p.itens.some(i => /Líder/.test(i.funcoes))) partes.push('🎤 Como líder de adoração, publique o repertório no app.');
  partes.push(link(app, 'agenda', 'Abrir o app'));
  return corta(partes.join('\n\n'));
}
export function textoRepertorio(x, app) {
  const c = x.culto;
  return corta('🎵 <b>Repertório ' + (x.novo ? 'publicado' : 'atualizado') + '</b>\n' + cabecalho(c) + (c.lider ? '\nLíder de adoração: ' + h(c.lider) : '')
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
  const nomes = nomesDe(d), k = nomes.length;
  const meus = futuros.filter(c => chaveNoCulto(c, nomes));
  if (meus.length) {
    return '<b>Seus próximos cultos</b>\n\n' + meus.slice(0, 8).map(c => cabecalho(c) + '\n' + h(pessoasCulto(c).get(chaveNoCulto(c, nomes)).funcoes.join(', '))
      + ((reps || {})[c.id] && (reps[c.id].musicas || []).length ? ' · repertório ✓' : '')).join('\n\n') + '\n\n' + link(app, 'agenda', 'Abrir o app');
  }
  if (!futuros.length) return 'Ainda não há cultos na escala. ' + link(app, 'agenda', 'Abrir o app');
  return (k ? 'Você não está em nenhum culto marcado. ' : '') + '<b>Próximos cultos</b>\n\n' + futuros.slice(0, 5).map(c => cabecalho(c) + (c.lider ? '\nLíder de adoração: ' + h(c.lider) : '')
    + ((reps || {})[c.id] && (reps[c.id].musicas || []).length ? ' · repertório ✓' : '')).join('\n\n') + '\n\n' + link(app, 'agenda', 'Abrir o app');
}
export function textoBoasVindas(d, futuros, reps, app) {
  const oque = d.papel === 'consulta'
    ? '• os repertórios de cada culto, assim que forem publicados'
    : '• quando você entrar ou sair da escala\n• o repertório dos cultos em que você está\n• um lembrete na véspera, às 18h'
      + (temPerm(d, 'acessos') ? '\n• pedidos de acesso ao app' : '');
  return corta('✅ <b>Pronto' + (d.nome ? ', ' + h(d.nome.split(' ')[0]) : '') + '!</b> Este Telegram está ligado ao app NV Music.\n\nVocê vai receber aqui:\n' + oque
    + '\n\nToque em /ajuda para ver tudo o que dá para fazer por aqui.\n\n' + textoProximos(d, futuros, reps, app));
}
export const TEXTO_AJUDA = 'Para receber os avisos, abra o app NV Music, vá em <b>Minha conta</b> e toque em <b>Conectar Telegram</b>.';
export const TEXTO_CODIGO_RUIM = 'Este link de conexão não vale mais. Abra o app, vá em <b>Minha conta</b> e toque em <b>Conectar Telegram</b> de novo.';
export const TEXTO_PAROU = 'Pronto, você não vai mais receber avisos aqui. Para voltar, use <b>Conectar Telegram</b> no app.';

/** Além da banda do culto, recebem todo repertório publicado: perfil Consulta (som, projeção, LIBRAS),
 *  escaladores e quem é líder de adoração em algum culto futuro. */
export function acompanhamRepertorios(dest, futuros) {
  const lideres = new Set((futuros || []).map(c => norm(c.lider)).filter(Boolean));
  return dest.lista.filter(d => d.papel === 'consulta' || d.papel === 'escalador' || nomesDe(d).some(n => lideres.has(norm(n))));
}

/** Monta todas as mensagens a partir das mudanças detectadas. Uma mensagem por pessoa e assunto; sem repetir chat. */
export function montarEnvios(det, dest, app) {
  const envios = [];
  const manda = (lista, texto, tipo, teclado) => { const vistos = new Set(); for (const d of lista) { if (vistos.has(d.chatId)) continue; vistos.add(d.chatId); envios.push({ chatId: d.chatId, email: d.email, texto, tipo, ...(teclado ? { teclado } : {}) }); } };
  for (const [k, p] of det.escala) manda(dest.porNome.get(k) || [], textoEscala(p, app), 'escala', tecladoConfirmar(p.itens.map(i => i.culto)));
  const extras = acompanhamRepertorios(dest, det.futuros);
  for (const x of det.repertorios) {
    const nomes = [...pessoasCulto(x.culto).keys()];
    const lista = [...nomes.flatMap(k => dest.porNome.get(k) || []), ...extras]
      .filter(d => !x.rep.por || d.email !== x.rep.por);
    manda(lista, textoRepertorio(x, app), 'repertorio');
  }
  for (const x of det.vespera) {
    for (const [k, v] of pessoasCulto(x.culto)) manda(dest.porNome.get(k) || [], textoVespera(x, v.funcoes.join(', '), app), 'vespera', tecladoConfirmar([x.culto]));
  }
  for (const p of det.pedidosNovos) manda(dest.lista.filter(d => temPerm(d, 'acessos')), textoPedido(p, app), 'pedido', tecladoPedido(p.id));
  return envios;
}

// ---------------------------------------------------------------------
// Botões (inline keyboard). callback_data tem no máximo 64 bytes.
// ---------------------------------------------------------------------
const cabe = s => new TextEncoder().encode(s).length <= 64;
export function tecladoConfirmar(cultos) {
  const lista = (cultos || []).filter(c => c && cabe('c1|' + c.id)).slice(0, 8);
  if (!lista.length) return null;
  if (lista.length === 1) return { inline_keyboard: [[{ text: '✅ Confirmo', callback_data: 'c1|' + lista[0].id }, { text: '❌ Não posso', callback_data: 'c0|' + lista[0].id }]] };
  return { inline_keyboard: lista.map(c => [{ text: '✅ ' + dataCurta(c.data), callback_data: 'c1|' + c.id }, { text: '❌ ' + dataCurta(c.data), callback_data: 'c0|' + c.id }]) };
}
export function tecladoPedido(email) {
  if (!cabe('pi|' + email)) return null;
  return { inline_keyboard: [[{ text: '🎸 Integrante', callback_data: 'pi|' + email }, { text: '👀 Consulta', callback_data: 'pc|' + email }], [{ text: '🚫 Recusar', callback_data: 'pr|' + email }]] };
}

// ---------------------------------------------------------------------
// Textos dos comandos
// ---------------------------------------------------------------------
export function textoAjuda(papel) {
  let t = '<b>Comandos</b>\n/proximos — seus próximos cultos\n/escala — próximos cultos com a banda\n/repertorio — repertório do próximo culto\n/confirmar — confirmar presença\n/musica nome — procurar no acervo (tom)\n/avisos — horários e prazos\n/parar — deixar de receber';
  if (papel === 'escalador' || papel === 'integrante') t += '\n\n<b>Gestor do App e líder de adoração do culto</b>\n/aviso 06/12 noite texto — mensagem para a banda\n/lembrar 06/12 noite — lembrete com horário e repertório\n/pendentes 06/12 noite — quem não confirmou (botão Cobrar)';
  if (papel === 'escalador') t += '\n\n<b>Só gestor do app</b>\n/aviso texto — mensagem para todos\n/trocar 06/12 noite Teclado Nome — muda a escala e avisa\n/rodar — verifica os avisos agora\n/backup — recebe o backup do app\n/conectados — quem já conectou o Telegram';
  if (papel === 'escalador' || papel === 'integrante') t += '\n\n<b>Líder de adoração:</b> para publicar o repertório, mande <b>/soberep</b> e cole a mensagem do WhatsApp (pode ser como você já manda para a banda):\n<code>/soberep\nSegue o repertório de amanhã:\n* Música [ E ]\n* Outra música [ D ]\nhttps://link-da-playlist</code>\nO robô mostra a data e o culto para você conferir (ou escolher) antes de publicar.';
  return t;
}
export function textoCultoCompleto(c, rep) {
  const linhas = [cabecalho(c)];
  if (horario(c)) linhas.push(horario(c));
  linhas.push('Líder de adoração: <b>' + h(vago(c.lider) ? 'a definir' : c.lider) + '</b>');
  for (const p of POS) { const v = (c.escala || {})[p]; if (v && String(v).trim()) linhas.push(h(p) + ': ' + (String(v).trim() === '-' ? '—' : h(v))); }
  linhas.push(rep && (rep.musicas || []).length ? '🎵 Repertório publicado (' + rep.musicas.length + ' músicas)' : '🎵 Repertório ainda não publicado');
  return linhas.join('\n');
}
export function textoEscalaProximos(futuros, reps, app, n = 3) {
  if (!futuros.length) return 'Ainda não há cultos na escala.';
  return futuros.slice(0, n).map(c => textoCultoCompleto(c, (reps || {})[c.id])).join('\n\n') + '\n\n' + link(app, 'agenda', 'Ver todos no app');
}
export function textoRepertorioDe(c, rep, app) {
  if (!c) return 'Não há cultos futuros na escala.';
  if (!rep || !(rep.musicas || []).length) return cabecalho(c) + (c.lider ? '\nLíder de adoração: ' + h(c.lider) : '') + '\n\nO repertório ainda não foi publicado.';
  return corta('🎵 ' + cabecalho(c) + (c.lider ? '\nLíder de adoração: ' + h(c.lider) : '') + '\n\n' + blocoRep(rep) + '\n\n' + link(app, 'ver-' + c.id, 'Ver no app'));
}
export function textoAvisos(cfg) {
  const sec = (t, a) => (a && a.length) ? '<b>' + t + '</b>\n' + a.map(x => '• ' + h(x)).join('\n') : '';
  const t = cfg ? [sec('Horários', cfg.horarios), sec('Prazos', cfg.prazos), sec('Equipe de apoio', cfg.apoio), sec('Recomendações', cfg.recs)].filter(Boolean).join('\n\n') : '';
  return corta(t || 'Ainda não há avisos cadastrados.');
}
export function buscarMusicas(acervo, termo) {
  const t = norm(termo);
  if (!t) return [];
  const palavras = t.split(' ');
  return (acervo || []).filter(m => { const n = norm(m.nome); return palavras.every(p => n.includes(p)); })
    .sort((a, b) => (norm(a.nome).startsWith(t) ? 0 : 1) - (norm(b.nome).startsWith(t) ? 0 : 1) || String(a.nome).localeCompare(String(b.nome))).slice(0, 10);
}
export function textoMusicas(lista, termo) {
  if (!termo) return 'Escreva o nome depois do comando. Ex.: <code>/musica bondade</code>';
  if (!lista.length) return 'Não achei "' + h(termo) + '" no acervo.';
  return '<b>Acervo: "' + h(termo) + '"</b>\n\n' + lista.map(m => '• ' + h(m.nome) + (m.tom ? ' — <b>' + h(m.tom) + '</b>' : '')
    + ([m.categoria, m.andamento].filter(Boolean).length ? ' · ' + h([m.categoria, m.andamento].filter(Boolean).join(', ')) : '')
    + ((m.lideres || []).length ? '\n   Líderes: ' + h(m.lideres.join(', ')) : '')).join('\n');
}

/** /teste: exemplos de cada aviso, com dados reais dos próximos cultos. */
export function textosTeste(d, futuros, reps, app) {
  const nomes = nomesDe(d);
  const c = futuros.find(x => chaveNoCulto(x, nomes)) || futuros[0];
  if (!c) return ['🧪 <b>TESTE</b>\n\nNão há cultos futuros na escala para montar os exemplos.'];
  const f = (pessoasCulto(c).get(chaveNoCulto(c, nomes)) || { funcoes: ['Teclado'] }).funcoes.join(', ');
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
