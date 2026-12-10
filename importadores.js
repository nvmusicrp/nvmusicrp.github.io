/* =====================================================================
   importadores.js — leitura de arquivos e textos para alimentar o app
   Funções puras (sem tela, sem banco). Todas devolvem objetos simples
   que o app.js mostra numa prévia antes de gravar.

   Formatos aceitos hoje:
   - Escala: PDF no formato da "ESCALA NOVEMBRO 2026 | NV MUSIC" ou
             planilha (modelo_escala.xlsx / .csv)
   - Repertórios: mensagens do WhatsApp (coladas ou exportadas em .txt)
                  ou planilha (modelo_repertorios.xlsx)
   - Músicas (acervo): planilha (modelo_musicas.xlsx) ou texto copiado do Excel
   Para incluir um formato novo, crie uma função aqui e chame-a em app.js.
   ===================================================================== */
(function(root){
'use strict';

const BANDA = ['Teclado','Guitarra','Violão','Baixo','Bateria'];
const VOCAL = ['Vocal 1','Vocal 2','Vocal 3'];
const POS = [...BANDA, ...VOCAL];
const MESES = ['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const MES3 = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const TIPO_PADRAO = {
  'Dom Manhã': {hora:'08:30', chegada:'07:00'},
  'Dom Noite': {hora:'18:30', chegada:'16:30'},
  'Quarta':    {hora:'19:30', chegada:'19:00'},
  'Especial':  {hora:'', chegada:''}
};

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
const slug = s => norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const pad = n => String(n).padStart(2,'0');
const iso = (y,m,d) => y+'-'+pad(m)+'-'+pad(d);
const SIGLAS = ['nv','dm','libras','tv'];
const PARTICULAS = ['de','da','do','das','dos','e','di','du'];

/** "MARIA SOUZA" -> "Maria Souza"; mantém "-" (função sem ninguém). */
function nomeProprio(s){
  s = String(s ?? '').replace(/\s+/g,' ').trim();
  if(!s || s === '-' || s === '–') return s ? '-' : '';
  if(s !== s.toUpperCase()) return s;                 // já está em caixa mista: respeita
  return s.toLowerCase().split(' ').map((w,i)=> i>0 && PARTICULAS.includes(w) ? w : w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
}
function capitalizar(s){ s = String(s||'').trim().toLowerCase(); return s ? s.charAt(0).toUpperCase()+s.slice(1) : s; }

/** Descobre o tipo de culto a partir de um título livre. */
function tipoDe(titulo){
  const t = norm(titulo);
  if(/manha/.test(t)) return {tipo:'Dom Manhã', extra:''};
  if(/noite/.test(t)) return {tipo:'Dom Noite', extra:''};
  if(/quarta/.test(t)) return {tipo:'Quarta', extra:''};
  return {tipo:'Especial', extra: capitalizarTitulo(titulo)};
}
function capitalizarTitulo(s){
  s = String(s||'').replace(/\*/g,'').trim();
  if(s !== s.toUpperCase()) return s;
  return s.toLowerCase().split(' ').map((w,i)=> SIGLAS.includes(w) ? w.toUpperCase() : i>0 && PARTICULAS.includes(w) ? w : w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
}
function idCulto(data, tipo, extra){
  const base = tipo==='Dom Manhã' ? 'manha' : tipo==='Dom Noite' ? 'noite' : tipo==='Quarta' ? 'quarta' : (slug(extra).slice(0,40) || 'especial');
  return 'c'+data+'-'+base;
}
function mesDe(palavra){
  const p = norm(palavra).replace(/[^a-z]/g,'');
  let i = MESES.indexOf(p); if(i >= 0) return i+1;
  i = MES3.indexOf(p.slice(0,3)); return i >= 0 ? i+1 : 0;
}

/* ---------------------------------------------------------------------
   ESCALA EM PDF
   Recebe o texto do PDF já separado em linhas (pdfParaLinhas faz isso
   a partir do pdf.js). Reconhece blocos assim:
     DOMINGO MANHÃ - 01 NOVEMBRO - CEIA
     LÍDER – MARIA SOUZA
     TECLADO - VOCAL 1 ANDRESSA STORTI
     GUITARRA PEDRO BORGES VOCAL 2 REGINA TAYLOR
--------------------------------------------------------------------- */
/** pages: [{width, items:[{str, x, y}]}]  (y do pdf.js cresce para cima) */
function pdfParaLinhas(pages){
  const linhas = [];
  for(const pg of pages){
    const meio = pg.width / 2;
    for(const col of [0,1]){
      const its = pg.items.filter(it => it.str.trim() && (col === 0 ? it.x < meio : it.x >= meio));
      const grupos = [];
      for(const it of its.sort((a,b)=>b.y-a.y || a.x-b.x)){
        const g = grupos.find(g => Math.abs(g.y - it.y) < 3);
        if(g) g.items.push(it); else grupos.push({y:it.y, items:[it]});
      }
      // Word às vezes desenha o nome alguns pontos acima/abaixo do rótulo (TECLADO, VOCAL 1...):
      // junta esses "órfãos" à linha de função mais próxima
      const RE_ROT = /^(TECLADO|GUITARRA|VIOL[AÃ]O|BAIXO|BATERIA|VOCAL)$/i;
      const temRot = g => g.items.some(i => RE_ROT.test(i.str.trim()));
      for(const g of grupos.slice()){
        if(temRot(g) || g.items.some(i => /[–—-]|\d{2}/.test(i.str) && !/^x+$/i.test(i.str.trim()))) continue;
        const alvo = grupos.filter(o => o !== g && temRot(o) && Math.abs(o.y - g.y) <= 7).sort((a,b)=>Math.abs(a.y-g.y)-Math.abs(b.y-g.y))[0];
        if(alvo){ alvo.items.push(...g.items); grupos.splice(grupos.indexOf(g), 1); }
      }
      for(const g of grupos.sort((a,b)=>b.y-a.y)) linhas.push(g.items.sort((a,b)=>a.x-b.x).map(i=>i.str.trim()).join(' ').replace(/\s+/g,' '));
    }
  }
  return linhas;
}

function lerEscalaLinhas(linhas, opcoes){
  opcoes = opcoes || {};
  let ano = opcoes.ano || new Date().getFullYear();
  const cultos = [], ignoradas = [];
  let atual = null;
  const RE_CAB = /^(.+?)\s*[–—-]\s*(\d{1,2})\s*(?:de\s+)?([A-Za-zÀ-ÿ]+)(?:\s*[–—-]\s*(.+))?$/i;
  const valor = v => { v = String(v||'').trim(); if(!v) return ''; if(/^[–—-]+$/.test(v)) return '-'; if(/^x+$/i.test(v)) return '-'; return nomeProprio(v); };   // XX = função sem gente do ministério
  const RE_POS = /(TECLADO|GUITARRA|VIOL[AÃ]O|BAIXO|BATERIA|VOCAL\s*\d)/gi;
  for(let raw of linhas){
    const l = String(raw||'').replace(/\s+/g,' ').trim();
    if(!l) continue;
    const mAno = l.match(/ESCALA\s+([A-Za-zÇç]+)\s+(\d{4})/i);
    if(mAno){ ano = +mAno[2]; continue; }
    const n = norm(l);
    if(/^banda\s*vocal$/.test(n) || n === 'banda' || n === 'vocal') continue;
    const mLid = l.match(/^L[IÍ]DER\s*[–—:-]?\s*(.+)$/i);
    if(atual && /^L[IÍ]DER\s*[–—:-]*$/i.test(l)) continue;   // líder ainda não definido
    if(mLid && atual){ atual.lider = valor(mLid[1]); continue; }
    const mCab = l.match(RE_CAB);
    if(mCab && mesDe(mCab[3]) && !/^(teclado|guitarra|violao|baixo|bateria|vocal)/.test(n)){
      const mes = mesDe(mCab[3]);
      const {tipo, extra} = tipoDe(mCab[1]);
      const data = iso(ano, mes, +mCab[2]);
      const destaque = mCab[4] ? capitalizarTitulo(mCab[4]) : '';
      const ex = tipo === 'Especial' ? extra : destaque;
      atual = {id:idCulto(data, tipo, ex), tipo, extra:ex, data, hora:TIPO_PADRAO[tipo].hora, chegada:TIPO_PADRAO[tipo].chegada, lider:'', escala:Object.fromEntries(POS.map(p=>[p,'']))};
      cultos.push(atual); continue;
    }
    // linha de destaque logo após o cabeçalho (ex.: MUSICAL DE NATAL / BANDA DEFINIDA)
    if(atual && !atual._pos && !atual._dest && !RE_POS.test(l) && !/^(horarios|envio|sobre|recomenda)/.test(n)){
      RE_POS.lastIndex = 0;
      const d = capitalizarTitulo(l.replace(/^especial\s*[–—-]\s*/i,''));
      atual.extra = atual.extra ? atual.extra + ' · ' + d : d; atual._dest = true; continue;
    }
    RE_POS.lastIndex = 0;
    if(atual && RE_POS.test(l)){
      RE_POS.lastIndex = 0;
      const partes = l.split(RE_POS).map(x=>x.trim());
      // partes: ['', 'TECLADO', 'nome', 'VOCAL 1', 'nome', ...]
      for(let i = 1; i < partes.length; i += 2){
        const chave = partes[i].toUpperCase().replace(/\s+/g,' ');
        const pos = chave.startsWith('VOCAL') ? 'Vocal '+chave.replace(/\D/g,'') : POS.find(p=>norm(p)===norm(chave));
        if(pos && POS.includes(pos)) atual.escala[pos] = valor(partes[i+1] || '');
      }
      atual._pos = true;
      continue;
    }
    RE_POS.lastIndex = 0;
    ignoradas.push(l);
  }
  for(const c of cultos){ delete c._pos; delete c._dest; }
  const extras = lerAvisosDoPdf(ignoradas);
  for(const c of cultos){ const h = extras.horas[c.tipo]; if(h){ if(h.hora) c.hora = h.hora; if(h.chegada) c.chegada = h.chegada; } }
  return {cultos, ignoradas, avisos:extras.avisos};
}

/** Lê a parte de texto do PDF (HORÁRIOS, SOBRE ENVIO DO REPERTÓRIO, RECOMENDAÇÕES). */
function lerAvisosDoPdf(linhas){
  const horas = {}, avisos = {horarios:[], prazos:[], apoio:[], recs:[]};
  let secao = '', ultimoTipo = '', emApoio = false;
  const hhmm = s => { const m = String(s).match(/(\d{1,2})\s*h\s*(\d{2})?/i); return m ? pad(+m[1])+':'+pad(m[2]?+m[2]:0) : ''; };
  const limpa = s => s.replace(/^[•●o\-\*·]\s+/,'').replace(/^\*/,'').trim();
  for(const l of linhas){
    const n = norm(l);
    if(/^horarios:?$/.test(n)){ secao = 'h'; continue; }
    if(/^(sobre )?envio/.test(n)){ secao = 'p'; emApoio = false; continue; }
    if(/^recomendacoes/.test(n)){ secao = 'r'; continue; }
    if(secao === 'h'){
      const t = /manha/.test(n) ? 'Dom Manhã' : /noite/.test(n) ? 'Dom Noite' : /quarta/.test(n) ? 'Quarta' : '';
      if(t && /\d\s*h/.test(n)){ ultimoTipo = t; horas[t] = {hora:hhmm(l.split(':').slice(1).join(':')), chegada:''}; avisos.horarios.push(capitalizar(limpa(l)).replace(/(\d)h(\d{2})/g,'$1h$2')); continue; }
      if(/chegada|sound|passagem/.test(n) && ultimoTipo){ horas[ultimoTipo].chegada = hhmm(l.split(/[–—-]/).pop()); avisos.horarios[avisos.horarios.length-1] += ' · chegada para passagem de som '+hhmm(l.split(/[–—-]/).pop()).replace(':','h'); continue; }
    }
    if(secao === 'p'){
      if(/encaminhar|tambem para/.test(n)){ emApoio = true; continue; }
      if(emApoio && /^o\s/.test(l.trim())){ avisos.apoio.push(limpa(l).replace(/^([^:]+):/, (m,a)=>capitalizarTitulo(a).replace(/^Libras/,'LIBRAS')+':')); continue; }
      if(/^[•●]/.test(l.trim())) emApoio = false;
      avisos.prazos.push(limpa(l));
      continue;
    }
    if(secao === 'r'){ avisos.recs.push(limpa(l)); continue; }
  }
  return {horas, avisos};
}

/* ---------------------------------------------------------------------
   PLANILHAS — utilitários
--------------------------------------------------------------------- */
/** Converte célula de data (Date, número do Excel, "dd/mm/aaaa", "aaaa-mm-dd") em "aaaa-mm-dd". */
function dataDe(v, anoPadrao){
  if(v == null || v === '') return '';
  if(v instanceof Date && !isNaN(v)) return iso(v.getFullYear(), v.getMonth()+1, v.getDate());
  if(typeof v === 'number' && v > 20000 && v < 80000){ const d = new Date(Math.round((v - 25569) * 86400000)); return iso(d.getUTCFullYear(), d.getUTCMonth()+1, d.getUTCDate()); }
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if(m) return iso(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?$/);
  if(m){ let y = m[3] ? +m[3] : (anoPadrao || new Date().getFullYear()); if(y < 100) y += 2000; return iso(y, +m[2], +m[1]); }
  m = s.match(/^(\d{1,2})[\s\-\/]*(?:de\s+)?([A-Za-zÀ-ÿ]+)\.?[\s\-\/]*(?:de\s+)?(\d{2,4})?$/);
  if(m && mesDe(m[2])){ let y = m[3] ? +m[3] : (anoPadrao || new Date().getFullYear()); if(y < 100) y += 2000; return iso(y, mesDe(m[2]), +m[1]); }
  return '';
}
/** Converte horário (Date, fração do Excel, "18:30", "18h30", "8h") em "HH:MM". */
function horaDe(v){
  if(v == null || v === '') return '';
  if(v instanceof Date && !isNaN(v)) return pad(v.getHours())+':'+pad(v.getMinutes());
  if(typeof v === 'number' && v >= 0 && v < 1){ const min = Math.round(v*1440); return pad(Math.floor(min/60))+':'+pad(min%60); }
  const m = String(v).trim().match(/^(\d{1,2})\s*[:hH]\s*(\d{2})?/);
  return m ? pad(+m[1])+':'+pad(m[2] ? +m[2] : 0) : '';
}
function mapaCabecalho(cab, regras){
  const idx = {};
  cab.map(norm).forEach((h,i)=>{ for(const [k,re] of regras) if(idx[k] === undefined && re.test(h)){ idx[k] = i; break; } });
  return idx;
}
const celula = (r, i) => i === undefined ? '' : (r[i] == null ? '' : r[i]);
const texto = v => String(v == null ? '' : v).trim();

/* ---------------------------------------------------------------------
   ESCALA EM PLANILHA (modelo_escala.xlsx)
   Colunas: Data | Culto | Destaque | Horário | Chegada | Líder | Teclado |
            Guitarra | Violão | Baixo | Bateria | Vocal 1 | Vocal 2 | Vocal 3
--------------------------------------------------------------------- */
function lerEscalaPlanilha(linhas, opcoes){
  opcoes = opcoes || {};
  const i0 = linhas.findIndex(r => r.some(c => /^data$/.test(norm(c))));
  if(i0 < 0) return {cultos:[], ignoradas:['Não encontrei a coluna "Data" no cabeçalho.']};
  const regras = [['data',/^data$/],['culto',/^(culto|tipo|evento)/],['destaque',/destaque|observ|extra/],['chegada',/chegada|passagem|sound/],['hora',/^(hora|horario|inicio)/],['lider',/^lider/],
    ...POS.map(p=>[p, new RegExp('^'+norm(p).replace(' ','\\s*')+'$')])];
  const idx = mapaCabecalho(linhas[i0], regras);
  const cultos = [], ignoradas = [];
  for(const r of linhas.slice(i0+1)){
    if(!r.some(c => texto(c))) continue;
    const data = dataDe(celula(r, idx.data), opcoes.ano);
    if(!data){ ignoradas.push(r.map(texto).filter(Boolean).join(' | ')); continue; }
    const tit = texto(celula(r, idx.culto));
    let {tipo, extra} = tipoDe(tit || 'Especial');
    const destaque = capitalizarTitulo(texto(celula(r, idx.destaque)));
    if(tipo !== 'Especial') extra = destaque; else if((!tit || /^(especial|evento)$/.test(norm(tit))) && destaque) extra = destaque;
    const escala = Object.fromEntries(POS.map(p=>[p, nomeProprio(texto(celula(r, idx[p])))]));
    cultos.push({id:idCulto(data, tipo, extra), tipo, extra, data,
      hora: horaDe(celula(r, idx.hora)) || TIPO_PADRAO[tipo].hora, chegada: horaDe(celula(r, idx.chegada)) || TIPO_PADRAO[tipo].chegada,
      lider: nomeProprio(texto(celula(r, idx.lider))), escala});
  }
  return {cultos, ignoradas};
}

/* ---------------------------------------------------------------------
   REPERTÓRIOS — mensagens do WhatsApp
   Aceita: texto colado (uma ou várias mensagens) ou o arquivo .txt de
   "Exportar conversa" (Android: "29/11/2026 10:15 - Nome: ..." ;
   iPhone: "[29/11/26, 10:15:32] Nome: ...").
--------------------------------------------------------------------- */
// Início de item: "1." "2)" ou marcador "*", "•", "-", "·", "▪" (como vem do WhatsApp)
const ITEM = '(?:\\d+\\s*[.)\\-–]\\s*|[•·▪►]\\s*|[*\\-–]\\s+)';   // "*" e "-" precisam de espaço (senão é negrito/hífen)
const RE_MUSICA_TOM = new RegExp('^'+ITEM+'(.+?)\\s*[-–—:]\\s*([A-G][#b♯♭]?m?[^\\s]*)\\s*$');
const RE_MUSICA_TOM_COLCH = new RegExp('^'+ITEM+'(.+?)\\s*[\\[(]\\s*([A-G][#b♯♭]?m?[^\\s\\])]*)\\s*[\\])]\\s*$');   // "Nome [ E ]" ou "Nome (Am)"
const RE_MUSICA = new RegExp('^'+ITEM+'(.+)$');
const TOM = '[A-G](?:#|b|♯|♭)?(?:m|maj7|m7|7|9|sus\\d?|add9)?(?:\\/[A-G](?:#|b|♯|♭)?)?';
const RE_MUSICA_TOM_EXTRA = new RegExp('^'+ITEM+'(.+?)\\s*[-–—:]\\s*('+TOM+')(?=\\s|$)\\s+(.+)$');   // "Nome: G com VS" (texto depois do tom vira obs)
const INVISIVEIS = /[\u200B-\u200F\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g;
function lerMusicasDeLinha(l){
  l = String(l||'').replace(INVISIVEIS,'').trim();
  if(/^[*_~]+[^*_~]+[*_~]+$/.test(l)) return null;   // *Título em negrito* (seção, não música)
  l = l.replace(/[*_]([A-G][#b♯♭]?m?[^\s*_]*)[*_]/g, '$1');   // tom em negrito: *G*
  const x = l.match(RE_MUSICA_TOM_EXTRA);
  if(x && !l.match(RE_MUSICA_TOM)) return {nome:x[1].replace(/\*/g,'').trim(), tom:x[2].replace('♯','#').replace('♭','b'), link:'', obs:x[3].replace(/[*_]/g,'').trim()};
  let m = l.match(RE_MUSICA_TOM_COLCH) || l.match(RE_MUSICA_TOM);
  // Sem número nem marcador (o Telegram tira a numeração ao colar): "Nome: G", "Nome - Am", "Nome [E]", "Nome: G com VS"
  if(!m && !RE_MUSICA.test(l) && !/https?:|repert[oó]rio/i.test(l) && !/^(tom|tonalidade|culto|data|dia|hora|hor[áa]rio|l[íi]der|ministro|ministra|banda|vocal|teclado|guitarra|viol[ãa]o|baixo|bateria)\s*[-–—:]/i.test(l)){
    // o nome pode ter o artista entre parênteses: "Nada é Impossível (Planet Shakers) – C"
    const s1 = l.match(new RegExp('^([^\\[\\]:]{2,90}?)\\s*[-–—:]\\s*('+TOM+')\\s*$')) || l.match(new RegExp('^([^\\[\\]():]{2,60}?)\\s*[\\[(]\\s*('+TOM+')\\s*[\\])]\\s*$'));
    if(s1) return {nome:s1[1].replace(/\*/g,'').trim(), tom:s1[2].replace('♯','#').replace('♭','b'), link:''};
    const s2 = l.match(new RegExp('^([^\\[\\]:]{2,90}?)\\s*[-–—:]\\s*('+TOM+')\\s+([^\\d]{1,12})$'));
    if(s2) return {nome:s2[1].replace(/\*/g,'').trim(), tom:s2[2].replace('♯','#').replace('♭','b'), link:'', obs:s2[3].replace(/[*_]/g,'').trim()};
    return null;
  }
  if(m) return {nome:m[1].replace(/\*/g,'').trim(), tom:m[2].replace('♯','#').replace('♭','b'), link:''};
  m = l.match(RE_MUSICA);
  return m && m[1].replace(/[*_~\s]/g,'') ? {nome:m[1].replace(/\*/g,'').trim(), tom:'', link:''} : null;
}
function lerWhatsApp(txt){
  const RE_AND = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4}),?\s+(\d{1,2}:\d{2})\s*-\s*([^:]{1,60}):\s?(.*)$/;
  const RE_IOS = /^\[(\d{1,2})\/(\d{1,2})\/(\d{2,4}),?\s+(\d{1,2}:\d{2})(?::\d{2})?\]\s*([^:]{1,60}):\s?(.*)$/;
  const msgs = [];
  let cur = null;
  for(let raw of String(txt||'').replace(INVISIVEIS,'').split(/\r?\n/)){
    const m = raw.match(RE_AND) || raw.match(RE_IOS);
    if(m){ let y = +m[3]; if(y < 100) y += 2000; cur = {data:iso(y, +m[2], +m[1]), remetente:m[5].trim(), linhas:[m[6]]}; msgs.push(cur); }
    else { if(!cur){ cur = {data:'', remetente:'', linhas:[]}; msgs.push(cur); } cur.linhas.push(raw); }
  }
  const reps = [];
  for(const msg of msgs){
    let bloco = null, linkAntes = '';
    for(const raw of msg.linhas){
      const l = raw.trim();
      if(!bloco){ const u = l.match(/https?:\/\/\S+/i); if(u && /youtu|spotify|deezer|playlist/i.test(u[0])) linkAntes = u[0]; }
      if(/repert[oó]rio/i.test(l) && !RE_MUSICA.test(l) && (!bloco || !bloco.musicas.length || /^[^\p{L}]*repert[oó]rio/iu.test(l))){
        bloco = {titulo:l.replace(/\*/g,'').replace(/^.*?repert[oó]rio\s*(d[eoa]s?\s+)?/i,'').replace(/[:\-–]+$/,'').trim(), data:'', musicas:[], playlist:'', obs:[], secao:'', remetente:msg.remetente, dataMensagem:msg.data};
        if(linkAntes){ bloco.playlist = linkAntes; linkAntes = ''; }
        reps.push(bloco); continue;
      }
      if(!bloco || !l) continue;
      const url = l.match(/https?:\/\/\S+/i);
      if(url && !RE_MUSICA.test(l)){ if(!bloco.playlist) bloco.playlist = url[0]; continue; }
      if(!bloco.data && !bloco.musicas.length){ const d = dataDe(l.replace(/\*/g,''), msg.data ? +msg.data.slice(0,4) : undefined); if(d){ bloco.data = d; continue; } }
      const mus = lerMusicasDeLinha(l);
      if(mus){ if(bloco.secao){ mus.obs = bloco.secao; bloco.obs.push(bloco.secao+': '+mus.nome); bloco.secao = ''; } bloco.musicas.push(mus); continue; }
      // títulos de seção ("🤍 *Oferta (instrumental)*") e recados ("Passagem de som às 19h", tema do culto)
      {
        const limpo = l.replace(/[*_~]/g,'').replace(/^[^\p{L}\d(]+/u,'').replace(/^\((.*)\)$/,'$1').replace(/\s+/g,' ').replace(/\(\s+/g,'(').replace(/\s+\)/g,')').trim();
        if(!limpo || /^playlist:?$/i.test(limpo) || /^(at[ée] (l[áa]|mais|domingo|quarta)|abra[çc]os?|deus (te |vos )?aben[çc]oe|am[ée]m|bjs?|beijos?|obrigad[oa])[\s!.🙏]*$/iu.test(limpo)) continue;
        if(bloco.secao){ bloco.obs.push(bloco.secao); bloco.secao = ''; }   // seção sem música depois: era só recado
        if(bloco.musicas.length && /^[*_~]/.test(l.replace(/^[^\p{L}\d*_~(]+/u,'')) && limpo.length <= 40) bloco.secao = limpo; else bloco.obs.push(limpo);
      }
    }
  }
  for(const b of reps) if(b.secao){ b.obs.push(b.secao); b.secao = ''; }
  return reps.filter(r => r.musicas.length).map(r => {
    // "repertório de amanhã" / "de hoje": a data vem do dia em que a mensagem foi mandada
    const RE_REL = /(^|[^\p{L}])(amanh[ãa]|hoje)(?![\p{L}])/iu;
    const mr = RE_REL.exec(r.titulo), rel = mr ? (/^amanh/i.test(mr[2]) ? 1 : 0) : null;
    const t = tipoDe(r.titulo.replace(new RegExp(RE_REL.source,'giu'),'$1').trim() || 'Culto');
    if(rel !== null && !r.data && r.dataMensagem){ const d = new Date(r.dataMensagem+'T12:00'); d.setDate(d.getDate()+rel); r.data = iso(d.getFullYear(), d.getMonth()+1, d.getDate()); }
    // data escrita na própria linha do título: "Repertório – Culto Noite – 13-dez-26" ou "Repertório 13/12"
    if(!r.data){ const dm = String(r.titulo||'').match(/(\d{1,2}[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?|\d{1,2}[\s\-\/]*(?:de\s+)?[A-Za-zÀ-ÿ]{3,}\.?(?:[\s\-\/]*(?:de\s+)?\d{2,4})?)/);
      const dd = dm && dataDe(dm[1].trim(), r.dataMensagem ? +r.dataMensagem.slice(0,4) : undefined); if(dd) r.data = dd; }
    // sem data na mensagem: usa o próximo dia do tipo de culto a partir da data da mensagem
    let data = r.data, dataExplicita = !!r.data;
    if(!data && r.dataMensagem){
      const d = new Date(r.dataMensagem+'T12:00'), alvo = t.tipo==='Quarta' ? 3 : (t.tipo==='Dom Manhã'||t.tipo==='Dom Noite') ? 0 : null;
      if(alvo !== null) while(d.getDay() !== alvo) d.setDate(d.getDate()+1);
      data = iso(d.getFullYear(), d.getMonth()+1, d.getDate());
    }
    const {secao, ...resto} = r;
    return {...resto, obs:r.obs.join('\n'), relativo:rel, tipo:t.tipo, extra:t.extra, data:data||r.data, dataExplicita:dataExplicita||!!r.data};
  });
}

/* ---------------------------------------------------------------------
   REPERTÓRIOS EM PLANILHA (modelo_repertorios.xlsx)
   Colunas: Data | Culto | Líder | Ordem | Música | Tom | Link | Playlist
   Uma linha por música; as linhas do mesmo culto são agrupadas.
--------------------------------------------------------------------- */
function lerRepertoriosPlanilha(linhas, opcoes){
  opcoes = opcoes || {};
  const i0 = linhas.findIndex(r => r.some(c => /^data$/.test(norm(c))));
  if(i0 < 0) return {repertorios:[], ignoradas:['Não encontrei a coluna "Data" no cabeçalho.']};
  const idx = mapaCabecalho(linhas[i0], [['data',/^data$/],['culto',/^(culto|tipo|evento)/],['lider',/^lider/],['ordem',/^(ordem|n|no|numero|#)$/],['musica',/^(musica|nome|titulo|cancao)/],['tom',/^tom/],['link',/^(link|video|referencia)/],['playlist',/playlist/]]);
  const grupos = new Map(), ignoradas = [];
  for(const r of linhas.slice(i0+1)){
    if(!r.some(c => texto(c))) continue;
    const data = dataDe(celula(r, idx.data), opcoes.ano), nome = texto(celula(r, idx.musica));
    if(!data || !nome){ ignoradas.push(r.map(texto).filter(Boolean).join(' | ')); continue; }
    const t = tipoDe(texto(celula(r, idx.culto)) || 'Especial');
    const k = data+'|'+t.tipo+'|'+t.extra;
    const g = grupos.get(k) || {data, tipo:t.tipo, extra:t.extra, titulo:texto(celula(r, idx.culto)), lider:'', musicas:[], playlist:''};
    if(!g.lider) g.lider = nomeProprio(texto(celula(r, idx.lider)));
    if(!g.playlist) g.playlist = texto(celula(r, idx.playlist));
    g.musicas.push({nome, tom:texto(celula(r, idx.tom)).replace(/\s+/g,''), link:texto(celula(r, idx.link)), ordem:+texto(celula(r, idx.ordem)) || g.musicas.length+1});
    grupos.set(k, g);
  }
  const repertorios = [...grupos.values()].map(g => ({...g, musicas:g.musicas.sort((a,b)=>a.ordem-b.ordem).map(({ordem, ...m})=>m)}));
  return {repertorios, ignoradas};
}

/* ---------------------------------------------------------------------
   ACERVO DE MÚSICAS (planilha da igreja / modelo_musicas.xlsx / texto)
   Reconhece: Título/Música, Artista, Tom, Andamento, Idade, Classe, Tema,
   Link, Cifra, Observações e colunas de líderes marcadas com "x".
--------------------------------------------------------------------- */
function textoParaLinhas(txt){
  const ls = String(txt||'').split(/\r?\n/).filter(l=>l.trim());
  if(!ls.length) return [];
  const f = ls[0], sep = f.includes('\t') ? '\t' : (f.split(';').length > f.split(',').length ? ';' : ',');
  return ls.map(l => l.split(sep).map(c => c.trim().replace(/^"(.*)"$/,'$1').trim()));
}
function lerAcervo(linhas){
  if(!linhas.length) return {musicas:[], colunas:[]};
  const REGRAS = [['cifra',/cifra/],['artista',/artista|cantor|banda|interprete|versao/],['nome',/musica|nome|titulo|cancao/],['tom',/^tom|tonalidade|^key/],['link',/link|youtube|video|refer|url/],['andamento',/andamento|ritmo|velocidade/],['idade',/idade|epoca/],['tema',/^tema/],['categoria',/categ|classe|tipo|estilo|momento|genero/],['obs',/^obs/],['num',/^(n|no|nº|n°|num|numero|#)$/]];
  let i0 = linhas.findIndex(r => r.some(c => /^(titulo|musica|nome|nome da musica)$/.test(norm(c))));
  let idx = {}, cab = null;
  if(i0 >= 0){ cab = linhas[i0]; idx = mapaCabecalho(cab, REGRAS); }
  else { i0 = -1; idx = {nome:0, artista:1, tom:2}; }
  const dados = linhas.slice(i0+1);
  const usadas = Object.values(idx), colLider = [];
  if(cab) cab.forEach((h,i)=>{ if(usadas.includes(i) || !texto(h)) return; const v = dados.map(r=>texto(r[i])).filter(Boolean); if(v.length && v.every(x=>/^(x|sim|s|✓|ok)$/i.test(x))) colLider.push(i); });
  // primeira coluna numérica sem cabeçalho (ex.: número da música)
  const musicas = dados.map(r => {
    const o = {}; for(const k in idx) o[k] = texto(r[idx[k]]);
    if(colLider.length) o.lideres = colLider.filter(i=>texto(r[i])).map(i=>texto(cab[i]));
    o.tom = /^[A-G][#b]?m?\.?$/.test(o.tom||'') ? o.tom.replace('.','') : '';
    o.idade = (o.idade||'').replace(/mais ou menos/i,'Mais ou menos');
    if(o.num) o.num = +o.num || 0;
    return o;
  }).filter(o => o.nome && o.nome !== '-');
  return {musicas, colunas:Object.keys(idx).concat(colLider.length?['lideres']:[])};
}

const API = {POS, BANDA, VOCAL, TIPO_PADRAO, norm, slug, nomeProprio, tipoDe, idCulto, dataDe, horaDe,
  pdfParaLinhas, lerEscalaLinhas, lerEscalaPlanilha, lerWhatsApp, lerMusicasDeLinha, lerRepertoriosPlanilha, textoParaLinhas, lerAcervo};
if(typeof module !== 'undefined' && module.exports) module.exports = API; else root.Importadores = API;
})(typeof window !== 'undefined' ? window : globalThis);
