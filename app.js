{

/* =====================================================================
   app.js — Escala e Repertório
   Estrutura (leia CLAUDE.md antes de alterar):
   - Dados: Firestore (Firebase) ou, sem config.js preenchido, um banco
     local de demonstração com a MESMA interface (LocalDB, abaixo).
   - Perfis: escalador / integrante / consulta (coleção "membros").
   - Telas: funções view*() que devolvem HTML; render() escolhe pela rota (#hash).
   - Importação: importadores.js (funções puras) + telas #importar.
   Ao mudar algo: suba APP_VERSION, registre em NOVIDADES e em version.json.
   ===================================================================== */
const APP_VERSION = '2.17.5';
const SCHEMA_VERSION = 1;          // estrutura dos dados; ao mudar, crie uma migração em MIGRACOES
const NOVIDADES = [
  {versao:'2.17.5', data:'2026-12-10', itens:['Repertório: entende o nome do artista entre parênteses e a data na linha do título (ex.: "Culto Noite – 13-dez-26")']},
  {versao:'2.17.4', data:'2026-12-08', itens:['Botões do app com o mesmo formato, mais finos e com cantos menos arredondados']},
  {versao:'2.17.3', data:'2026-12-08', itens:['Gestão: seletor "Funções no culto / Acesso ao app" mais claro, sem emojis']},
  {versao:'2.17.2', data:'2026-12-08', itens:['Gestão: "Permissões no app" agora se chama "Acesso ao app", com ícones para diferenciar de "Funções no culto"']},
  {versao:'2.17.1', data:'2026-12-08', itens:['Gestão mais limpa: a lista de pessoas só aparece ao buscar um nome ou marcar "Mostrar todos"','Funções no culto: foto de cada pessoa, e toque nela para trocar','A foto aparece mesmo quando a pessoa está com outro nome (apelido)']},
  {versao:'2.17.0', data:'2026-12-08', itens:['A aba Líderes entrou na aba Membros: filtro "Líderes" e, na página do líder, os repertórios e tons dele','Cadastro de pessoa só por "+ Novo membro" na Gestão']},
  {versao:'2.16.1', data:'2026-12-08', itens:['Gestão: "+ Novo membro" do tamanho dos outros botões, botões OK alinhados e lista sem contagem de escalas']},
  {versao:'2.16.0', data:'2026-12-08', itens:['Gestão: "+ Novo membro" para incluir vocalista, instrumentista ou líder de adoração que ainda não está na escala','E-mail e perfil no app são opcionais']},
  {versao:'2.15.6', data:'2026-12-08', itens:['Funções no culto: botão OK em cada pessoa para salvar só ela','"Salvar alterações" fica parado acima de "Incluir outra pessoa"']},
  {versao:'2.15.5', data:'2026-12-08', itens:['Repertório: botão "Remover repertório" para desfazer um repertório publicado no culto errado']},
  {versao:'2.15.4', data:'2026-12-08', itens:['Repertório colado no Telegram sem numeração ("Música: G") agora é reconhecido']},
  {versao:'2.15.3', data:'2026-12-08', itens:['Leitura do repertório do WhatsApp ainda mais flexível: tom em negrito (*G*), playlist antes do texto, tema do culto e recados viram observações']},
  {versao:'2.15.2', data:'2026-12-08', itens:['Repertório pelo Telegram: /soberep e cole a mensagem do WhatsApp; o robô confirma a data e o culto antes de publicar','A leitura entende marcadores (*, •), tom entre colchetes [E], momentos como Oferta e recados como a passagem de som']},
  {versao:'2.15.1', data:'2026-12-07', itens:['Gestão: mostra claramente quem conectou o Telegram e quem ainda não']},
  {versao:'2.15.0', data:'2026-12-05', itens:['Funções no culto: cada lista mostra só quem tem aquela função, já marcado conforme a escala','Outras pessoas ficam em "Incluir outra pessoa"','O app confere com a escala toda vez que o gestor abre']},
  {versao:'2.14.4', data:'2026-12-05', itens:['Instrumentistas que ficaram marcados como Vocal por engano saem do Vocal (sem opções de naipe)']},
  {versao:'2.14.3', data:'2026-12-05', itens:['Atualizações chegam na hora: o botão Atualizar busca a versão nova direto do servidor']},
  {versao:'2.14.2', data:'2026-12-05', itens:['Quem ficou marcado como Vocal e Instrumentista ao mesmo tempo volta a ter só o que a escala mostra']},
  {versao:'2.14.1', data:'2026-12-05', itens:['Instrumentistas já vêm marcados com os instrumentos que tocaram na escala, mesmo quem também canta']},
  {versao:'2.14.0', data:'2026-12-05', itens:['Funções no culto preenchidas pela escala: quem cantou é Vocal, quem tocou é Instrumentista (com os instrumentos que tocou) e quem liderou é Líder de adoração','O que o gestor já marcou não é alterado']},
  {versao:'2.13.1', data:'2026-12-05', itens:['Funções no culto: naipes só aparecem para quem está marcado como Vocal, e instrumentos só para quem está marcado como Instrumentista','Quem já tem a função aparece primeiro na lista']},
  {versao:'2.13.0', data:'2026-12-05', itens:['Funções no culto: Líder de adoração, Vocal e Instrumentista','Instrumentista escolhe um ou mais instrumentos; vocalista, um ou mais naipes']},
  {versao:'2.12.0', data:'2026-12-03', itens:['Permissões no app: o gestor pode dar a um integrante uma ou mais permissões extras: montar a escala, gerenciar músicas, gerenciar acessos e editar avisos','O robô do Telegram respeita as mesmas permissões']},
  {versao:'2.11.0', data:'2026-12-03', itens:['Gestão separada em "Funções no culto" e "Permissões no app"','Funções no culto: escolha a função e marque várias pessoas de uma vez (com naipe para Vocal)']},
  {versao:'2.10.3', data:'2026-12-03', itens:['Funções das pessoas: só valem as que o gestor definiu na Gestão (nada vem automático da escala)']},
  {versao:'2.10.2', data:'2026-12-02', itens:['Planilhas modelo com nomes fictícios (privacidade da equipe)']},
  {versao:'2.10.1', data:'2026-12-02', itens:['O perfil "Escalador" agora se chama "Gestor do App" (no app e no robô do Telegram)']},
  {versao:'2.10.0', data:'2026-12-02', itens:['Gestão: para quem é Vocal, escolha o naipe (Soprano, Contralto, Tenor ou Barítono)','O naipe aparece na aba Membros: "Vocal (Tenor)"']},
  {versao:'2.9.1', data:'2026-12-02', itens:['Importar dados e Versão e manutenção foram para a aba Gestão']},
  {versao:'2.9.0', data:'2026-12-02', itens:['Nova aba Gestão (só escalador): funções de cada pessoa no ministério e perfil no app, em um lugar só','Dá para definir as funções de quem ainda não tem e-mail','Liberar acesso direto pela pessoa da escala, só informando o e-mail']},
  {versao:'2.8.0', data:'2026-12-02', itens:['Membros: o escalador junta dois nomes da escala que são a mesma pessoa (ex.: "Zé" e "José Silva"), mesmo sem e-mail']},
  {versao:'2.7.1', data:'2026-12-02', itens:['Repertório: só o escalador e o líder de adoração do culto publicam ou editam']},
  {versao:'2.7.0', data:'2026-12-02', itens:['Músicas: botão "Adicionar música" no alto da tela','Botão "Voltar ao início" no fim das telas compridas']},
  {versao:'2.6.1', data:'2026-12-02', itens:['Membros: a lista mostra só as pessoas; as datas ficam na página de cada uma','"Quantas vezes cada um foi escalado" saiu da Escala e virou "Vezes escalado por mês" na página da pessoa']},
  {versao:'2.6.0', data:'2026-12-02', itens:['Nova aba Membros: todos que servem no ministério, com foto, funções e próxima escala','Toque numa pessoa para ver as próximas escalas, os últimos cultos e as funções']},
  {versao:'2.5.0', data:'2026-12-01', itens:['App mais leve: o histórico e o acervo carregam só quando você abre essas telas','Funciona sem internet com os últimos dados baixados','Apelidos: o escalador cadastra outros nomes da pessoa na escala','Minha conta reorganizada','Toda segunda, o escalador recebe no Telegram um backup completo (ou peça com /backup)']},
  {versao:'2.4.0', data:'2026-12-01', itens:['"Não posso" tira o nome da escala: a função fica vaga, com o aviso de quem não pode','"Mudei de ideia" devolve a pessoa à função, se ela ainda estiver vaga']},
  {versao:'2.3.2', data:'2026-12-01', itens:['Minha conta: trocar e remover a foto direto no cartão do perfil']},
  {versao:'2.3.1', data:'2026-12-01', itens:['Escalador coloca foto de quem está na escala mesmo sem cadastro (Membros e acessos e página do líder de adoração)']},
  {versao:'2.3.0', data:'2026-12-01', itens:['Foto no perfil: cada pessoa coloca a sua em Minha conta; o escalador coloca a de qualquer membro','As fotos aparecem na escala, na agenda e nos líderes de adoração']},
  {versao:'2.2.2', data:'2026-12-01', itens:['Confirmar presença avisa pelo Telegram o líder de adoração e o escalador','Mudanças em Avisos chegam para todos pelo Telegram']},
  {versao:'2.2.1', data:'2026-12-01', itens:['Botão "Não posso": fica marcado no culto (✗) e avisa pelo Telegram o escalador, o líder de adoração e a banda']},
  {versao:'2.2.0', data:'2026-12-01', itens:['Botões para avisar a banda pelo Telegram (escala, repertório, lembrete, cobrar confirmação e mensagem)','Comunicado para todos pelo Telegram, na tela Avisos']},
  {versao:'2.1.2', data:'2026-11-30', itens:['Leitor de PDF passa a vir junto com o app (mesma versão testada), corrigindo a escala de dezembro que mostrava só alguns cultos']},
  {versao:'2.1.1', data:'2026-11-30', itens:['Importação do PDF aceita o formato de dezembro ("02 DE DEZEMBRO", XX, cultos sem líder e eventos como Musical de Natal e Culto da Virada)']},
  {versao:'2.1.0', data:'2026-11-26', itens:['Avisos no Telegram: escala, repertório, lembrete na véspera e pedidos de acesso','Botão Conectar Telegram em Minha conta']},
  {versao:'2.0.2', data:'2026-11-26', itens:['Texto "Ministério de Música" na tela de entrada e no topo']},
  {versao:'2.0.1', data:'2026-11-26', itens:['Nova tela de entrada com a foto do ministério']},
  {versao:'2.0.0', data:'2026-11-26', itens:[
    'Login com conta Google e perfis (escalador, integrante, consulta)',
    'Importar escala do PDF ou de planilha',
    'Importar repertórios do WhatsApp (colado ou exportado) ou de planilha',
    'Importar músicas de planilha; backup completo em arquivo',
    'Aviso automático quando há versão nova do app']}
];
const CFG = window.APP_CONFIG || {};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = u => /^https:\/\//i.test(String(u||'').trim()) ? String(u).trim() : '';
const norm = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
const app = $('#app');

/* ---------- Tipos de culto e funções ---------- */
const TIPOS = {
  'Dom Manhã': {hora:'08:30', chegada:'07:00', cor:'#2a8394'},
  'Dom Noite': {hora:'18:30', chegada:'16:30', cor:'#5e4c80'},
  'Quarta':    {hora:'19:30', chegada:'19:00', cor:'#d0650f'},
  'Especial':  {hora:'', chegada:'', cor:'#5f8230'}
};
const BANDA = ['Teclado','Guitarra','Violão','Baixo','Bateria'];
const VOCAL = ['Vocal 1','Vocal 2','Vocal 3'];
const POS = [...BANDA, ...VOCAL];
const tipoOf = c => TIPOS[c.tipo] ? c.tipo : 'Especial';
const titleOf = c => { const t = tipoOf(c); return t === 'Especial' ? (c.extra || 'Evento especial') : t.replace('Dom ','Domingo ') + (c.extra ? ' · ' + c.extra : ''); };
const corOf = c => TIPOS[tipoOf(c)].cor;
const isVago = v => !v || !String(v).trim();
const isNenhum = v => String(v||'').trim() === '-';
const pessoasDe = c => [c.lider, ...POS.map(p => (c.escala||{})[p])].filter(v => !isVago(v) && !isNenhum(v));

/* ---------- Tons ---------- */
const NOTES = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const ALIAS = {Db:'C#','D#':'Eb',Gb:'F#','G#':'Ab','A#':'Bb',Cb:'B','E#':'F',Fb:'E','B#':'C'};
const PT = {C:'Dó',D:'Ré',E:'Mi',F:'Fá',G:'Sol',A:'Lá',B:'Si'};
function parseKey(k){ const m = /^([A-G])([#b]?)(.*)$/.exec(String(k||'').trim()); if(!m) return null; let r = m[1]+m[2]; r = ALIAS[r]||r; const i = NOTES.indexOf(r); return i<0 ? null : {i, suf:m[3]}; }
function transpose(k,n){ const p = parseKey(k); if(!p || !n) return k; return NOTES[((p.i+n)%12+12)%12] + p.suf; }
function keyName(k){ const p = parseKey(k); if(!p) return ''; const n = NOTES[p.i]; return PT[n[0]] + (n[1]==='#'?' sustenido':n[1]==='b'?' bemol':'') + (/^m(?!aj)/.test(p.suf)?' menor':' maior'); }
const KEYLIST = NOTES.flatMap(n => [n, n+'m']);

/* ---------- Datas ---------- */
const MES = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today = () => iso(new Date());
const D = s => new Date(s+'T12:00');
const fmtLong = d => d ? D(d).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}) : 'Sem data';
const fmtShort = d => d ? D(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}) : '';
const wd = d => D(d).toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','');
const fmtZap = d => { if(!d) return ''; const [y,m,dd] = d.split('-'); return dd+'-'+MES[+m-1]+'-'+y.slice(2); };
const cap = s => s ? s[0].toUpperCase()+s.slice(1) : s;
const mesNome = ym => { const [y,m] = ym.split('-'); return cap(new Date(+y, +m-1, 1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'})); };
const hm = h => h ? h.replace(':','h') : '';
function prazo(c){
  if(!c.data) return '';
  const d = D(c.data);
  if(tipoOf(c) === 'Quarta') d.setDate(d.getDate()-1);
  else if(d.getDay() === 0) d.setDate(d.getDate()-4);
  else d.setDate(d.getDate()-3);
  return iso(d);
}


/* ---------- Estado ---------- */
let db = null, mode = 'local', loaded = false, slow = false;
let isAdmin = false, canMember = false;         // escalador / integrante (definidos pelo perfil)
let papel = '', authUser = null, membro = null, fase = 'carregando';   // fase: carregando | login | pendente | app
let membros = [], pedidos = [], meta = null, acessoCfg = null, novaVersao = null;
let tgCfg = null, tgMeu = null, tgLig = [], tgCodigo = '', notifTxt = {}, notifEnviando = '';   // Telegram: robô, minha ligação, ligações (escalador), código gerado
let imp = {aba:'escala', dados:null, arquivo:'', erro:'', opcoes:{avisos:true, criar:true, membros:false}};
let cultos = [], reps = {}, confs = [], config = null, acervo = [], nomesCfg = null, nomesLido = false, preenchendo = false;   // nomesCfg = config/nomes: nomes da escala que são a mesma pessoa
let fotos = {}, fotoAlvo = '';
// Leituras do banco (plano grátis = 50 mil/dia): ao vivo só o período recente; histórico e acervo
// vêm do cache do aparelho e vão ao servidor no máximo 1 vez por semana.
const CORTE_DIAS = 60;
let cRec = [], cHist = [], rRec = {}, rHist = {}, fRec = [], fHist = [], cRecServidor = false;
const hist = {estado:'nao'};   // nao | carregando | ok
let acervoEstado = 'nao', memEdit = '';
const corteData = () => { const d = new Date(); d.setDate(d.getDate()-CORTE_DIAS); return iso(d); };
const corteMs = () => Date.now() - (CORTE_DIAS+60)*86400000;
function juntar(){
  const m = new Map(cHist.map(c=>[c.id,c])); for(const c of cRec) m.set(c.id,c); cultos = [...m.values()];
  reps = {...rHist, ...rRec};
  const n = new Map(fHist.map(x=>[x.id,x])); for(const x of fRec) n.set(x.id,x); confs = [...n.values()];
}
async function lerCacheOuServidor(q, chave, dias, forcar){
  let em = 0; try{ em = +(localStorage.getItem('cache:'+chave)||0); }catch(e){}
  if(mode === 'firebase' && !forcar && Date.now()-em < dias*86400000){ try{ const s = await q.get({source:'cache'}); if(!s.empty) return s; }catch(e){} }
  const s = await q.get(); try{ localStorage.setItem('cache:'+chave, String(Date.now())); }catch(e){}
  return s;
}
const precisaHist = r => !['agenda','conta','eu','avisos',''].includes(r);
async function carregarHistorico(forcar){
  if(!db || hist.estado === 'carregando' || (hist.estado === 'ok' && !forcar)) return;
  hist.estado = 'carregando';
  try{
    const [sc, sr, sf] = await Promise.all([
      lerCacheOuServidor(db.collection('cultos').where('data','<',corteData()), 'hist-cultos', 7, forcar),
      lerCacheOuServidor(db.collection('repertorios'), 'hist-reps', 7, forcar),
      lerCacheOuServidor(db.collection('confirmacoes').where('em','<',corteMs()), 'hist-confs', 7, forcar)]);
    cHist = sc.docs.map(d=>({id:d.id, ...d.data()}));
    rHist = {}; for(const d of sr.docs) rHist[d.id] = d.data();
    fHist = sf.docs.map(d=>({id:d.id, ...d.data()}));
    hist.estado = 'ok'; juntar();
  }catch(e){ console.error('histórico', e); hist.estado = 'nao'; }
  const r = route();
  if((r.startsWith('rep-') && !draft) || (r.startsWith('escala-') && !edraft)) onHash();
  else if(loaded && !(draft || edraft || cfgDraft || mdraft || impBusy)) render();
}
async function carregarAcervo(forcar){
  if(!db || acervoEstado === 'carregando') return;
  acervoEstado = 'carregando';
  try{ const s = await lerCacheOuServidor(db.collection('acervo'), 'acervo', 7, forcar); acervo = s.docs.map(d=>({id:d.id, ...d.data()})); acervoEstado = 'ok'; }
  catch(e){ console.error('acervo', e); acervoEstado = 'nao'; }
  if(loaded && !(draft || edraft || cfgDraft || mdraft || impBusy)) render();
}   // fotos: slug do nome -> imagem (data URL, ~20 KB)
let acQ = '', acCat = '', acAnd = '', acLid = '', mdraft = null, impBusy = false;
const transp = {};
let draft = null, edraft = null, cfgDraft = null, delArm = null, libQ = '', soMeus = false;
let mesSel = today().slice(0,7), anoSel = today().slice(0,4), ldAno = 'tudo', ldQ = '', eqQ = '', eqF = 'todos';
const LS = 'escala-louvor-v3', LSEU = 'escala-louvor-eu';
let eu = ''; try{ eu = localStorage.getItem(LSEU) || ''; }catch(e){}
let euManual = !!eu;
// Nomes que identificam você na escala: o nome do cadastro e os apelidos (ou, sem cadastro, o escolhido)
const meusNomes = () => membro && membro.nome ? [membro.nome, ...(membro.apelidos||[])] : (eu ? [eu] : []);
const isMe = n => !!n && meusNomes().some(x => norm(x) === norm(n));
const papelDe = c => { if(!eu) return []; const r = []; if(isMe(c.lider)) r.push('Líder'); for(const p of POS) if(isMe((c.escala||{})[p])) r.push(p); return r; };
const newId = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const R = c => reps[c.id] || {musicas:[], playlist:'', obs:''};
const nMus = c => (R(c).musicas||[]).length;
const zapRep = c => { const r = R(c); return ['*Repertório '+titleOf(c)+'*', fmtZap(c.data), '', ...(r.musicas||[]).map((s,i)=>(i+1)+'. '+s.nome+(s.tom?' - '+s.tom:'')), ...(r.playlist?['',r.playlist]:[])].join('\n'); };
const zapEsc = c => { const e = c.escala||{}; return ['*'+titleOf(c).toUpperCase()+' – '+fmtShort(c.data)+'*', (c.hora?'Culto '+hm(c.hora):'')+(c.chegada?' · chegada '+hm(c.chegada):''), 'Líder: '+(c.lider||'a definir'), ...POS.filter(p=>!isVago(e[p])&&!isNenhum(e[p])).map(p=>p+': '+e[p])].filter(Boolean).join('\n'); };

/* ---------- Banco local de demonstração (mesma interface do Firestore) ---------- */
function LocalDB(chave){
  let dados = {}; try{ dados = JSON.parse(localStorage.getItem(chave)) || {}; }catch(e){}
  const ouvintes = [];
  const salvar = () => { try{ localStorage.setItem(chave, JSON.stringify(dados)); }catch(e){} };
  const snapDoc = (p) => { const v = dados[p]; return {id:p.split('/').pop(), exists:v!==undefined, data:()=>v && JSON.parse(JSON.stringify(v)), metadata:{fromCache:false}}; };
  const snapCol = (c) => { const docs = Object.keys(dados).filter(p=>p.startsWith(c+'/') && p.split('/').length===c.split('/').length+1).sort().map(snapDoc); return {docs, size:docs.length, empty:!docs.length, metadata:{fromCache:false}}; };
  const avisar = () => setTimeout(()=>ouvintes.forEach(o=>o.cb(o.col ? snapCol(o.col) : snapDoc(o.doc))), 0);
  const ref = (p) => ({id:p.split('/').pop(), path:p,
    get: async()=>snapDoc(p), set: async(v)=>{ dados[p] = JSON.parse(JSON.stringify(v)); salvar(); avisar(); },
    update: async(v)=>{ dados[p] = {...(dados[p]||{}), ...v}; salvar(); avisar(); }, delete: async()=>{ delete dados[p]; salvar(); avisar(); },
    onSnapshot: (cb)=>{ const o = {doc:p, cb}; ouvintes.push(o); setTimeout(()=>cb(snapDoc(p)),0); return ()=>ouvintes.splice(ouvintes.indexOf(o),1); }});
  const api = {
    doc: ref,
    collection: (c) => {
      const consulta = (filtros) => {
        const passa = v => filtros.every(([f,op,x]) => { const y = v && v[f]; if(y === undefined) return false; return op==='>=' ? y >= x : op==='<' ? y < x : op==='==' ? y === x : op==='>' ? y > x : op==='<=' ? y <= x : true; });
        const snap = () => { const s = snapCol(c); const docs = s.docs.filter(d=>passa(d.data())); return {...s, docs, size:docs.length, empty:!docs.length}; };
        return {where:(f,op,x)=>consulta([...filtros,[f,op,x]]),
          onSnapshot:(cb)=>{ const o = {col:c, cb:()=>cb(snap())}; ouvintes.push(o); setTimeout(()=>cb(snap()),0); return ()=>ouvintes.splice(ouvintes.indexOf(o),1); },
          get: async()=>snap()};
      };
      return {path:c, doc:(id)=>ref(c+'/'+(id||newId())), ...consulta([])};
    },
    batch: () => { const ops = []; return {set:(r,v)=>ops.push(()=>{ dados[r.path] = JSON.parse(JSON.stringify(v)); }), delete:(r)=>ops.push(()=>{ delete dados[r.path]; }), commit: async()=>{ ops.forEach(f=>f()); salvar(); avisar(); }}; },
    _limpar: () => { dados = {}; salvar(); avisar(); }
  };
  return api;
}
/** Grava muitos documentos de uma vez (em lotes de 400). ops: [{path, data}] ou [{path, apagar:true}] */
async function gravarLote(ops, progresso){
  for(let i = 0; i < ops.length; i += 400){
    const b = db.batch();
    for(const o of ops.slice(i, i+400)){ const r = db.doc(o.path); if(o.apagar) b.delete(r); else b.set(r, o.data); }
    await b.commit();
    if(progresso) progresso(Math.min(i+400, ops.length), ops.length);
  }
}

/* ---------- Gravação ---------- */
function repBody(r, c){
  c = c || {};
  return {musicas:(r.musicas||[]).filter(s=>s.nome&&String(s.nome).trim()).map(s=>({nome:String(s.nome).trim(), tom:String(s.tom||'').trim(), link:safeUrl(s.link)})),
    playlist:safeUrl(r.playlist), obs:String(r.obs||''), data:c.data||'', titulo:c.id?titleOf(c):'', lider:c.lider||'', atualizado:Date.now(), por:(authUser&&authUser.email)||''};
}
function cultoBody(c){
  const e = {}; for(const p of POS) e[p] = String((c.escala||{})[p]||'').trim();
  return {tipo:tipoOf(c), extra:String(c.extra||'').trim(), data:c.data||'', hora:c.hora||'', chegada:c.chegada||'', lider:String(c.lider||'').trim(), escala:e, atualizado:Date.now()};
}
async function saveCulto(c){
  const b = cultoBody(c);
  await db.collection('cultos').doc(c.id).set(b);
}
async function saveRep(id, r){
  const c = cultos.find(x=>x.id===id) || {};
  await db.collection('repertorios').doc(id).set(repBody(r, c));
}
async function delCulto(id){
  await db.collection('cultos').doc(id).delete(); if(reps[id]) await db.collection('repertorios').doc(id).delete();
}
const confId = (cid, nome) => cid + '__' + norm(nome).replace(/[^a-z0-9]+/g,'-');
// estado: 'sim' (confirmou), 'nao' (avisou que não pode) ou '' (apaga)
async function setConf(cid, nome, estado){
  const id = confId(cid, nome);
  const r = db.collection('confirmacoes').doc(id); if(estado) await r.set({culto:cid, nome, status:estado, em:Date.now(), por:(authUser&&authUser.email)||''}); else await r.delete();
}
const confDe = (cid, nome) => confs.find(x=>x.id===confId(cid, nome));
const confirmado = (cid, nome) => { const x = confDe(cid, nome); return !!x && x.status !== 'nao'; };
const naoPode = (cid, nome) => { const x = confDe(cid, nome); return !!x && x.status === 'nao'; };
const marcaConf = (cid, nome) => confirmado(cid, nome) ? ' <span class="ok" title="Confirmou presença">✓</span>' : naoPode(cid, nome) ? ' <span class="nao" title="Avisou que não pode">✗ não pode</span>' : '';
async function saveConfig(cf){ await db.doc('config/geral').set(cf); }
function toast(t, ms){ const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(()=>el.classList.remove('show'), ms || 2400); }
async function guarded(fn, ok){
  try{ await fn(); if(ok) toast(ok); return true; }
  catch(e){
    console.error(e);
    if(e && (e.code === 'permission-denied' || e.code === 'invalid_argument')) toast('Seu acesso não permite essa alteração');
    else if(e && (e.code === 'resource-exhausted' || e.code === 'quota_exceeded')) toast('Limite diário do banco atingido. Tente amanhã.');
    else toast('Não foi possível salvar. Tente de novo.');
    return false;
  }
}
async function copy(t){ try{ await navigator.clipboard.writeText(t); toast('Texto copiado'); }catch(e){ toast('Não deu para copiar neste aparelho'); } }

/* ---------- Derivados ---------- */
function pessoas(){ const m = {}; for(const c of cultos) for(const n of pessoasDe(c)){ const k = norm(n); if(!m[k]) m[k] = n; } return Object.values(m).sort((a,b)=>a.localeCompare(b,'pt-BR')); }
function library(ano){
  const map = {};
  for(const c of cultos){ if(ano && !(c.data||'').startsWith(ano)) continue;
    for(const s of (R(c).musicas||[])){
      const k = norm(s.nome); if(!k) continue;
      const e = map[k] || (map[k] = {nome:s.nome.trim(), vezes:0, ultima:'', tons:{}, link:''});
      e.vezes++; if(s.tom) e.tons[s.tom] = (e.tons[s.tom]||0)+1;
      if((c.data||'') >= e.ultima){ e.ultima = c.data||''; if(s.link) e.link = s.link; }
    } }
  return Object.values(map).map(e=>({...e, tom:Object.entries(e.tons).sort((a,b)=>b[1]-a[1])[0]?.[0]||''}));
}
const ytSearch = n => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(n);
const cifra = n => 'https://www.cifraclub.com.br/?q=' + encodeURIComponent(n);
const sorted = () => [...cultos].sort((a,b)=>((a.data||'')+(a.hora||'')).localeCompare((b.data||'')+(b.hora||'')));

/* ---------- Pedaços de tela ---------- */
function keyBox(tom, tk){
  if(!tom) return '<div class="key"><b>–</b><span>sem tom</span></div>';
  const n = tk ? (transp[tk]||0) : 0, t = transpose(tom, n);
  return '<div class="key"><b>'+esc(t)+'</b><span>'+esc(keyName(t))+'</span>'+(n?'<span>orig. '+esc(tom)+'</span>':'')
    +(tk?'<div class="tr"><button data-tr="'+esc(tk)+'" data-d="-1" aria-label="Meio tom abaixo">−</button><button data-tr="'+esc(tk)+'" data-d="1" aria-label="Meio tom acima">+</button></div>':'')+'</div>';
}
function songRows(c, full){
  return '<ol class="setlist">'+(R(c).musicas||[]).map((s,i)=>'<li class="song"><div class="num">'+(i+1)+'</div><div><div class="sname">'+esc(s.nome)+'</div>'+(s.obs?'<div class="mini">'+esc(s.obs)+'</div>':'')
    +(full?'<div class="links"><a href="'+esc(safeUrl(s.link)||ytSearch(s.nome))+'" target="_blank" rel="noopener">Ouvir</a><a href="'+esc(cifra(s.nome))+'" target="_blank" rel="noopener">Cifra</a></div>':'')
    +'</div>'+keyBox(s.tom, full ? c.id+'_'+i : '')+'</li>').join('')+'</ol>';
}
function escalaBox(c, full){
  const e = c.escala||{}, q = tipoOf(c) === 'Quarta';
  const aus = {}; for(const a of Object.values(c.ausencias||{})) for(const f of (a.funcoes||[])) aus[f] = a.nome;
  const pos = p => { const v = e[p]; if(isVago(v)) return aus[p] ? '<div class="pos"><span>'+esc(p)+'</span><b class="nao">vaga · '+esc(aus[p])+' não pode</b></div>' : ''; const n = isNenhum(v) ? '—' : v;
    return '<div class="pos'+(isMe(v)?' me':'')+'"><span>'+esc(p)+'</span><b>'+esc(n)+(full&&!isNenhum(v)?marcaConf(c.id,v):'')+'</b></div>'; };
  const vagas = POS.filter(p=>isVago(e[p]) && !aus[p] && !(q && (p==='Guitarra' || VOCAL.includes(p))));
  return '<p class="lider'+(isMe(c.lider)?' me':'')+'">Líder de adoração: <b>'+(c.lider&&!isNenhum(c.lider)?liderLink(c.lider):'a definir')+'</b>'+(!c.lider&&aus['Líder de adoração']?' <span class="nao">('+esc(aus['Líder de adoração'])+' não pode)</span>':'')+(full&&c.lider&&!isNenhum(c.lider)?marcaConf(c.id,c.lider):'')+'</p>'
    +'<div class="esc"><div><h3>Banda</h3>'+BANDA.map(pos).join('')+'</div>'
    +(VOCAL.some(p=>!isVago(e[p])||aus[p])?'<div><h3>Vocal</h3>'+VOCAL.map(pos).join('')+'</div>':'')+'</div>'
    +(vagas.length?'<p class="sem">Sem escalado: '+esc(vagas.join(', '))+'</p>':'');
}
const AVC = [['#e9e7ff','#5b5be6'],['#ffe7e1','#d4553f'],['#dff5ef','#13866d'],['#fff1d3','#a8701a'],['#e3eeff','#2f63cf'],['#fbe4f2','#b9397f']];
// Foto da pessoa por qualquer nome dela (cadastro, apelidos, nomes juntados): "Phillipe Assis" acha a foto salva como "Phill Assis"
function fotoDe(n){
  const k = slug(n||''); if(!k) return ''; if(fotos[k]) return fotos[k];
  const nomes = new Set([k]);
  for(const m of membros.concat(membro?[membro]:[])) if(m && m.nome && [m.nome, ...(m.apelidos||[])].some(x=>slug(x)===k)) [m.nome, ...(m.apelidos||[])].forEach(x=>nomes.add(slug(x)));
  const mesmos = (nomesCfg && nomesCfg.mesmos) || {};
  for(const [a, b] of Object.entries(mesmos)){ if(a===k || slug(b)===k){ nomes.add(a); nomes.add(slug(b)); } }
  for(const x of nomes) if(fotos[x]) return fotos[x];
  return '';
}
function av(n, cls){ const f = fotoDe(n); if(f && /^data:image\/(jpeg|png|webp);base64,/.test(f)) return '<img class="avt '+(cls||'')+'" src="'+esc(f)+'" alt="" aria-hidden="true">';
  const s = String(n||'?'); let h = 0; for(const ch of norm(s)) h = (h*31 + ch.charCodeAt(0)) >>> 0; const [bg,fg] = AVC[h % AVC.length];
  const ini = s.split(/\s+/).filter(w=>w && !/^(d[aeo]s?)$/i.test(w)).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  return '<span class="avt '+(cls||'')+'" style="background:'+bg+';color:'+fg+'" aria-hidden="true">'+esc(ini||'?')+'</span>'; }
const CAL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>';
const fmtHero = d => d ? D(d).toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'short'}).replace(/\./g,'') : '';
const fmtBig = d => d ? D(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'}).replace(/\./g,'').replace(/ de /g,' ') : '';
const tags = c => '<span class="tag" style="background:'+corOf(c)+'">'+esc(tipoOf(c))+'</span>'+(c.extra&&tipoOf(c)!=='Especial'?'<span class="tag" style="background:var(--key)">'+esc(c.extra)+'</span>':'');
const dateBox = c => '<div class="dt" style="background:'+corOf(c)+'"><b>'+esc(c.data?c.data.slice(8):'?')+'</b><span>'+esc(c.data?wd(c.data):'')+'</span></div>';
function cultoRow(c){
  const p = papelDe(c), n = nMus(c), pend = !n && c.data >= today();
  return '<a class="row" href="#ver-'+esc(c.id)+'">'+(c.lider&&!isNenhum(c.lider)?av(c.lider):dateBox(c))
    +'<div><div class="t">'+esc(titleOf(c))+'</div><div class="d">'+esc(cap(fmtHero(c.data)))+(c.hora?' · '+esc(hm(c.hora)):'')+(c.lider?' · '+esc(c.lider):'')+'</div></div>'
    +'<span class="pill '+(p.length?'mine':pend?'pend':'')+'">'+(p.length?esc(p.join(', ')):n?n+' músicas':'sem repertório')+'</span></a>';
}

/* ---------- Telas ---------- */
function viewAgenda(){
  if(!cultos.length) return '<div class="card empty"><h1>Nenhum culto na agenda</h1><p class="muted">'+(pode('escala')?'Comece montando a escala do mês.':'Assim que a escala for publicada, ela aparece aqui.')+'</p>'+(pode('escala')?'<div class="btns" style="justify-content:center"><a class="btn pri" href="#mes">Montar escala</a></div>':'')+'</div>';
  const t = today();
  let prox = sorted().filter(c=>(c.data||'9') >= t);
  if(soMeus) prox = prox.filter(c=>papelDe(c).length);
  const [h, ...rest] = prox;
  let o = '<p class="hello">'+(eu?'Bem-vindo de volta,':'Bem-vindo ao')+'</p><h1 class="hname">'+esc(eu || (config&&config.igreja) || 'Ministério de Música')+'</h1>';
  o += eu ? '<div class="chips" style="margin:0 0 16px"><button class="chip'+(soMeus?'':' on')+'" data-meus="0">Todos os cultos</button><button class="chip'+(soMeus?' on':'')+'" data-meus="1">Onde estou escalado</button></div>' : '';
  if(h){
    const p = papelDe(h), n = nMus(h);
    const meu = pessoasDe(h).find(isMe), conf = meu && confirmado(h.id, meu), nao = meu && naoPode(h.id, meu);
    o += '<div class="hero"><div class="hlabel">Próximo culto · '+esc(titleOf(h))+'</div>'
      +'<div class="hdate">'+CAL+esc(cap(fmtHero(h.data)))+(h.hora?', '+esc(hm(h.hora)):'')+(h.chegada?' · chegada '+esc(hm(h.chegada)):'')+'</div>'
      +'<div class="inner"><div class="who2">'+av(h.lider||'?')+'<div><div class="nm">'+esc(h.lider||'Líder a definir')+'</div><div class="rl">Líder de adoração</div></div></div>'
      +(p.length?'<p class="rl" style="margin:10px 0 0">Você está escalado como <b style="color:var(--acc)">'+esc(p.join(' e '))+'</b></p>':'')
      +'<div class="btns" style="margin-top:14px">'+(meu&&canMember?(conf?'<button class="btn" data-conf="0" data-cid="'+esc(h.id)+'">✓ Confirmado</button>':nao?'<button class="btn" data-conf="0" data-cid="'+esc(h.id)+'">✗ Avisei que não posso</button>':'<button class="btn pri" data-conf="1" data-cid="'+esc(h.id)+'">Confirmar</button><button class="btn" data-conf="n" data-cid="'+esc(h.id)+'">Não posso</button>'):'')
      +'<a class="btn'+(meu&&canMember?'':' pri')+'" href="#ver-'+esc(h.id)+'">Ver culto</a></div></div></div>'
      +'<h2>Escala</h2><div class="card">'+escalaBox(h, false)+'</div>'
      +'<h2>Repertório</h2><div class="card">'+(n?songRows(h,false):'<p class="muted" style="margin:0">Ainda não publicado. Prazo: '+esc(fmtLong(prazo(h)))+'.</p>')+'</div>';
  } else o += '<div class="card empty"><p class="muted">'+(soMeus?'Você não está em nenhuma escala futura.':'Sem cultos futuros na agenda.')+'</p></div>';
  if(rest.length) o += '<h2>Próximos cultos ('+rest.length+')</h2><div class="card list">'+rest.map(cultoRow).join('')+'</div>';
  if(!soMeus) o += '<div class="btns"><a class="btn" href="#historico">Ver cultos e repertórios anteriores</a></div>';
  return o;
}
function viewCulto(id){
  const c = cultos.find(x=>x.id===id);
  if(!c) return '<a class="back" href="#agenda">← Agenda</a><div class="card empty"><h1>Culto não encontrado</h1><p class="muted">Pode ter sido apagado.</p></div>';
  const meus = pessoasDe(c).filter(isMe), r = R(c), n = nMus(c), pl = safeUrl(r.playlist);
  const minhaAus = Object.values(c.ausencias||{}).find(a=>isMe(a.nome));
  const futuro = c.data >= today(), atras = !n && futuro && today() > prazo(c);
  return '<div class="dhero"><div class="dtop"><a href="#agenda" aria-label="Voltar">←</a><span>'+esc(titleOf(c))+'</span></div>'
    +'<div class="ddate">'+esc(fmtBig(c.data))+'</div><div class="dtime">'+esc(cap(D(c.data).toLocaleDateString('pt-BR',{weekday:'long'})))+(c.hora?' · '+esc(hm(c.hora)):'')+(c.chegada?' · chegada '+esc(hm(c.chegada)):'')+'</div></div>'
    +'<div class="dperson">'+av(c.lider||'?','lg')+'<div style="padding-bottom:6px"><div class="nm">'+(c.lider&&!isNenhum(c.lider)?liderLink(c.lider).replace('class="lnk"','class="lnk" style="color:inherit"'):'Líder a definir')+'</div><div class="rl">Líder de adoração</div></div></div>'
    +(c.extra&&tipoOf(c)!=='Especial'?'<div style="margin-top:8px"><span class="tag" style="background:var(--key)">'+esc(c.extra)+'</span></div>':'')
    +'<h2>Escala</h2><div class="card">'+escalaBox(c, true)
    +(minhaAus&&!meus.length&&canMember&&futuro?'<div class="card" style="margin-bottom:14px"><p style="margin:0">Você avisou que <b>não pode</b> neste culto ('+esc((minhaAus.funcoes||[]).join(', '))+'). A função ficou vaga.</p><div class="btns"><button class="btn pri" data-voltar="'+esc(c.id)+'" data-nome="'+esc(minhaAus.nome)+'">'+(delArm==='v|'+c.id?'Toque de novo para voltar':'Mudei de ideia, consigo ir')+'</button></div></div>':'')
    +(meus.length&&canMember&&futuro?'<div class="btns">'+(confirmado(c.id,meus[0])?'<button class="btn" data-conf="0">✓ Presença confirmada · desfazer</button><button class="btn" data-conf="n">Não vou poder</button>':naoPode(c.id,meus[0])?'<button class="btn" data-conf="0">✗ Avisei que não posso · desfazer</button><button class="btn pri" data-conf="1">Vou poder, confirmar</button>':'<button class="btn pri" data-conf="1">Confirmar minha presença</button><button class="btn" data-conf="n">Não posso</button>')+'</div>':'')
    +(!eu?'<p class="sem">Toque no seu perfil, no topo, e escolha seu nome para ver seu lugar destacado e confirmar presença.</p>':'')
    +'<div class="btns">'+(pode('escala')?'<a class="btn" href="#escala-'+esc(c.id)+'">Editar escala</a>':'')+'<button class="btn" data-copy="esc">Copiar escala</button></div></div>'
    +'<h2>Repertório</h2><div class="card">'
    +(n?songRows(c,true):'<p class="muted" style="margin:0">'+(futuro?'Ainda não publicado. Prazo do líder: <b>'+esc(cap(fmtLong(prazo(c))))+'</b>.':'Nenhum repertório registrado para este culto.')+'</p>'+(atras?'<p class="warnbox">O prazo já passou.</p>':''))
    +(n?'<p class="sem">Use − e + para ver o tom transposto só no seu aparelho.</p>':'')
    +(pl?'<div class="btns"><a class="btn pri" href="'+esc(pl)+'" target="_blank" rel="noopener">▶ Playlist de referência</a></div>':'')
    +(r.obs?'<p style="white-space:pre-wrap;margin:14px 0 0">'+esc(r.obs)+'</p>':'')
    +'<div class="btns">'+(podeRep(c)?'<a class="btn'+(n?'':' pri')+'" href="#rep-'+esc(c.id)+'">'+(n?'Editar repertório':'Publicar repertório')+'</a>':'')+(n?'<button class="btn" data-copy="rep">Copiar repertório</button>':'')+'</div></div>'
    +(config&&(config.apoio||[]).length&&n?'<p class="sem">Equipe de apoio que consulta este repertório aqui: '+esc(config.apoio.join(' · '))+'.</p>':'')
    +cardNotificar(c, n, futuro);
}
/* ---------- Avisar pelo Telegram (escalador ou líder do culto) ---------- */
const NOTIF = [['escala','📣 Escala'],['repertorio','Repertório'],['lembrete','⏰ Lembrete'],['cobrar','🔔 Cobrar confirmação']];
// Repertório: o escalador ou o líder de adoração do culto (as regras do banco exigem o mesmo)
function podeRep(c){ return !!(pode('escala') || (canMember && c && c.lider && isMe(c.lider))); }
function podeAvisar(c){ return !!(tgCfg && tgCfg.bot && authUser && (pode('escala') || (canMember && c && c.lider && membro && isMe(c.lider)))); }
function botaoNotif(tipo, rotulo, cid, extra){
  const k = tipo+'|'+cid, armado = delArm === 'n:'+k;
  return '<button class="btn'+(extra||'')+'" data-notif="'+tipo+'" data-cid="'+esc(cid)+'"'+(notifEnviando===k?' disabled':'')+'>'+(notifEnviando===k?'Enviando…':armado?'Toque de novo para enviar':rotulo)+'</button>';
}
function cardNotificar(c, n, futuro){
  if(!futuro || !podeAvisar(c)) return '';
  return '<h2>Avisar pelo Telegram</h2><div class="card"><p class="mini" style="margin-top:0">Vai para quem está nesta escala e ligou o Telegram'+(pode('escala')?'':' (você é o líder de adoração deste culto)')+'. Toque duas vezes para enviar.</p>'
    +'<div class="btns">'+NOTIF.filter(([t])=>t!=='repertorio'||n).map(([t,l])=>botaoNotif(t,l,c.id)).join('')+'</div>'
    +'<label for="notiftxt" style="margin-top:14px">Mensagem para a banda</label><textarea id="notiftxt" data-ntk="'+esc(c.id)+'" rows="3" placeholder="Ex.: chegar 30 min antes para ensaiar a música nova">'+esc(notifTxt[c.id]||'')+'</textarea>'
    +'<div class="btns">'+botaoNotif('mensagem','Enviar mensagem',c.id,' pri')+'</div></div>';
}
async function enviarNotif(tipo, cid, extra){
  const k = tipo+'|'+cid, texto = tipo==='mensagem' ? String(notifTxt[cid]||'').trim() : '';
  if(tipo==='mensagem' && !texto){ toast('Escreva a mensagem primeiro'); return; }
  notifEnviando = k; delArm = null; render();
  const id = 'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  const ok = await guarded(()=>db.doc('notificacoes/'+id).set({tipo, culto:cid==='todos'?'':cid, texto, por:authUser.email.toLowerCase(), em:Date.now(), pendente:true, ...((extra&&extra.campos)||{})}));
  if(!ok){ notifEnviando = ''; render(); return; }
  let msg = 'Na fila: chega em até 5 minutos.';
  try{
    if(tgCfg && tgCfg.url){
      const r = await fetch(tgCfg.url.replace(/\/+$/,'')+'/notificar', {method:'POST'});
      const j = await r.json(); const f = (j.feitos||[]).find(x=>x.id===id);
      if(f) msg = f.texto;
    }
  }catch(e){ console.error(e); }
  if(!/^⚠️/.test(msg) && tipo==='mensagem') notifTxt[cid] = '';
  notifEnviando = ''; render(); toast(extra&&extra.msg&&!/^⚠️/.test(msg) ? extra.msg : msg, 6000);
}
function viewRep(){
  const d = draft, c = cultos.find(x=>x.id===d.id);
  const lib = library('').sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
  return '<a class="back" href="#ver-'+esc(d.id)+'">← Voltar</a><h1>Repertório</h1><p class="sub">'+esc(c?titleOf(c)+' · '+fmtShort(c.data):'')+'</p>'
    +(c&&c.lider&&!isNenhum(c.lider)&&songsOf(cultos.filter(x=>slug(x.lider)===slug(c.lider)&&x.id!==c.id)).length?'<details class="box card" style="margin-bottom:12px"><summary>Músicas que '+esc(c.lider.split(' ')[0])+' já usou · toque para adicionar</summary><div class="chips" style="margin-bottom:6px">'
      +songsOf(cultos.filter(x=>slug(x.lider)===slug(c.lider)&&x.id!==c.id)).sort((x,y)=>y.vezes-x.vezes).map(t=>'<button type="button" class="chip" data-addsong="'+esc(t.nome)+'" data-addtom="'+esc(t.ultimoTom)+'">'+esc(t.nome)+(t.ultimoTom?' · '+esc(t.ultimoTom):'')+'</button>').join('')+'</div></details>':'')
    +(acervo.length?'<details class="box card" style="margin-bottom:12px" open><summary>Buscar no acervo da igreja ('+acervo.length+' músicas)</summary><input id="rq" type="search" placeholder="Nome, artista ou categoria" aria-label="Buscar no acervo"><div id="rbox" style="margin-top:8px">'+repAcRows('')+'</div></details>':'')
    +'<form id="rf" class="card" autocomplete="off"><label style="margin-top:0">Músicas e tons</label>'
    +d.musicas.map((s,i)=>'<div class="erow"><div class="num">'+(i+1)+'</div>'
      +'<input list="libl" data-s="'+i+'" data-k="nome" value="'+esc(s.nome)+'" placeholder="Nome da música" aria-label="Música '+(i+1)+'">'
      +'<input list="keyl" data-s="'+i+'" data-k="tom" value="'+esc(s.tom)+'" placeholder="Tom" aria-label="Tom '+(i+1)+'">'
      +'<div class="ops"><button type="button" class="ico" data-mv="'+i+'" data-d="-1" aria-label="Subir">↑</button><button type="button" class="ico" data-mv="'+i+'" data-d="1" aria-label="Descer">↓</button><button type="button" class="ico" data-rm="'+i+'" aria-label="Remover">✕</button></div>'
      +'<input class="lk" data-s="'+i+'" data-k="link" value="'+esc(s.link)+'" placeholder="Link do vídeo (opcional, https://…)" aria-label="Link '+(i+1)+'"></div>').join('')
    +'<div class="btns" style="margin-top:10px"><button type="button" class="btn" id="add">+ Adicionar música</button></div>'
    +'<label for="fpl">Playlist de referência</label><input id="fpl" data-f="playlist" value="'+esc(d.playlist)+'" placeholder="https://youtube.com/playlist?list=…">'
    +'<label for="fobs">Observações</label><textarea id="fobs" data-f="obs" style="min-height:80px" placeholder="Ex.: Escape começa só voz e violão">'+esc(d.obs)+'</textarea>'
    +'<div class="btns"><button class="btn pri" type="submit">Publicar repertório</button>'+(reps[d.id]&&(reps[d.id].musicas||[]).length?'<button type="button" class="btn warn" data-reprm="'+esc(d.id)+'">'+(delArm==='rr:'+d.id?'Toque de novo para remover':'Remover repertório')+'</button>':'')+'</div></form>'
    +'<datalist id="libl">'+[...new Map([...acervo.map(m=>[norm(m.nome),m.nome]), ...lib.map(x=>[norm(x.nome),x.nome])]).values()].map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist>'
    +'<datalist id="keyl">'+KEYLIST.map(k=>'<option value="'+esc(k)+'">').join('')+'</datalist>';
}
function viewEscalaEdit(){
  const d = edraft, t = tipoOf(d);
  const inp = (p, lbl) => '<div><label for="p-'+esc(p.replace(/\W/g,''))+'">'+esc(lbl||p)+'</label><input id="p-'+esc(p.replace(/\W/g,''))+'" list="pesl" data-p="'+esc(p)+'" value="'+esc(p==='lider'?d.lider:(d.escala[p]||''))+'" placeholder="'+(p==='lider'?'Nome':'Nome, ou - se não houver')+'"></div>';
  return '<a class="back" href="'+(d.isNew?'#mes':'#ver-'+esc(d.id))+'">← Voltar</a><h1>'+(d.isNew?'Novo culto':'Editar escala')+'</h1><p class="sub">Deixe em branco o que ainda não foi definido; use “-” quando a função não terá ninguém.</p>'
    +'<form id="ef" class="card" autocomplete="off"><label style="margin-top:0">Tipo</label><div class="chips">'
    +Object.keys(TIPOS).map(k=>'<button type="button" class="chip'+(t===k?' on':'')+'" data-tipo="'+esc(k)+'">'+esc(k)+'</button>').join('')+'</div>'
    +'<div class="g3"><div><label for="fdt">Data</label><input id="fdt" type="date" data-f="data" value="'+esc(d.data)+'"></div>'
    +'<div><label for="fh">Culto</label><input id="fh" type="time" data-f="hora" value="'+esc(d.hora)+'"></div>'
    +'<div><label for="fc">Chegada</label><input id="fc" type="time" data-f="chegada" value="'+esc(d.chegada)+'"></div></div>'
    +'<label for="fx">'+(t==='Especial'?'Nome do evento':'Destaque (opcional)')+'</label><input id="fx" data-f="extra" value="'+esc(d.extra)+'" placeholder="'+(t==='Especial'?'Ex.: Conferência Avance':'Ex.: Ceia')+'">'
    +(t==='Especial'?'':'<div class="chips"><button type="button" class="chip" data-extra="Ceia">Ceia</button></div>')
    +inp('lider','Líder de adoração')
    +'<h2 style="font-size:16px">Banda</h2><div class="g2">'+BANDA.map(p=>inp(p)).join('')+'</div>'
    +'<h2 style="font-size:16px">Vocal</h2><div class="g2">'+VOCAL.map(p=>inp(p)).join('')+'</div>'
    +'<div class="btns"><button class="btn pri" type="submit">Salvar escala</button>'+(d.isNew?'':'<button type="button" class="btn warn" id="del">'+(delArm===d.id?'Toque de novo para apagar o culto':'Apagar culto')+'</button>')+'</div></form>'
    +'<datalist id="pesl">'+pessoas().map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist>';
}
function viewMes(){
  const doMes = sorted().filter(c=>(c.data||'').startsWith(mesSel));
  const fill = c => POS.filter(p=>!isVago((c.escala||{})[p])).length + (c.lider?1:0);
  return '<h1>Escala do mês</h1><p class="sub">'+(pode('escala')?'Monte aqui a escala; cada culto aparece na agenda de todos na hora.':'Consulte quem está escalado em cada culto.')+'</p>'
    +'<div class="card"><label for="ms" style="margin-top:0">Mês</label><input id="ms" type="month" value="'+esc(mesSel)+'">'
    +(pode('escala')?'<div class="btns"><button class="btn pri" id="gerar">Criar domingos e quartas do mês</button><a class="btn" href="#escala-novo">+ Culto ou evento</a><a class="btn" href="#importar-escala">Importar PDF ou planilha</a></div>':'')+'</div>'
    +'<h2>'+esc(mesNome(mesSel))+' · '+doMes.length+' cultos</h2>'
    +(doMes.length?'<div class="card list">'+doMes.map(c=>'<a class="row" href="#'+(pode('escala')?'escala-':'ver-')+esc(c.id)+'">'+dateBox(c)+'<div><div class="t">'+esc(titleOf(c))+'</div><div class="d">'+esc(c.lider?'Líder: '+c.lider:'Líder a definir')+'</div></div><span class="pill'+(fill(c)<4?' pend':'')+'">'+fill(c)+' nomes</span></a>').join('')+'</div>'
      +'<div class="btns"><button class="btn" id="copymes">Copiar escala do mês (texto)</button></div>'
      :'<div class="card empty"><p class="muted">Nenhum culto neste mês ainda.</p></div>');
}
function libRows(){
  const q = norm(libQ), l = library(anoSel).filter(s=>!q || norm(s.nome).includes(q)).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
  if(!l.length) return '<p class="muted" style="padding:16px;margin:0">'+(q?'Nenhuma música com esse nome neste ano.':'Nenhum repertório registrado neste ano.')+'</p>';
  return l.map(s=>'<div class="song" style="padding:12px 16px"><div class="num">'+s.vezes+'×</div><div><div class="sname">'+esc(s.nome)+'</div><div class="links"><span class="muted">última vez '+esc(fmtShort(s.ultima))+'</span><a href="'+esc(safeUrl(s.link)||ytSearch(s.nome))+'" target="_blank" rel="noopener">Ouvir</a><a href="'+esc(cifra(s.nome))+'" target="_blank" rel="noopener">Cifra</a></div></div>'+keyBox(s.tom,'')+'</div>').join('');
}
function viewHist(){
  const anos = [...new Set([today().slice(0,4), ...cultos.map(c=>(c.data||'').slice(0,4)).filter(Boolean)])].sort().reverse();
  const doAno = sorted().filter(c=>(c.data||'').startsWith(anoSel) && c.data <= today()).reverse();
  const comRep = doAno.filter(c=>nMus(c));
  const lib = library(anoSel), top = [...lib].sort((a,b)=>b.vezes-a.vezes || a.nome.localeCompare(b.nome,'pt-BR')).slice(0,10);
  const max = top[0] ? top[0].vezes : 1;
  const meses = {}; for(const c of doAno){ const m = c.data.slice(0,7); (meses[m] = meses[m] || []).push(c); }
  return '<h1>Histórico</h1><p class="sub">Todos os cultos e repertórios do ano ficam guardados aqui.</p>'
    +'<div class="chips" style="margin:0 0 16px">'+anos.map(a=>'<button class="chip'+(a===anoSel?' on':'')+'" data-ano="'+esc(a)+'">'+esc(a)+'</button>').join('')+'</div>'
    +'<div class="stats"><div class="stat"><b>'+doAno.length+'</b><span>cultos realizados</span></div><div class="stat"><b>'+comRep.length+'</b><span>com repertório</span></div><div class="stat"><b>'+lib.length+'</b><span>músicas diferentes</span></div></div>'
    +(top.length?'<h2>Mais tocadas em '+esc(anoSel)+'</h2><div class="card">'+top.map(s=>'<div class="bar"><div><div class="bt">'+esc(s.nome)+(s.tom?' <span class="muted" style="font-weight:500">· '+esc(s.tom)+'</span>':'')+'</div><div class="track"><div class="fill" style="width:'+Math.round(s.vezes/max*100)+'%"></div></div></div><div class="bn">'+s.vezes+'×</div></div>').join('')+'</div>':'')
    +'<h2>Cultos por mês</h2>'
    +(Object.keys(meses).length?Object.entries(meses).map(([m,cs],i)=>'<details class="box" style="margin-bottom:10px"'+(i===0?' open':'')+'><summary>'+esc(mesNome(m))+' <span class="muted" style="font-weight:500;margin-left:8px">'+cs.length+' cultos</span></summary><div class="card list">'+cs.map(cultoRow).join('')+'</div></details>').join('')
      :'<div class="card empty"><p class="muted">Nenhum culto realizado em '+esc(anoSel)+' ainda.</p></div>')
    +'<h2>Músicas tocadas em '+esc(anoSel)+'</h2><input id="q" type="search" placeholder="Buscar música" value="'+esc(libQ)+'" aria-label="Buscar música"><div class="card list" id="libbox" style="margin-top:12px">'+libRows()+'</div>'
    +(comRep.length?'<div class="btns"><button class="btn" id="copyano">Copiar todos os repertórios de '+esc(anoSel)+'</button></div>':'');
}
/* ---------- Histórico por líder ---------- */
const slug = n => norm(n).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
function lideres(){
  const m = {};
  for(const c of cultos){ if(isVago(c.lider) || isNenhum(c.lider)) continue; const k = slug(c.lider); if(!k) continue;
    (m[k] = m[k] || {k, nome:c.lider.trim(), cultos:[]}).cultos.push(c); }
  return Object.values(m).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
}
function songsOf(cs){
  const m = {};
  for(const c of cs) for(const s of (R(c).musicas||[])){
    const k = norm(s.nome); if(!k) continue;
    const e = m[k] || (m[k] = {nome:s.nome.trim(), vezes:0, ultima:'', ultimoTom:'', tons:{}, link:''});
    e.vezes++; if(s.tom) e.tons[s.tom] = (e.tons[s.tom]||0)+1;
    if((c.data||'') >= e.ultima){ e.ultima = c.data||''; e.ultimoTom = s.tom||e.ultimoTom; if(s.link) e.link = s.link; }
  }
  return Object.values(m);
}
const tomDoLider = (lider, nome) => { if(!lider) return ''; const s = songsOf(cultos.filter(c=>slug(c.lider)===slug(lider))).find(x=>norm(x.nome)===norm(nome)); return s ? s.ultimoTom : ''; };
const liderLink = n => '<a class="lnk" href="#lider-'+esc(slug(n))+'">'+esc(n)+'</a>';
function viewLideres(){
  const ls = lideres();
  const meu = eu && ls.find(l=>l.k===slug(eu));
  const row = l => { const cs = l.cultos.filter(c=>c.data<=today()), comRep = l.cultos.filter(c=>nMus(c)).length, prox = l.cultos.filter(c=>c.data>today()).length;
    return '<a class="row" style="grid-template-columns:44px minmax(0,1fr) auto" href="#lider-'+esc(l.k)+'">'+av(l.nome)
      +'<div><div class="t">'+esc(l.nome)+'</div><div class="d">'+cs.length+(cs.length===1?' culto liderado':' cultos liderados')+(prox?' · '+prox+(prox===1?' próximo':' próximos'):'')+'</div></div><span class="pill">'+comRep+(comRep===1?' repertório':' repertórios')+'</span></a>'; };
  return '<h1>Líderes de adoração</h1><p class="sub">Cada líder consulta aqui os repertórios que já usou e em quais tons.</p>'
    +(meu?'<a class="card" style="display:block;text-decoration:none;margin-bottom:16px;border-color:var(--acc)" href="#lider-'+esc(meu.k)+'"><span class="tag" style="background:var(--acc)">Você</span><div style="font-weight:800;font-size:19px">Meu histórico como líder</div><div class="muted">'+nMusTotal(meu)+(nMusTotal(meu)===1?' música registrada':' músicas registradas')+' · ver tons usados →</div></a>':'')
    +(ls.length?'<div class="card list">'+ls.map(row).join('')+'</div>':'<div class="card empty"><p class="muted">Nenhum líder na escala ainda.</p></div>');
}
/* ---------- Membros (todos que servem no ministério) ---------- */
const NAIPES = ['Soprano','Contralto','Tenor','Barítono'];
const INSTR = ['Teclado','Guitarra','Violão','Baixo','Bateria'];   // instrumentos da escala; um músico pode tocar vários
const GRUPOS = ['Líder de adoração','Vocal','Instrumentista'];     // o que se atribui na Gestão
// naipes eram texto (um só) até a 2.12; agora são lista (um vocalista pode fazer vários)
const naipesDe = v => Array.isArray(v) ? v.filter(n=>NAIPES.includes(n)) : v ? [v] : [];
// Funções em texto: "Vocal (Tenor/Barítono) · Guitarra · Violão"
const funcsTxt = (e, lista) => (lista||e.funcs).map(f => f==='Vocal' && e.naipes.length ? 'Vocal ('+e.naipes.join('/')+')' : f).join(' · ');
const FUNC_EQ = ['Líder de adoração','Vocal','Teclado','Guitarra','Violão','Baixo','Bateria'];
function equipe(){
  // apelidos (só o escalador lê os cadastros): juntam nomes diferentes da mesma pessoa
  const alias = {}, nomeCad = {};
  const cad = membro && membro.nome && !membros.some(m=>m.nome===membro.nome) ? membros.concat([membro]) : membros;   // integrante lê só o próprio cadastro
  for(const m of cad){ if(!m.nome) continue; const k = slug(m.nome); nomeCad[k] = m.nome; for(const a of (m.apelidos||[])) if(slug(a)) alias[slug(a)] = k; }
  // nomes juntados pelo escalador (servem também para quem ainda não tem cadastro)
  for(const [k0, principal] of Object.entries((nomesCfg && nomesCfg.mesmos) || {})){ const kp = slug(principal); if(!kp || k0 === kp) continue;
    const alvo = alias[kp] || kp; if(!nomeCad[alvo]) nomeCad[alvo] = principal; if(!alias[k0]) alias[k0] = alvo; }
  const mapa = new Map();
  const pessoa = n => { const k0 = slug(n); const k = alias[k0] || k0; if(!k) return null;
    if(!mapa.has(k)) mapa.set(k, {k, nome:nomeCad[k]||n, nomes:new Set(), func:{}, cultos:new Map()});
    const e = mapa.get(k); e.nomes.add(n); return e; };
  const marca = (n, c, f) => { if(isVago(n) || isNenhum(n)) return; const e = pessoa(n); if(!e) return;
    e.func[f] = (e.func[f]||0) + 1; const x = e.cultos.get(c.id) || {c, f:[]}; if(!x.f.includes(f)) x.f.push(f); e.cultos.set(c.id, x); };
  for(const c of cultos){
    if(c.lider) marca(c.lider, c, 'Líder de adoração');
    for(const p of POS) marca((c.escala||{})[p], c, /^Vocal/.test(p) ? 'Vocal' : p);
  }
  for(const m of cad) if(m.nome){ const e = pessoa(m.nome); if(e) e.cad = m; }
  for(const n of Object.values((nomesCfg && nomesCfg.pessoas) || {})) if(n) pessoa(n);   // incluídos na Gestão (ainda sem escala nem cadastro)
  const decl = (nomesCfg && nomesCfg.funcoes) || {};
  const hoje = today();
  return [...mapa.values()].map(e => { const cs = [...e.cultos.values()].sort((a,b)=>(a.c.data||'').localeCompare(b.c.data||''));
    return {...e, nomes:[...e.nomes], lista:cs, prox:cs.filter(x=>(x.c.data||'')>=hoje), feitos:cs.filter(x=>(x.c.data||'')<hoje),
      decl:(decl[e.k]||[]).filter(f=>FUNC_EQ.includes(f)), naipes:naipesDe(((nomesCfg && nomesCfg.naipes) || {})[e.k]),
      funcs:FUNC_EQ.filter(f=>(decl[e.k]||[]).includes(f))}; })   // só o gestor define as funções (não vem da escala)
    .sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
}
const ehEu = e => e.nomes.some(isMe) || isMe(e.nome);
function viewEquipe(){
  const todos = equipe();
  const cont = f => todos.filter(e=>e.funcs.includes(f)).length;
  if(eqF !== 'todos' && !cont(eqF)) eqF = 'todos';
  const q = norm(eqQ);
  const lista = todos.filter(e => (eqF==='todos' || e.funcs.includes(eqF)) && (!q || e.nomes.concat(e.nome).some(n=>norm(n).includes(q))));
  const row = e => '<a class="row" style="grid-template-columns:44px minmax(0,1fr) auto" href="#pessoa-'+esc(e.k)+'">'+av(e.nome)
      +'<div><div class="t">'+esc(e.nome)+(ehEu(e)?' <span class="muted" style="font-weight:500">· você</span>':'')+'</div><div class="d">'+(e.funcs.length?esc(funcsTxt(e)):'<span class="mini">função não definida</span>')+'</div></div>'
      +'<span class="muted" aria-hidden="true">›</span></a>';
  return '<h1>Membros</h1><p class="sub">Todos que servem no ministério. Toque na pessoa para ver as escalas dela.</p>'
    +'<input id="eqq" type="search" placeholder="Buscar pessoa" value="'+esc(eqQ)+'" aria-label="Buscar pessoa">'
    +'<div class="chips" style="margin:12px 0 16px"><button class="chip'+(eqF==='todos'?' on':'')+'" data-eqf="todos">Todos · '+todos.length+'</button>'
    +FUNC_EQ.filter(cont).map(f=>'<button class="chip'+(eqF===f?' on':'')+'" data-eqf="'+esc(f)+'">'+esc(f==='Líder de adoração'?'Líderes':f)+' · '+cont(f)+'</button>').join('')+'</div>'
    +(lista.length?'<div class="card list">'+lista.map(row).join('')+'</div>':'<div class="card empty"><p class="muted">'+(todos.length?'Ninguém encontrado.':'Ninguém na escala ainda.')+'</p></div>');
}
// Escalador: dizer que dois nomes da escala são a mesma pessoa (grava em config/nomes; não altera a escala)
function blocoJuntar(e){
  const mesmos = (nomesCfg && nomesCfg.mesmos) || {};
  const juntados = e.nomes.filter(n => n !== e.nome && mesmos[slug(n)]);
  const outros = equipe().filter(x => x.k !== e.k);
  return '<details class="card" style="margin:0 0 14px"'+(juntados.length?' open':'')+'><summary style="cursor:pointer;font-weight:600">'+(juntados.length?'Nomes juntados':'Juntar com outro nome da escala')+'</summary>'
    +'<p class="muted" style="margin:10px 0">Ex.: "Zé" e "José Silva". Junta os dois aqui, sem mudar a escala. Não precisa de e-mail.</p>'
    +(juntados.length?'<div class="chips" style="margin:0 0 10px">'+juntados.map(n=>'<button class="chip" data-separar="'+esc(n)+'" title="Separar">'+esc(n)+' ✕</button>').join('')+'</div>':'')
    +(outros.length?'<div style="display:flex;gap:8px;flex-wrap:wrap"><select id="juntar-sel" style="flex:1;min-width:0"><option value="">Escolha o outro nome…</option>'+outros.map(x=>'<option value="'+esc(x.k)+'">'+esc(x.nome)+'</option>').join('')+'</select><button class="btn pri" data-juntar="'+esc(e.k)+'">Juntar</button></div>':'')
    +'</details>';
}
async function salvarMesmos(mesmos){ await salvarNomesCfg({mesmos}); }
function viewPessoa(k){
  const e = equipe().find(x=>x.k===k);
  if(!e) return '<a class="back" href="#equipe">← Membros</a><div class="card empty"><h1>Pessoa não encontrada</h1></div>';
  const linha = x => '<a class="row" href="#ver-'+esc(x.c.id)+'">'+dateBox(x.c)+'<div><div class="t">'+esc(titleOf(x.c))+' <span class="muted" style="font-weight:500">· '+esc(fmtShort(x.c.data))+'</span></div><div class="d">'+esc(x.f.join(' · '))+'</div></div><span></span></a>';
  const desde = e.lista.length ? fmtBig(e.lista[0].c.data) : '';
  const ultimos = e.feitos.slice(-10).reverse();
  const porMes = {}; for(const x of e.lista){ const m = (x.c.data||'').slice(0,7); if(m) porMes[m] = (porMes[m]||0) + 1; }
  const meses = Object.keys(porMes).sort().reverse(), maxMes = Math.max(1, ...Object.values(porMes));
  const mesAtual = today().slice(0,7);
  return '<a class="back" href="#equipe">← Membros</a>'
    +'<div style="display:flex;gap:14px;align-items:center;margin-bottom:6px">'+(podeFoto(e.nome)?'<button class="fotobtn" data-foto="'+esc(e.nome)+'" title="Foto de '+esc(e.nome)+'">'+av(e.nome,'lg')+'<span class="cam">📷</span></button>':av(e.nome,'lg'))+'<h1 style="margin:0">'+esc(e.nome)+'</h1></div>'
    +'<p class="sub">'+(e.funcs.length?esc(funcsTxt(e)):'Função ainda não definida pelo gestor')+(ehEu(e)?' · é você':'')+(e.nomes.length>1?'<br><span class="mini">Na escala também como: '+esc(e.nomes.filter(n=>n!==e.nome).join(', '))+'</span>':'')+'</p>'

    +'<div class="stats"><div class="stat"><b>'+e.feitos.length+'</b><span>'+(e.feitos.length===1?'culto servido':'cultos servidos')+'</span></div><div class="stat"><b>'+e.prox.length+'</b><span>'+(e.prox.length===1?'próxima escala':'próximas escalas')+'</span></div><div class="stat"><b>'+(desde?esc(desde.replace(/^\d+ /,'')):'—')+'</b><span>na escala desde</span></div></div>'
    +(meses.length?'<h2>Vezes escalado por mês</h2><div class="card" style="padding:6px 14px"><table><tbody>'+meses.map(m=>'<tr><td'+(m===mesAtual?' style="font-weight:700"':'')+'>'+esc(mesNome(m))+(m===mesAtual?' · este mês':'')+'</td><td style="width:40%"><span style="display:block;height:8px;border-radius:4px;background:var(--acc);opacity:.75;width:'+Math.round(porMes[m]/maxMes*100)+'%"></span></td><td class="n">'+porMes[m]+'</td></tr>').join('')+'</tbody></table></div>':'')
    +(e.funcs.length?'<h2>Funções</h2><div class="chips" style="margin:0">'+e.funcs.map(f=>'<span class="chip" style="cursor:default">'+esc(f==='Vocal'&&e.naipes.length?'Vocal ('+e.naipes.join('/')+')':f)+(e.func[f]?' · '+e.func[f]+'×':'')+'</span>').join('')+'</div>':'')
    +(e.func['Líder de adoração']||pode('acessos')?'<div class="btns">'+(e.func['Líder de adoração']?'<a class="btn" href="#lider-'+esc(slug((e.lista.find(x=>x.f.includes('Líder de adoração'))||{c:{}}).c.lider||e.nome))+'">Repertórios e tons como líder de adoração →</a>':'')+(pode('acessos')?'<a class="btn" href="#gestao-'+esc(e.k)+'">Editar funções e acesso</a>':'')+'</div>':'')
    +(e.prox.length?'<h2>Próximas escalas</h2><div class="card list">'+e.prox.map(linha).join('')+'</div>':'')
    +(ultimos.length?'<h2>Últimos cultos</h2><div class="card list">'+ultimos.map(linha).join('')+'</div>':'');
}
/* ---------- Acervo de músicas ---------- */
const ACF = [['nome','Música'],['artista','Artista / ministério'],['tom','Tom original'],['categoria','Classe (Louvor, Testemunho, Oração…)'],['andamento','Andamento (Rápida, Média, Lenta)'],['idade','Idade (Nova, Antiga…)'],['tema','Tema'],['lideres','Líderes que já ministram (separe por vírgula)'],['link','Link de referência (https://…)'],['cifra','Link da cifra (https://…)'],['obs','Observações']];
const acId = m => { const a = slug(m.nome); return a ? ('m-'+a+(m.artista&&slug(m.artista)?'--'+slug(m.artista):'')).slice(0,150).replace(/-+$/,'') : newId(); };
const base = n => norm(n).replace(/\s*\(.*$/,'').trim();
const acFind = nome => acervo.find(m=>norm(m.nome)===norm(nome)) || acervo.find(m=>base(m.nome)===base(nome));
function musicaBody(m){
  const lid = Array.isArray(m.lideres) ? m.lideres : String(m.lideres||'').split(/[,;]/);
  const b = {nome:String(m.nome||'').trim(), artista:String(m.artista||'').trim(), tom:String(m.tom||'').trim(), categoria:String(m.categoria||'').trim(), andamento:String(m.andamento||'').trim(), idade:String(m.idade||'').trim(), tema:String(m.tema||'').trim(), lideres:lid.map(x=>String(x).trim()).filter(Boolean), num:m.num||0, link:safeUrl(m.link), cifra:safeUrl(m.cifra), obs:String(m.obs||'').trim(), atualizado:Date.now()};
  return b;
}
async function saveMusica(id, m){ await db.collection('acervo').doc(id).set(musicaBody(m)); }
async function delMusica(id){ await db.collection('acervo').doc(id).delete(); }
const lidList = m => Array.isArray(m.lideres) ? m.lideres : [];
const lidTxt = m => lidList(m).join(', ');
function acSearch(q, f){
  q = norm(q); f = f || {};
  return acervo.filter(m=>(!f.cat || m.categoria===f.cat) && (!f.and || m.andamento===f.and) && (!f.lid || lidList(m).some(x=>norm(x)===norm(f.lid)))
    && (!q || norm([m.nome,m.artista,m.categoria,m.tema,lidTxt(m)].join(' ')).includes(q))).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
}
function acRows(){
  const l = acSearch(acQ, {cat:acCat, and:acAnd, lid:acLid}), hist = library('');
  if(!acervo.length) return '<p class="muted" style="padding:16px;margin:0">O acervo ainda está vazio.'+(pode('musicas')?' Importe a planilha abaixo ou adicione músicas uma a uma.':'')+'</p>';
  if(!l.length) return '<p class="muted" style="padding:16px;margin:0">Nenhuma música encontrada.</p>';
  return l.slice(0,150).map(m=>{ const h = hist.find(x=>norm(x.nome)===norm(m.nome)) || hist.find(x=>base(x.nome)===base(m.nome));
    return '<div class="lsong"><div><div class="sname">'+esc(m.nome)+'</div><div class="mini">'+[m.artista, m.categoria, m.andamento, m.idade, m.tema&&m.tema!==m.categoria?'tema '+m.tema:''].filter(Boolean).map(esc).join(' · ')+'</div>'
      +(lidList(m).length||h?'<div class="mini">'+(lidList(m).length?'Ministram: '+esc(lidTxt(m)):'')+(h?(lidList(m).length?' · ':'')+'tocada '+h.vezes+'× no app'+(h.tom?' (mais em <b>'+esc(h.tom)+'</b>)':''):'')+'</div>':'')
      +'<div class="links"><a href="'+esc(safeUrl(m.link)||ytSearch(m.nome+' '+(m.artista||'')))+'" target="_blank" rel="noopener">Ouvir</a><a href="'+esc(safeUrl(m.cifra)||cifra(m.nome+' '+(m.artista||'')))+'" target="_blank" rel="noopener">Cifra</a>'+(pode('musicas')?'<a href="#musica-'+esc(m.id)+'">Editar</a>':'')+'</div>'
      +(m.obs?'<div class="mini">'+esc(m.obs)+'</div>':'')+'</div><div class="tons">'+(m.tom?'<span class="ton" title="'+esc(keyName(m.tom))+'">'+esc(m.tom)+'</span>':'')+'</div></div>'; }).join('')
    + (l.length>150?'<p class="muted" style="padding:12px 16px;margin:0">Mostrando 150 de '+l.length+'. Refine a busca.</p>':'');
}
function repAcRows(q){
  const c = draft && cultos.find(x=>x.id===draft.id);
  const fn = c && c.lider ? norm(c.lider.split(' ')[0]) : '';
  const mine = m => fn && lidList(m).some(x=>norm(x)===fn);
  const l = acSearch(q).sort((a,b)=>(mine(b)?1:0)-(mine(a)?1:0)).slice(0, q ? 25 : 8);
  if(!l.length) return '<p class="muted" style="margin:6px 0">Nenhuma música encontrada.</p>';
  return l.map(m=>{ const t = (c && tomDoLider(c.lider, m.nome)) || m.tom || '';
    return '<div class="lsong" style="padding:9px 0"><div><div style="font-weight:600">'+esc(m.nome)+'</div><div class="mini">'+[mine(m)?'★ '+c.lider.split(' ')[0]+' já ministra':'', m.categoria, m.andamento].filter(Boolean).map(esc).join(' · ')+'</div></div>'
      +'<button type="button" class="btn" style="min-height:40px;padding:6px 12px" data-addsong="'+esc(m.nome)+'" data-addtom="'+esc(t)+'" data-addlink="'+esc(safeUrl(m.link))+'">+ '+(t?esc(t):'Adicionar')+'</button></div>'; }).join('')
    + (!q && acervo.length>8 ? '<p class="sem">Digite para buscar entre as '+acervo.length+' músicas.</p>' : '');
}
function viewAcervo(){
  const uniq = f => [...new Set(acervo.flatMap(f).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const cats = uniq(m=>[m.categoria]), ands = ['Rápida','Média','Lenta'].filter(a=>acervo.some(m=>m.andamento===a)), lids = uniq(m=>lidList(m));
  const chipRow = (lbl, attr, cur, vals) => vals.length ? '<div class="chips" style="align-items:center"><span class="muted" style="font-size:13px;font-weight:600;width:84px">'+lbl+'</span><button class="chip'+(cur?'':' on')+'" data-'+attr+'="">Todas</button>'+vals.map(v=>'<button class="chip'+(cur===v?' on':'')+'" data-'+attr+'="'+esc(v)+'">'+esc(v)+'</button>').join('')+'</div>' : '';
  const NOMES = Object.fromEntries(ACF);
  return '<h1>Músicas</h1><p class="sub">Acervo da igreja: '+(acervoEstado==='carregando'&&!acervo.length?'carregando…':acervo.length+' músicas para consultar e usar na montagem dos repertórios.')
    +(!pode('musicas')&&mode==='firebase'?' <button class="lnk" id="acatualizar" style="border:0;background:none;padding:0;cursor:pointer">Atualizar lista</button>':'')+'</p>'
    +(pode('musicas')?'<div class="btns" style="margin:0 0 14px"><a class="btn pri" href="#musica-nova">+ Adicionar música</a><a class="btn" href="#importar-musicas">Importar planilha</a></div>':'')
    +'<input id="acq" type="search" placeholder="Buscar por música, artista ou categoria" value="'+esc(acQ)+'" aria-label="Buscar no acervo">'
    +chipRow('Classe','accat',acCat,cats)+chipRow('Andamento','acand',acAnd,ands)+chipRow('Ministrada por','aclid',acLid,lids)
    +'<div class="card list" id="acbox" style="margin-top:12px">'+acRows()+'</div>';
}
function viewMusicaEdit(){
  const m = mdraft;
  return '<a class="back" href="#musicas">← Músicas</a><h1>'+(m.isNew?'Nova música':'Editar música')+'</h1>'
    +'<form id="mf" class="card" autocomplete="off">'+ACF.map(([k,l],i)=>'<label for="mf-'+k+'"'+(i?'':' style="margin-top:0"')+'>'+esc(l)+'</label>'+(k==='obs'?'<textarea id="mf-'+k+'" data-m="'+k+'" style="min-height:80px">'+esc(m[k]||'')+'</textarea>':'<input id="mf-'+k+'" data-m="'+k+'"'+(k==='tom'?' list="keyl"':'')+' value="'+esc(m[k]||'')+'">')).join('')
    +'<div class="btns"><button class="btn pri" type="submit">Salvar</button>'+(m.isNew?'':'<button type="button" class="btn warn" id="mdel">'+(delArm===m.id?'Toque de novo para remover':'Remover do acervo')+'</button>')+'</div></form>'
    +'<datalist id="keyl">'+KEYLIST.map(k=>'<option value="'+esc(k)+'">').join('')+'</datalist>';
}
const nMusTotal = l => l.cultos.reduce((a,c)=>a+nMus(c),0);
function viewLider(k){
  const l = lideres().find(x=>x.k===k);
  if(!l) return '<a class="back" href="#equipe">← Membros</a><div class="card empty"><h1>Líder não encontrado</h1></div>';
  const anos = [...new Set(l.cultos.map(c=>(c.data||'').slice(0,4)).filter(Boolean))].sort().reverse();
  if(ldAno !== 'tudo' && !anos.includes(ldAno)) ldAno = 'tudo';
  const cs = l.cultos.filter(c=>ldAno==='tudo' || (c.data||'').startsWith(ldAno)).sort((a,b)=>(b.data||'').localeCompare(a.data||''));
  const songs = songsOf(cs), comRep = cs.filter(c=>nMus(c));
  const q = norm(ldQ), lista = songs.filter(s=>!q || norm(s.nome).includes(q)).sort((a,b)=>b.vezes-a.vezes || a.nome.localeCompare(b.nome,'pt-BR'));
  const songsHtml = lista.length ? lista.map(s=>'<div class="lsong"><div><div class="sname">'+esc(s.nome)+'</div><div class="mini">'+s.vezes+'× · última em '+esc(fmtShort(s.ultima))+(s.ultimoTom?' no tom <b>'+esc(s.ultimoTom)+'</b>':'')+' · <a class="lnk" href="'+esc(safeUrl(s.link)||ytSearch(s.nome))+'" target="_blank" rel="noopener">Ouvir</a></div></div>'
      +'<div class="tons">'+(Object.keys(s.tons).length?Object.entries(s.tons).sort((a,b)=>b[1]-a[1]).map(([t,n])=>'<span class="ton" title="'+esc(keyName(t))+'">'+esc(t)+(n>1?'<small>×'+n+'</small>':'')+'</span>').join(''):'<span class="muted">sem tom</span>')+'</div></div>').join('')
    : '<p class="muted" style="padding:16px;margin:0">'+(q?'Nenhuma música com esse nome.':'Nenhum repertório registrado neste período.')+'</p>';
  return '<a class="back" href="#equipe">← Membros</a>'
    +(podeFoto(l.nome)?'<div style="display:flex;gap:14px;align-items:center;margin-bottom:6px"><button class="fotobtn" data-foto="'+esc(l.nome)+'" title="Foto de '+esc(l.nome)+'">'+av(l.nome,'lg')+'<span class="cam">📷</span></button><h1 style="margin:0">'+esc(l.nome)+'</h1></div>':'<h1>'+esc(l.nome)+'</h1>')
    +'<p class="sub">Histórico como líder de adoração'+(isMe(l.nome)?' · é você':'')+'</p>'
    +'<div class="chips" style="margin:0 0 16px"><button class="chip'+(ldAno==='tudo'?' on':'')+'" data-ldano="tudo">Todos os anos</button>'+anos.map(a=>'<button class="chip'+(a===ldAno?' on':'')+'" data-ldano="'+esc(a)+'">'+esc(a)+'</button>').join('')+'</div>'
    +'<div class="stats"><div class="stat"><b>'+cs.filter(c=>c.data<=today()).length+'</b><span>cultos liderados</span></div><div class="stat"><b>'+comRep.length+'</b><span>repertórios</span></div><div class="stat"><b>'+songs.length+'</b><span>músicas diferentes</span></div></div>'
    +'<h2>Músicas e tons usados</h2><input id="ldq" type="search" placeholder="Buscar música" value="'+esc(ldQ)+'" aria-label="Buscar música do líder"><div class="card list" id="ldbox" style="margin-top:12px">'+songsHtml+'</div>'
    +'<h2>Repertórios por culto</h2>'
    +(cs.length?'<div class="card list">'+cs.map(c=>'<a class="row" href="#ver-'+esc(c.id)+'">'+dateBox(c)+'<div><div class="t">'+esc(titleOf(c))+' <span class="muted" style="font-weight:500">· '+esc(fmtShort(c.data))+(c.data>today()?' · próximo':'')+'</span></div><div class="d">'+(nMus(c)?R(c).musicas.map(s=>esc(s.nome)+(s.tom?' <b style="color:var(--key)">'+esc(s.tom)+'</b>':'')).join(' · '):'sem repertório registrado')+'</div></div><span></span></a>').join('')+'</div>':'')
    +(comRep.length?'<div class="btns"><button class="btn" id="copylider">Copiar meus repertórios</button></div>':'');
}
const CFGF = [['horarios','Horários'],['prazos','Envio do repertório'],['apoio','Equipe de apoio que consulta o repertório'],['recs','Recomendações gerais']];
function viewAvisos(){
  const cf = config || {};
  if(cfgDraft) return '<a class="back" href="#avisos" id="cfgx">← Cancelar</a><h1>Editar avisos</h1><form id="cf" class="card"><label for="cf-igreja" style="margin-top:0">Nome do ministério</label><input id="cf-igreja" data-c="igreja" value="'+esc(cfgDraft.igreja||'')+'">'
    +CFGF.map(([k,l])=>'<label for="cf-'+k+'">'+esc(l)+' · um item por linha</label><textarea id="cf-'+k+'" data-c="'+k+'">'+esc((cfgDraft[k]||[]).join('\n'))+'</textarea>').join('')
    +'<div class="btns"><button class="btn pri" type="submit">Salvar avisos</button></div></form>';
  const has = CFGF.some(([k])=>(cf[k]||[]).length);
  return '<h1>Avisos</h1><p class="sub">Combinados do ministério, sempre à mão.</p>'
    +(has?CFGF.filter(([k])=>(cf[k]||[]).length).map(([k,l])=>'<h2>'+esc(l)+'</h2><div class="card"><ul class="avisos">'+cf[k].map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>').join(''):'<div class="card empty"><p class="muted">Nenhum aviso cadastrado.</p></div>')
    +(pode('avisos')?'<div class="btns"><button class="btn" id="cfged">Editar avisos</button></div>':'')
    +(pode('avisos')&&tgCfg&&tgCfg.bot&&authUser?'<h2>Comunicado pelo Telegram</h2><div class="card"><p class="mini" style="margin-top:0">Vai para todos que ligaram o Telegram ('+tgLig.length+' hoje). Toque duas vezes para enviar.</p><label for="notiftxt" style="margin-top:0">Mensagem</label><textarea id="notiftxt" data-ntk="todos" rows="3" placeholder="Ex.: reunião geral do ministério no sábado às 15h">'+esc(notifTxt.todos||'')+'</textarea><div class="btns">'+botaoNotif('mensagem','Enviar para todos','todos',' pri')+'</div></div>':'')
    +'<h2>Quem pode fazer o quê</h2><div class="card" style="padding:6px 14px"><table><tbody>'
    +'<tr><td><b>Gestor do App</b></td><td>Monta e altera a escala, importa arquivos, cuida das músicas, dos avisos e de quem tem acesso</td></tr>'
    +'<tr><td><b>Integrante</b></td><td>Confirma presença e publica o repertório quando for líder</td></tr>'
    +'<tr><td><b>Consulta</b></td><td>Vê escala, repertórios, histórico e avisos (som, projeção, LIBRAS…)</td></tr>'
    +'</tbody></table></div>';
}

/* ---------- Login, acesso e conta ---------- */
const ICO = {
  users:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6c2.4.3 4.2 2 4.9 4.9"/></svg>',
  up:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg>',
  down:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg>',
  gear:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'};
ICO.tg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M21.5 3.5 2.8 10.7c-.9.4-.9 1.6 0 1.9l4.7 1.6 1.8 5.6c.2.7 1.1.9 1.6.4l2.7-2.5 4.8 3.5c.6.4 1.4.1 1.6-.6l3.2-15.3c.2-.9-.7-1.6-1.7-1.3Z"/><path d="m7.5 14.2 9.8-7.1-7.3 8.4"/></svg>';
const icoBox = k => '<span class="avt" style="background:var(--accsoft);color:var(--acc)">'+ICO[k]+'</span>';
const PAPEIS = {escalador:'Gestor do App', integrante:'Integrante', consulta:'Consulta'};
// Permissões extras que o Gestor do App pode dar a um Integrante (o Gestor do App já tem todas)
const PERMS = {escala:'Montar a escala', musicas:'Gerenciar músicas', acessos:'Gerenciar acessos', avisos:'Editar avisos'};
const DESC_PERM = {escala:'Criar e editar cultos, importar a escala, editar qualquer repertório e avisar a banda',
  musicas:'Adicionar, editar e importar músicas do acervo',
  acessos:'Aprovar pedidos, perfis Integrante e Consulta, funções no culto e fotos',
  avisos:'Editar a tela Avisos e mandar comunicados para todos'};
const permsDe = m => !m ? [] : m.papel === 'escalador' ? Object.keys(PERMS) : m.papel === 'integrante' ? (m.permissoes||[]).filter(x=>PERMS[x]) : [];
function pode(x){ return isAdmin || (canMember && permsDe(membro).includes(x)); }
function podeGestao(){ return isAdmin || Object.keys(PERMS).some(pode); }
function viewLogin(){
  const nome = CFG.nomeMinisterio || 'NV Music Jacarepaguá';
  const G = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const item = (ico, t) => '<li><span class="li-ico">'+ico+'</span>'+t+'</li>';
  return '<section class="login">'
    +'<div class="capa"><img src="capa.jpg?v=1" alt="Equipe do '+esc(nome)+'" data-somecapa>'
    +'<div class="capa-txt"><span class="capa-tag">Ministério de Música</span><h1>'+esc(nome)+'</h1><p>Escala, repertórios e avisos do louvor em um só lugar.</p></div></div>'
    +'<div class="card logincard">'
    +'<button class="btn gbtn" id="entrar">'+G+'<span>Entrar com Google</span></button>'
    +'<ul class="lfeat">'+item(CAL,'Sua escala do mês, com seu lugar em destaque')+item('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>','Repertórios com tons, links e observações do líder')+item('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>','Horários e avisos do ministério')+'</ul>'
    +'<p class="sem" style="text-align:center">Primeiro acesso? Depois de entrar, o responsável pela escala libera seu acesso.</p></div></section>';
}
function viewPendente(){
  return '<div class="card empty" style="margin-top:20px"><h1>Acesso aguardando liberação</h1><p class="muted">Você entrou como <b>'+esc(authUser&&authUser.email)+'</b>. Seu pedido já foi enviado; assim que o responsável pela escala liberar, esta tela muda sozinha.</p>'
    +'<div class="btns" style="justify-content:center"><button class="btn" id="sair">Sair</button></div></div>';
}
/* ---------- Fotos de perfil ---------- */
function podeFoto(nome){ return !!nome && (pode('acessos') || (canMember && membro && norm(membro.nome) === norm(nome))); }
function botoesFoto(nome){
  const tem = !!fotos[slug(nome)];
  return '<button class="btn" data-foto="'+esc(nome)+'">📷 '+(tem?'Trocar foto':'Adicionar foto')+'</button>'
    +(tem?'<button class="btn" data-semfoto="'+esc(nome)+'">'+(delArm==='f:'+slug(nome)?'Toque de novo para remover':'Remover')+'</button>':'');
}
// Quem aparece na escala mas ainda não tem cadastro: o escalador já pode pôr a foto
const fotoPropria = () => !!(authUser && membro && membro.nome && canMember);
function cardFoto(){
  if(!authUser || !membro || !membro.nome || !canMember) return '';
  return '<h2>Sua foto</h2><div class="card"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">'+av(membro.nome,'lg')
    +'<div><div style="font-weight:600">'+esc(membro.nome)+'</div><div class="mini">Aparece na escala, na agenda e para os líderes de adoração.</div></div></div>'
    +'<div class="btns">'+botoesFoto(membro.nome)+'</div></div>';
}
// Recorta no centro, reduz para 320×320 e comprime (cabe folgado num documento do Firestore)
async function prepararFoto(arquivo){
  const url = URL.createObjectURL(arquivo);
  try{
    const img = await new Promise((ok, erro)=>{ const i = new Image(); i.onload = ()=>ok(i); i.onerror = ()=>erro(new Error('Não consegui abrir essa imagem. Use JPG ou PNG.')); i.src = url; });
    const lado = Math.min(img.naturalWidth, img.naturalHeight), T = 320;
    const cv = document.createElement('canvas'); cv.width = T; cv.height = T;
    const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0,0,T,T);
    cx.drawImage(img, (img.naturalWidth-lado)/2, (img.naturalHeight-lado)/2, lado, lado, 0, 0, T, T);
    let q = 0.82, d = cv.toDataURL('image/jpeg', q);
    while(d.length > 120000 && q > 0.4){ q -= 0.12; d = cv.toDataURL('image/jpeg', q); }
    return d;
  } finally { URL.revokeObjectURL(url); }
}
async function salvarFoto(nome, arquivo){
  if(!podeFoto(nome)){ toast('Você só pode trocar a sua própria foto.'); return; }
  toast('Preparando a foto…', 8000);
  let d; try{ d = await prepararFoto(arquivo); }catch(e){ toast(e.message, 5000); return; }
  if(await guarded(()=>db.doc('fotos/'+slug(nome)).set({nome, img:d, por:authUser.email.toLowerCase(), em:Date.now()}), 'Foto salva')){ fotos[slug(nome)] = d; render(); }
}
function cardTelegram(){
  if(!authUser) return '';
  const bot = tgCfg && tgCfg.bot;
  if(!bot) return isAdmin ? '<h2>Avisos no Telegram</h2><div class="card"><p class="muted" style="margin:0">Ainda não configurado. Quando o robô rodar pela primeira vez, o botão <b>Conectar Telegram</b> aparece aqui para todos.</p></div>' : '';
  if(tgMeu) return '<h2>Avisos no Telegram</h2><div class="card"><div style="display:flex;gap:12px;align-items:center">'+icoBox('tg')+'<div><div style="font-weight:600">Conectado</div><div class="mini">Você recebe os avisos no Telegram'+(tgMeu.usuario?' (@'+esc(tgMeu.usuario)+')':'')+'.</div></div></div>'
    +'<div class="btns"><a class="btn" href="https://t.me/'+esc(bot)+'" target="_blank" rel="noopener">Abrir o robô</a><button class="btn" id="tgdesligar">'+(delArm==='tg'?'Toque de novo para desconectar':'Desconectar')+'</button></div></div>';
  const oque = papel === 'consulta' ? 'o repertório de cada culto assim que for publicado' : 'quando você entrar na escala, o repertório dos seus cultos e um lembrete na véspera';
  return '<h2>Avisos no Telegram</h2><div class="card"><div style="display:flex;gap:12px;align-items:center">'+icoBox('tg')+'<div><div style="font-weight:600">Receba os avisos no celular</div><div class="mini">Pelo Telegram: '+oque+'.</div></div></div>'
    +(tgCodigo
      ? '<p style="margin:14px 0 0">Agora abra o Telegram e toque em <b>Iniciar</b>. A confirmação chega em alguns minutos.</p><div class="btns"><a class="btn pri" href="https://t.me/'+esc(bot)+'?start='+esc(tgCodigo)+'" target="_blank" rel="noopener">Abrir o Telegram</a></div>'
      : '<div class="btns"><button class="btn pri" id="tgconectar">Conectar Telegram</button></div>')
    +'</div>';
}
function viewConta(){
  const ps = pessoas();
  return '<h1>Minha conta</h1><h2>Meu perfil</h2>'
    +'<div class="card"><div class="who2" style="display:flex;gap:12px;align-items:center">'+(fotoPropria()?'<button class="fotobtn" data-foto="'+esc(membro.nome)+'" title="Trocar foto">'+av(membro.nome)+'<span class="cam">📷</span></button>':av(eu||(authUser&&authUser.displayName)||'?'))+'<div><div style="font-weight:700">'+esc((membro&&membro.nome)||(authUser&&authUser.displayName)||'Visitante')+'</div><div class="muted" style="font-size:14px">'+esc(authUser?authUser.email:'Modo demonstração')+' · '+esc(PAPEIS[papel]||papel)+'</div></div></div>'
    +(mode==='local'?'<label>Simular perfil (só na demonstração)</label><div class="chips">'+Object.keys(PAPEIS).map(p=>'<button class="chip'+(papel===p?' on':'')+'" data-simular="'+p+'">'+PAPEIS[p]+'</button>').join('')+'</div>':'')
    +(authUser?'<div class="btns">'+(fotoPropria()?botoesFoto(membro.nome):'')+'<button class="btn" id="sair">Sair</button></div>':'')+'</div>'
    +cardTelegram()
    +(membro&&membro.nome?'':'<h2>Quem sou eu na escala?</h2><p class="sub">Escolha seu nome para o app destacar seus cultos e funções'+(membro&&membro.nome?' (padrão: '+esc(membro.nome)+')':'')+'.</p>'
    +'<input id="euq" type="search" placeholder="Buscar seu nome" aria-label="Buscar seu nome"><div class="pick" id="pick">'+ps.map(n=>'<button data-eu="'+esc(n)+'"'+(isMe(n)?' style="border:2px solid var(--acc)"':'')+'>'+esc(n)+'</button>').join('')+'</div>'
    +'<div class="btns"><button class="btn" data-eu="">'+(eu?'Não estou na escala':'Só quero consultar')+'</button></div>')
    +'<h2>Sobre o app</h2><p class="sub" style="margin-top:-6px">Versão '+APP_VERSION+'</p><div class="card">'+NOVIDADES.slice(0,3).map(n=>'<p style="margin:0 0 6px"><b>Versão '+esc(n.versao)+'</b> <span class="muted">· '+esc(fmtShort(n.data))+'</span></p><ul class="avisos" style="margin-bottom:12px">'+n.itens.map(i=>'<li>'+esc(i)+'</li>').join('')+'</ul>').join('')+'</div>';
}
/* ---------- Gestão de acessos (escalador): funções no ministério + perfil no app ---------- */
let gsQ = '', gsV = 'funcoes', gsFunc = 'Vocal', gsPend = {}, gsTodos = false;   // gsTodos: lista aberta mesmo sem busca   // gsPend: marcações ainda não salvas ('Vocal|slug' -> {on, subs})   // gsFunc: um de GRUPOS
const DESC_PAPEL = {escalador:'Monta a escala e mexe em tudo', integrante:'Confirma presença; publica o repertório quando é líder de adoração', consulta:'Só consulta'};
function viewGestao(){
  const todos = equipe(), q = norm(gsQ);
  const lista = todos.filter(e => !q || e.nomes.concat(e.nome).some(n=>norm(n).includes(q)) || (e.cad && e.cad.id.includes(q)));
  const semNome = membros.filter(m => !m.nome);
  const row = e => '<a class="row" style="grid-template-columns:44px minmax(0,1fr) auto" href="#gestao-'+esc(e.k)+'">'+av(e.nome)
    +'<div><div class="t">'+esc(e.nome)+'</div><div class="d">'+(e.cad?esc(e.cad.id)+(tgCfg&&tgCfg.bot?(tgLig.includes(e.cad.id)?' · <span style="color:var(--ok,#2e9e6b)">Telegram ✓</span>':' · <span class="mini">sem Telegram</span>'):''):'<span class="mini">sem acesso ao app</span>')+'</div></div>'
    +'<span class="pill'+(e.cad?'':' pend')+'">'+esc(e.cad?(PAPEIS[e.cad.papel]||e.cad.papel)+(e.cad.papel==='integrante'&&permsDe(e.cad).length?' +'+permsDe(e.cad).length:''):'Sem acesso')+'</span></a>';
  const temG = e => gsFunc==='Instrumentista' ? e.funcs.some(f=>INSTR.includes(f)) : e.funcs.includes(gsFunc);
  const chipS = (k, val, on, txt) => '<label class="chip" style="display:inline-flex;gap:5px;align-items:center;margin:0;padding:4px 10px;font-size:13px"><input type="checkbox" name="gs-sub" data-k="'+esc(k)+'" value="'+esc(val)+'"'+(on?' checked':'')+' style="width:auto;min-height:0">'+esc(txt)+'</label>';
  const linhaF = e => { const id = 'gp-'+e.k, pend = gsPend[gsFunc+'|'+e.k];
    const on = pend ? pend.on : temG(e), subOn = v => pend ? pend.subs.includes(v) : gsFunc==='Vocal' ? e.naipes.includes(v) : e.funcs.includes(v);
    const info = '';   // sem contagem de escalas aqui: só as opções
    const subs = gsFunc==='Vocal' ? NAIPES.map(n=>chipS(e.k, n, subOn(n), n)).join('')
      : gsFunc==='Instrumentista' ? INSTR.map(i=>chipS(e.k, i, subOn(i), i)).join('') : '';
    const ok = '<button type="button" class="btn pri" data-gsok="'+esc(e.k)+'">OK</button>';
    return '<div class="row" style="grid-template-columns:24px 44px minmax(0,1fr) auto;align-items:center;row-gap:8px"><input type="checkbox" id="'+esc(id)+'" name="gs-pess" value="'+esc(e.k)+'"'+(on?' checked':'')+' style="width:22px;min-height:22px;margin:0">'
      +'<button type="button" class="fotobtn" data-foto="'+esc(e.nome)+'" title="Foto de '+esc(e.nome)+'" aria-label="Trocar a foto de '+esc(e.nome)+'">'+av(e.nome)+'<span class="cam">📷</span></button>'
      +'<div><label for="'+esc(id)+'" style="margin:0;cursor:pointer;font-weight:inherit"><div class="t">'+esc(e.nome)+'</div>'+(info?'<div class="d">'+info+'</div>':'')+'</label>'
      +'</div>'+ok+(subs?'<div class="chips" data-subs="'+esc(e.k)+'" style="grid-column:3/5;margin:-4px 0 0;gap:6px"'+(on?'':' hidden')+'>'+subs+'</div>':'')+'</div>'; };
  const comF = todos.filter(temG).length;
  const dica = gsFunc==='Vocal' ? 'Marque quem canta; ao marcar, aparecem os naipes (pode escolher mais de um).'
    : gsFunc==='Instrumentista' ? 'Marque quem toca; ao marcar, aparecem os instrumentos (pode escolher mais de um).' : 'Marque quem é líder de adoração.';
  // quem já está marcado aparece primeiro; os demais abaixo, para incluir alguém novo
  const listaF = [...lista].sort((a,b)=>(temG(b)-temG(a)) || a.nome.localeCompare(b.nome,'pt-BR'));
  const mostrar = gsTodos || !!gsQ.trim();
  const btnTodos = '<label class="chip" style="display:inline-flex;gap:6px;align-items:center;margin:0;white-space:nowrap"><input type="checkbox" id="gs-todos"'+(gsTodos?' checked':'')+' style="width:auto;min-height:0">Mostrar todos</label>';
  const dicaVazia = n => '<div class="card empty"><p class="muted" style="margin:0">'+n+'. Busque uma pessoa pelo nome ou marque <b>Mostrar todos</b>.</p></div>';
  const vistaF = '<h2>Funções no culto</h2><p class="sub" style="margin-top:-6px">Quem faz o quê nos cultos. Não muda o que a pessoa pode fazer no app.</p>'
    +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><select id="gs-func" aria-label="Função" style="flex:1;min-width:160px">'+GRUPOS.map(f=>'<option'+(f===gsFunc?' selected':'')+'>'+f+'</option>').join('')+'</select>'
    +'<input id="gsq" type="search" placeholder="Buscar pessoa" value="'+esc(gsQ)+'" aria-label="Buscar pessoa" style="flex:1;min-width:160px">'+btnTodos+'</div>'
    +(!mostrar ? dicaVazia(comF+' '+(comF===1?'pessoa':'pessoas')+' em '+esc(gsFunc)) :
    '<p class="mini" style="margin:0 0 8px">'+dica+' Toque em OK para salvar só aquela pessoa, ou em Salvar alterações para todas.</p>'
    +(listaF.filter(temG).length?'<div class="card list">'+listaF.filter(temG).map(linhaF).join('')+'</div>':'<div class="card empty"><p class="muted">'+(gsQ?'Ninguém encontrado.':'Ninguém marcado ainda.')+'</p></div>')
    +'<div class="btns" style="justify-content:center"><button class="btn pri" data-gsfsalvar="1">Salvar alterações</button></div>'
    +(listaF.filter(e=>!temG(e)).length?'<details class="card" style="margin-top:12px"'+(gsQ?' open':'')+'><summary style="cursor:pointer;font-weight:600">Incluir outra pessoa em '+esc(gsFunc)+' ('+listaF.filter(e=>!temG(e)).length+')</summary><div class="list" style="margin-top:8px">'+listaF.filter(e=>!temG(e)).map(linhaF).join('')+'</div></details>':'')
    )+'<p class="mini" style="margin:12px 0 0">Todos que já estiveram na escala são músicos: quem cantou é Vocal e quem tocou é Instrumentista. <button class="btn" data-completar="1" style="margin-left:4px">Completar pela escala</button></p>';
  const vistaA = (pedidos.length?'<h2>Pedidos de acesso ('+pedidos.length+')</h2><div class="card list">'+pedidos.map(p=>'<div style="padding:12px 16px"><div style="display:flex;gap:12px;align-items:center">'+av(p.nome||p.id)+'<div><div style="font-weight:600">'+esc(p.nome||'')+'</div><div class="mini">'+esc(p.id)+'</div></div></div><div class="btns" style="margin-top:10px"><button class="btn pri" data-aprovar="'+esc(p.id)+'" data-papelnovo="integrante">Integrante</button><button class="btn" data-aprovar="'+esc(p.id)+'" data-papelnovo="consulta">Consulta</button><button class="ico" data-recusar="'+esc(p.id)+'" aria-label="Recusar">✕</button></div></div>').join('')+'</div>':'')
    +'<h2>Acesso ao app ('+todos.filter(e=>e.cad).length+' com acesso'+(tgCfg&&tgCfg.bot?' · '+membros.filter(m=>tgLig.includes(m.id)).length+' no Telegram':'')+')</h2><p class="sub" style="margin-top:-6px">Quem entra no app, com qual perfil e se recebe os avisos no Telegram. Não muda a função no culto.</p>'
    +'<div style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><input id="gsq" type="search" placeholder="Buscar por nome ou e-mail" value="'+esc(gsQ)+'" aria-label="Buscar pessoa" style="flex:1;min-width:0">'+btnTodos+'</div>'
    +(tgCfg&&tgCfg.bot?'<p class="mini" style="margin:0 0 10px">'+membros.filter(x=>tgLig.includes(x.id)).length+' de '+membros.length+' com acesso já conectaram o Telegram. Quem aparece com "sem Telegram" não recebe os avisos.</p>':'')
    +(!mostrar ? dicaVazia(todos.length+' pessoas') : lista.length?'<div class="card list">'+lista.map(row).join('')+'</div>':'<div class="card empty"><p class="muted">Ninguém encontrado.</p></div>')
    +'@@RESTO@@';
  return '<h1>Gestão</h1><p class="sub">Funções no culto, acesso ao app, importação e manutenção.</p>'
    +(pode('escala')||pode('musicas')||isAdmin?'<div class="card list">'
      +(pode('escala')||pode('musicas')?'<a class="row" href="#importar-'+(pode('escala')?'escala':'musicas')+'">'+icoBox('up')+'<div><div class="t">Importar dados</div><div class="d">'+(isAdmin?'Escala, músicas, carga inicial e backup':[pode('escala')?'Escala':'',pode('musicas')?'Músicas':''].filter(Boolean).join(' e '))+'</div></div><span class="pill">›</span></a>':'')
      +(isAdmin?'<a class="row" href="#sistema">'+icoBox('gear')+'<div><div class="t">Versão e manutenção</div><div class="d">Versão '+APP_VERSION+(meta&&meta.schema<SCHEMA_VERSION?' · atualização de dados pendente':'')+'</div></div><span class="pill'+(meta&&meta.schema<SCHEMA_VERSION?' pend':'')+'">›</span></a>':'')+'</div>':'')
    +(!pode('acessos')?'':'<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:20px 0 4px"><div class="seg" role="tablist"><button role="tab" aria-selected="'+(gsV==='funcoes')+'" class="'+(gsV==='funcoes'?'on':'')+'" data-gsv="funcoes">Funções no culto</button><button role="tab" aria-selected="'+(gsV==='acessos')+'" class="'+(gsV==='acessos'?'on':'')+'" data-gsv="acessos">Acesso ao app'+(pedidos.length?' · '+pedidos.length:'')+'</button></div><a class="btn pri" href="#gestao-novo" style="margin-left:auto">+ Novo membro</a></div>'
    +(gsV==='funcoes' ? vistaF : vistaA.replace('@@RESTO@@', ''
    +(semNome.length?'<h2>Cadastros sem nome ('+semNome.length+')</h2><p class="sub" style="margin-top:-6px">Coloque o nome como aparece na escala.</p><div class="card list">'+semNome.map(m=>'<div class="row" style="grid-template-columns:44px minmax(0,1fr) auto">'+av(m.id)+'<div><div class="t">'+esc(m.id)+'</div><div class="d">'+esc(PAPEIS[m.papel]||m.papel||'')+'</div></div><span></span><div style="grid-column:2/4;display:flex;gap:8px"><input data-nomecad="'+esc(m.id)+'" list="pesl2" placeholder="Nome como aparece na escala" style="flex:1;min-width:0"><button class="btn pri" data-salvanome="'+esc(m.id)+'">OK</button></div></div>').join('')+'</div><datalist id="pesl2">'+pessoas().map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist>':'')

    +'<h2>Consulta aberta</h2><div class="card"><label style="display:flex;gap:10px;align-items:center;margin:0;font-weight:500"><input type="checkbox" id="consultaAberta" style="width:22px;min-height:22px"'+(acessoCfg&&acessoCfg.consultaAberta?' checked':'')+'> Qualquer pessoa com conta Google pode consultar (sem precisar de aprovação)</label><p class="sem">Desligado: só quem tem acesso liberado vê o app.</p></div>')));
}
function viewGestaoPessoa(k){
  const e = equipe().find(x=>x.k===k);
  if(!e) return '<a class="back" href="#gestao">← Gestão</a><div class="card empty"><h1>Pessoa não encontrada</h1></div>';
  const m = e.cad, sou = !!(m && authUser && m.id === authUser.email.toLowerCase());
  const marcadas = e.funcs;
  const chk = (name, val, on, txt, tipo) => '<label class="chip" style="display:inline-flex;gap:6px;align-items:center;margin:0"><input type="'+(tipo||'checkbox')+'" name="'+name+'" value="'+esc(val)+'"'+(on?' checked':'')+' style="width:auto;min-height:0">'+esc(txt)+'</label>';
  const papelAtual = m ? m.papel : 'integrante';
  return '<a class="back" href="#gestao">← Gestão</a>'
    +'<div style="display:flex;gap:14px;align-items:center;margin-bottom:6px"><button class="fotobtn" data-foto="'+esc(e.nome)+'" title="Foto de '+esc(e.nome)+'">'+av(e.nome,'lg')+'<span class="cam">📷</span></button><div><h1 style="margin:0">'+esc(e.nome)+'</h1><a class="mini" href="#pessoa-'+esc(e.k)+'">Ver escalas →</a></div></div>'
    +'<h2>Funções no culto</h2><div class="card"><p class="muted" style="margin-top:0">Marque o que a pessoa faz no louvor. Só o gestor define. Aparece na aba Membros.</p>'
    +'<div class="chips" style="margin:0">'+chk('g-func','Líder de adoração', marcadas.includes('Líder de adoração'), 'Líder de adoração'+(e.func['Líder de adoração']?' · '+e.func['Líder de adoração']+'×':''))
      +chk('g-func','Vocal', marcadas.includes('Vocal'), 'Vocal'+(e.func['Vocal']?' · '+e.func['Vocal']+'×':''))
      +chk('g-func','Instrumentista', marcadas.some(f=>INSTR.includes(f)), 'Instrumentista')+'</div>'
    +'<div id="g-naipe"'+(marcadas.includes('Vocal')?'':' hidden')+'><label style="margin-top:14px">Naipe vocal <span class="mini">(pode marcar mais de um)</span></label><div class="chips" style="margin:0">'
      +NAIPES.map(n=>chk('g-naipe', n, e.naipes.includes(n), n)).join('')+'</div></div>'
    +'<div id="g-instr"'+(marcadas.some(f=>INSTR.includes(f))?'':' hidden')+'><label style="margin-top:14px">Instrumento <span class="mini">(pode marcar mais de um)</span></label><div class="chips" style="margin:0">'
      +INSTR.map(i=>chk('g-instr', i, marcadas.includes(i), i+(e.func[i]?' · '+e.func[i]+'×':''))).join('')+'</div></div>'
    +'<p class="sem">O número ao lado mostra quantas vezes a pessoa já esteve na escala nessa função.</p></div>'
    +'<h2>Acesso ao app</h2><div class="card">'
    +(m?'<p style="margin-top:0"><b>'+esc(m.id)+'</b></p>'+(tgCfg&&tgCfg.bot?(tgLig.includes(m.id)?'<p class="mini" style="margin:-6px 0 8px;color:var(--ok,#2e9e6b)">✓ Telegram conectado: recebe os avisos</p>':'<p class="mini" style="margin:-6px 0 8px">✗ Telegram não conectado: não recebe os avisos. Peça para a pessoa entrar no app, abrir Minha conta e tocar em "Conectar Telegram".</p>'):'')
       :'<p class="muted" style="margin-top:0">Ainda não tem acesso ao app. Para liberar, informe o e-mail Google dela.</p><label for="g-email" style="margin-top:0">E-mail (Google)</label><input id="g-email" type="email" placeholder="nome@gmail.com">')
    +'<div style="display:grid;gap:8px;margin-top:12px">'+Object.keys(PAPEIS).map(p=>'<label style="display:flex;gap:10px;align-items:flex-start;margin:0;font-weight:500"><input type="radio" name="g-papel" value="'+p+'"'+(papelAtual===p?' checked':'')+((sou&&p!=='escalador')||(!isAdmin&&(p==='escalador'||papelAtual==='escalador'))?' disabled':'')+' style="width:20px;min-height:20px;margin-top:2px"><span><b>'+PAPEIS[p]+'</b><br><span class="mini">'+esc(DESC_PAPEL[p])+'</span></span></label>').join('')+'</div>'
    +(sou?'<p class="sem">Você não pode tirar o seu próprio perfil de gestor do app.</p>':'')
    +(!isAdmin&&papelAtual==='escalador'?'<p class="sem">Só um gestor do app muda o perfil de outro gestor.</p>':'')
    +'<div id="g-perms"'+(papelAtual==='integrante'?'':' hidden')+'><label style="margin-top:14px">Permissões extras do integrante</label><p class="mini" style="margin:0 0 8px">Marque quantas quiser. O gestor do app já tem todas.</p><div style="display:grid;gap:8px">'
      +Object.keys(PERMS).map(x=>'<label style="display:flex;gap:10px;align-items:flex-start;margin:0;font-weight:500"><input type="checkbox" name="g-perm" value="'+x+'"'+(m&&(m.permissoes||[]).includes(x)?' checked':'')+(isAdmin?'':' disabled')+' style="width:20px;min-height:20px;margin-top:2px"><span><b>'+esc(PERMS[x])+'</b><br><span class="mini">'+esc(DESC_PERM[x])+'</span></span></label>').join('')
      +'</div>'+(isAdmin?'':'<p class="sem">Só o gestor do app dá permissões extras.</p>')+'</div>'
    +'<label for="g-apelidos">Outros nomes na escala (opcional)</label><input id="g-apelidos" value="'+esc(m?(m.apelidos||[]).join(', '):'')+'" placeholder="Separe por vírgula"></div>'
    +'<div class="btns"><button class="btn pri" data-gsalvar="'+esc(e.k)+'">Salvar</button>'
    +(m&&!sou?'<button class="btn warn" data-rmembro="'+esc(m.id)+'">'+(delArm==='m:'+m.id?'Toque de novo para tirar o acesso':'Tirar acesso ao app')+'</button>':'')+'</div>'
    +'<h2>Mesma pessoa com outro nome</h2>'+blocoJuntar(e);
}
// Novo membro: nome como vai aparecer na escala + funções no culto; e-mail e perfil são opcionais
function viewNovoMembro(){
  const chk = (name, val, txt, tipo) => '<label class="chip" style="display:inline-flex;gap:6px;align-items:center;margin:0"><input type="'+(tipo||'checkbox')+'" name="'+name+'" value="'+esc(val)+'" style="width:auto;min-height:0">'+esc(txt)+'</label>';
  return '<a class="back" href="#gestao">← Gestão</a><h1>Novo membro</h1><p class="sub">Para quem ainda não aparece na escala. Depois é só colocar o nome dele na escala.</p>'
    +'<div class="card"><label for="nm-nome" style="margin-top:0">Nome (como vai aparecer na escala)</label><input id="nm-nome" placeholder="Ex.: Maria Souza" autocomplete="off">'
    +'<label>Funções no culto</label><div class="chips" style="margin:0">'+chk('g-func','Líder de adoração','Líder de adoração')+chk('g-func','Vocal','Vocal')+chk('g-func','Instrumentista','Instrumentista')+'</div>'
    +'<div id="g-naipe" hidden><label style="margin-top:14px">Naipe vocal <span class="mini">(pode marcar mais de um)</span></label><div class="chips" style="margin:0">'+NAIPES.map(n=>chk('g-naipe',n,n)).join('')+'</div></div>'
    +'<div id="g-instr" hidden><label style="margin-top:14px">Instrumento <span class="mini">(pode marcar mais de um)</span></label><div class="chips" style="margin:0">'+INSTR.map(i=>chk('g-instr',i,i)).join('')+'</div></div></div>'
    +'<h2>Acesso ao app <span class="mini">(opcional)</span></h2><div class="card"><p class="muted" style="margin-top:0">Se já souber o e-mail Google da pessoa, ela entra direto, sem pedir acesso.</p>'
    +'<label for="nm-email" style="margin-top:0">E-mail (Google)</label><input id="nm-email" type="email" placeholder="nome@gmail.com" autocomplete="off">'
    +'<div class="chips" style="margin-top:10px">'+['integrante','consulta'].concat(isAdmin?['escalador']:[]).map((p,i)=>'<label class="chip" style="display:inline-flex;gap:6px;align-items:center;margin:0"><input type="radio" name="nm-papel" value="'+p+'"'+(i===0?' checked':'')+' style="width:auto;min-height:0">'+esc(PAPEIS[p])+'</label>').join('')+'</div></div>'
    +'<div class="btns"><button class="btn pri" data-nmsalvar="1">Salvar novo membro</button><a class="btn" href="#gestao">Cancelar</a></div>';
}
async function salvarNomesCfg(mud){ const atual = nomesCfg || {}; await db.doc('config/nomes').set({mesmos:atual.mesmos||{}, funcoes:atual.funcoes||{}, naipes:atual.naipes||{}, pessoas:atual.pessoas||{}, ...(atual.preenchidoEscala?{preenchidoEscala:atual.preenchidoEscala, preenchidoVersao:atual.preenchidoVersao||1}:{}), ...mud, atualizado:Date.now(), por:(authUser&&authUser.email)||''}); }
/* ---------- Importação (escala, repertórios, músicas, backup) ---------- */
const LIBS = {xlsx:'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js', pdf:'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js', pdfWorker:'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js', zip:'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'};
const carregados = {};
function carregarScript(url){ return carregados[url] || (carregados[url] = new Promise((ok, erro)=>{ const s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = ()=>{ delete carregados[url]; erro(new Error('Não consegui baixar o leitor de arquivos. Verifique a internet.')); }; document.head.appendChild(s); })); }
async function lerArquivo(file){
  const nome = file.name.toLowerCase();
  if(nome.endsWith('.pdf')){
    // pdf.js vai junto com o app (pasta libs/pdfjs), na mesma versão em que o leitor foi testado
    let pdfjsLib;
    try{ pdfjsLib = await import(new URL('libs/pdfjs/pdf.min.js?v='+APP_VERSION, location.href).href); }
    catch(e){ console.error(e); throw new Error('Não consegui abrir o leitor de PDF. Atualize a página e tente de novo.'); }
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('libs/pdfjs/pdf.worker.min.js?v='+APP_VERSION, location.href).href;
    const pdf = await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
    const pages = [];
    for(let i = 1; i <= pdf.numPages; i++){ const p = await pdf.getPage(i); const vp = p.getViewport({scale:1}); const tc = await p.getTextContent();
      pages.push({width:vp.width, items:tc.items.map(t=>({str:t.str, x:t.transform[4], y:t.transform[5]}))}); }
    return {tipo:'pdf', linhas:Importadores.pdfParaLinhas(pages)};
  }
  if(/\.(xlsx|xls|ods|csv)$/.test(nome)){
    await carregarScript(LIBS.xlsx);
    const wb = window.XLSX.read(await file.arrayBuffer(), {type:'array', cellDates:true});
    const folhas = wb.SheetNames.map(n=>window.XLSX.utils.sheet_to_json(wb.Sheets[n], {header:1, raw:true, defval:''}));
    return {tipo:'planilha', folhas};
  }
  if(nome.endsWith('.zip')){ // iPhone exporta a conversa do WhatsApp como .zip com _chat.txt
    await carregarScript(LIBS.zip);
    const z = await window.JSZip.loadAsync(await file.arrayBuffer());
    const txt = Object.values(z.files).find(f=>!f.dir && /\.txt$/i.test(f.name));
    if(!txt) throw new Error('Não encontrei o texto da conversa dentro do .zip.');
    return {tipo:'texto', texto:await txt.async('string')};
  }
  if(nome.endsWith('.json')) return {tipo:'json', json:JSON.parse(await file.text())};
  return {tipo:'texto', texto:await file.text()};
}
const ABAS_IMP = [['escala','Escala'],['musicas','Músicas'],['legado','Carga inicial'],['backup','Backup']];
function acharCulto(data, tipo, extra){
  const doDia = cultos.filter(c=>c.data===data);
  if(tipo === 'Especial') return doDia.find(c=>tipoOf(c)==='Especial' && (!extra || norm(c.extra)===norm(extra))) || doDia.find(c=>tipoOf(c)==='Especial');
  return doDia.find(c=>tipoOf(c)===tipo);
}
function prepararEscala(lista){
  return lista.map(c => { const ex = acharCulto(c.data, c.tipo, c.extra); return {...c, id: ex ? ex.id : c.id, existe: !!ex}; });
}
function prepararReps(lista){
  return lista.map(r => {
    let c = acharCulto(r.data, r.tipo, r.extra);
    if(!c && !r.dataExplicita){ // mensagem sem data: procura o culto desse tipo mais próximo
      c = cultos.filter(x=>tipoOf(x)===r.tipo && x.data>=r.dataMensagem).sort((a,b)=>a.data.localeCompare(b.data))[0];
    }
    return {...r, culto: c || null, substitui: !!(c && reps[c.id] && (reps[c.id].musicas||[]).length)};
  });
}
function viewImportar(aba){
  const d = imp.dados;
  const cab = '<a class="back" href="#gestao">← Gestão</a><h1>Importar dados</h1><p class="sub">Envie o arquivo como vocês já fazem hoje; o app mostra uma prévia antes de gravar.</p>'
    +'<div class="chips" style="margin:0 0 16px">'+ABAS_IMP.filter(([k])=>k==='escala'||k==='legado'?pode('escala'):k==='musicas'?pode('musicas'):isAdmin).map(([k,l])=>'<a class="chip'+(aba===k?' on':'')+'" href="#importar-'+k+'" style="text-decoration:none;display:inline-flex;align-items:center">'+l+'</a>').join('')+'</div>';
  const arquivo = (aceita, dica) => '<label class="btn pri" style="cursor:pointer"><input type="file" id="impfile" accept="'+aceita+'" hidden>Escolher arquivo</label><span class="muted" style="font-size:14px;align-self:center">'+esc(imp.arquivo||dica)+'</span>';
  const erro = imp.erro ? '<p class="warnbox">'+esc(imp.erro)+'</p>' : '';
  let corpo = '';
  if(aba === 'escala'){
    corpo = '<div class="card"><p style="margin-top:0"><b>PDF da escala</b> no formato que vocês já usam (ex.: "ESCALA NOVEMBRO 2026"), ou a <b>planilha modelo</b>. Cultos que já existem são atualizados; o repertório deles é mantido.</p>'
      +'<div class="btns">'+arquivo('.pdf,.xlsx,.xls,.ods,.csv','PDF, Excel ou CSV')+'</div><p class="sem"><a class="lnk" href="modelos/modelo_escala.xlsx" download>Baixar planilha modelo da escala</a></p>'+erro+'</div>';
    if(d && d.cultos){
      const novos = d.cultos.filter(c=>!c.existe).length;
      corpo += '<h2>Prévia: '+d.cultos.length+' cultos ('+novos+' novos, '+(d.cultos.length-novos)+' atualizados)</h2><div class="card list">'+d.cultos.map(c=>'<div class="row" style="cursor:default">'+dateBox(c)+'<div><div class="t">'+esc(titleOf(c))+'</div><div class="d">'+esc(c.lider?'Líder: '+c.lider:'Líder a definir')+' · '+POS.filter(p=>c.escala[p]&&c.escala[p]!=='-').length+' funções</div></div><span class="pill'+(c.existe?'':' mine')+'">'+(c.existe?'atualiza':'novo')+'</span></div>').join('')+'</div>'
        +(d.avisos&&Object.values(d.avisos).some(a=>a.length)?'<div class="card" style="margin-top:12px"><label style="display:flex;gap:10px;align-items:center;margin:0;font-weight:500"><input type="checkbox" id="optAvisos" style="width:22px;min-height:22px"'+(imp.opcoes.avisos?' checked':'')+'> Atualizar também os Avisos (horários, prazos, equipe de apoio, recomendações) com o texto do PDF</label></div>':'')
        +(d.ignoradas&&d.ignoradas.length&&d.tipo!=='pdf'?'<details class="box" style="margin-top:10px"><summary>'+d.ignoradas.length+' linhas não reconhecidas</summary><div class="card"><ul class="avisos">'+d.ignoradas.slice(0,30).map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul></div></details>':'')
        +'<div class="btns"><button class="btn pri" id="impconfirma">Gravar '+d.cultos.length+' cultos</button><button class="btn" id="impcancela">Cancelar</button></div>';
    }
  }
  if(aba === 'legado'){
    corpo = '<div class="card"><p style="margin-top:0"><b>Carga inicial do histórico antigo — feita uma única vez.</b> Traz os repertórios que hoje estão no grupo do WhatsApp para o histórico de cada líder. Envie o arquivo .txt de “Exportar conversa” do grupo (sem mídia) ou cole as mensagens abaixo. Também aceita a planilha modelo de repertórios. Depois disso, os repertórios passam a ser publicados só pelo app.</p>'
      +'<textarea id="imptexto" placeholder="*Repertório Dom Noite*&#10;29-NOV-26&#10;&#10;1. Este é o Dia - D&#10;2. Escape - B"></textarea>'
      +'<div class="btns"><button class="btn" id="imptextook">Ler texto colado</button>'+arquivo('.txt,.xlsx,.xls,.ods,.csv,.zip','.txt do WhatsApp ou planilha')+'</div><p class="sem"><a class="lnk" href="modelos/modelo_repertorios.xlsx" download>Baixar planilha modelo de repertórios</a></p>'+erro+'</div>';
    if(d && d.repertorios){
      const ok = d.repertorios.filter(r=>r.culto || imp.opcoes.criar);
      corpo += '<h2>Prévia: '+d.repertorios.length+' repertórios</h2><div class="card list">'+d.repertorios.map(r=>{ const c = r.culto || {data:r.data, tipo:r.tipo, extra:r.extra};
          return '<div class="row" style="cursor:default">'+dateBox(c)+'<div><div class="t">'+esc(titleOf(c))+' · '+esc(fmtShort(r.data))+'</div><div class="d">'+r.musicas.map(m=>esc(m.nome)+(m.tom?' <b style="color:var(--key)">'+esc(m.tom)+'</b>':'')).join(' · ')+'</div>'+(r.remetente?'<div class="d">enviado por '+esc(r.remetente)+'</div>':'')+'</div><span class="pill'+(r.culto?(r.substitui?' pend':''):' mine')+'">'+(r.culto?(r.substitui?'substitui':'ok'):'culto novo')+'</span></div>'; }).join('')+'</div>'
        +(d.repertorios.some(r=>!r.culto)?'<div class="card" style="margin-top:12px"><label style="display:flex;gap:10px;align-items:center;margin:0;font-weight:500"><input type="checkbox" id="optCriar" style="width:22px;min-height:22px"'+(imp.opcoes.criar?' checked':'')+'> Criar o culto quando ele ainda não existir na agenda (usa quem enviou como líder)</label></div>':'')
        +'<div class="btns"><button class="btn pri" id="impconfirma">Gravar '+ok.length+' repertórios</button><button class="btn" id="impcancela">Cancelar</button></div>';
    }
  }
  if(aba === 'musicas'){
    corpo = '<div class="card"><p style="margin-top:0"><b>Planilha de músicas</b> da igreja (colunas como Título, Tom, Andamento, Idade, Classe, Tema, Link e uma coluna “x” para cada líder). Também dá para colar as colunas copiadas do Excel. Músicas que já existem são atualizadas.</p>'
      +'<textarea id="imptexto" placeholder="Título&#9;Andamento&#9;Tom&#10;A Bênção&#9;Média&#9;A"></textarea>'
      +'<div class="btns"><button class="btn" id="imptextook">Ler texto colado</button>'+arquivo('.xlsx,.xls,.ods,.csv','Excel ou CSV')+'</div><p class="sem"><a class="lnk" href="modelos/modelo_musicas.xlsx" download>Baixar planilha modelo de músicas</a></p>'+erro+'</div>';
    if(d && d.musicas){
      const novas = d.musicas.filter(m=>!acervo.some(a=>a.id===acId(m))).length;
      corpo += '<h2>Prévia: '+d.musicas.length+' músicas ('+novas+' novas)</h2><p class="sub">Colunas reconhecidas: '+esc(d.colunas.join(', '))+'</p><div class="card list">'+d.musicas.slice(0,40).map(m=>'<div class="lsong"><div><div class="sname">'+esc(m.nome)+'</div><div class="mini">'+[m.artista,m.categoria,m.andamento,(m.lideres||[]).join(', ')].filter(Boolean).map(esc).join(' · ')+'</div></div><div class="tons">'+(m.tom?'<span class="ton">'+esc(m.tom)+'</span>':'')+'</div></div>').join('')+(d.musicas.length>40?'<p class="muted" style="padding:12px 16px;margin:0">e mais '+(d.musicas.length-40)+'…</p>':'')+'</div>'
        +'<div class="btns"><button class="btn pri" id="impconfirma">Gravar '+d.musicas.length+' músicas</button><button class="btn" id="impcancela">Cancelar</button></div>';
    }
  }
  if(aba === 'backup'){
    corpo = '<div class="card"><p style="margin-top:0"><b>Baixar backup:</b> um arquivo com tudo (cultos, repertórios, músicas, avisos e membros). Guarde um por mês.</p><div class="btns"><button class="btn pri" id="exportar">Baixar backup (.json)</button></div></div>'
      +'<div class="card" style="margin-top:12px"><p style="margin-top:0"><b>Restaurar backup ou dados iniciais:</b> grava o conteúdo do arquivo por cima do que existe com o mesmo identificador.</p><div class="btns">'+arquivo('.json','arquivo .json')+'</div>'+erro+'</div>';
    if(d && d.backup){
      const b = d.backup;
      corpo += '<h2>Prévia do backup</h2><div class="card"><ul class="avisos"><li>'+(b.cultos||[]).length+' cultos</li><li>'+Object.keys(b.repertorios||{}).length+' repertórios</li><li>'+(b.acervo||[]).length+' músicas</li><li>'+(b.config?'avisos':'sem avisos')+'</li><li>'+(b.membros||[]).length+' membros</li></ul>'
        +((b.membros||[]).length?'<label style="display:flex;gap:10px;align-items:center;margin:10px 0 0;font-weight:500"><input type="checkbox" id="optMembros" style="width:22px;min-height:22px"'+(imp.opcoes.membros?' checked':'')+'> Restaurar também a lista de membros e perfis</label>':'')+'</div>'
        +'<div class="btns"><button class="btn pri" id="impconfirma">Restaurar</button><button class="btn" id="impcancela">Cancelar</button></div>';
    }
  }
  return cab + corpo;
}
async function processarArquivo(file){
  imp.arquivo = file.name; imp.erro = ''; imp.dados = null; render();
  try{
    const f = await lerArquivo(file), aba = imp.aba;
    if(aba === 'escala'){
      const r = f.tipo === 'pdf' ? Importadores.lerEscalaLinhas(f.linhas, {ano:+mesSel.slice(0,4)}) : f.tipo === 'planilha' ? Importadores.lerEscalaPlanilha(f.folhas.find(x=>x.length)||[], {ano:+mesSel.slice(0,4)}) : {cultos:[]};
      if(!r.cultos.length) throw new Error('Não encontrei cultos nesse arquivo. Confira se é o PDF da escala ou a planilha modelo.');
      imp.dados = {tipo:f.tipo, cultos:prepararEscala(r.cultos), avisos:r.avisos, ignoradas:r.ignoradas};
    } else if(aba === 'legado'){
      const r = f.tipo === 'planilha' ? Importadores.lerRepertoriosPlanilha(f.folhas.find(x=>x.length)||[]).repertorios : f.tipo === 'texto' ? Importadores.lerWhatsApp(f.texto) : [];
      if(!r.length) throw new Error('Não encontrei repertórios. No WhatsApp, a mensagem precisa ter a palavra “Repertório” e as músicas numeradas.');
      imp.dados = {repertorios:prepararReps(r)};
    } else if(aba === 'musicas'){
      const linhas = f.tipo === 'planilha' ? (f.folhas.find(x=>x.length)||[]) : Importadores.textoParaLinhas(f.texto||'');
      const r = Importadores.lerAcervo(linhas);
      if(!r.musicas.length) throw new Error('Não encontrei músicas. A planilha precisa de uma coluna “Título” ou “Música”.');
      imp.dados = r;
    } else if(aba === 'backup'){
      if(f.tipo !== 'json' || !f.json || f.json.app !== 'escala-louvor') throw new Error('Esse arquivo não é um backup deste app.');
      imp.dados = {backup:f.json};
    }
  }catch(e){ imp.erro = e.message || 'Não consegui ler o arquivo.'; }
  render();
}
async function confirmarImportacao(btn){
  const d = imp.dados; if(!d) return;
  const ops = [], prog = (a,t)=>{ btn.textContent = 'Gravando… '+a+' de '+t; };
  if(d.cultos){
    for(const c of d.cultos) ops.push({path:'cultos/'+c.id, data:cultoBody(c)});
    if(imp.opcoes.avisos && d.avisos && Object.values(d.avisos).some(a=>a.length)){ const cf = {...(config||{})}; for(const k of ['horarios','prazos','apoio','recs']) if(d.avisos[k].length) cf[k] = d.avisos[k]; ops.push({path:'config/geral', data:cf}); }
  }
  if(d.repertorios){
    for(const r of d.repertorios){
      let c = r.culto;
      if(!c){ if(!imp.opcoes.criar) continue; const T = TIPOS[r.tipo] || TIPOS.Especial;
        c = {id:Importadores.idCulto(r.data, r.tipo, r.extra), tipo:r.tipo, extra:r.extra, data:r.data, hora:T.hora, chegada:T.chegada, lider:r.lider||r.remetente||'', escala:{}};
        ops.push({path:'cultos/'+c.id, data:cultoBody(c)}); }
      else if(r.lider && !c.lider){ c = {...c, lider:r.lider}; ops.push({path:'cultos/'+c.id, data:cultoBody(c)}); }
      ops.push({path:'repertorios/'+c.id, data:repBody(r, c)});
    }
  }
  if(d.musicas){
    for(const m of d.musicas){ const id = acId(m), old = acervo.find(x=>x.id===id) || {}; const novo = {...old}; for(const k in m) if(m[k] && (!Array.isArray(m[k]) || m[k].length)) novo[k] = m[k]; ops.push({path:'acervo/'+id, data:musicaBody(novo)}); }
  }
  if(d.backup){
    const b = d.backup;
    for(const c of b.cultos||[]){ const {id, ...x} = c; ops.push({path:'cultos/'+id, data:x}); }
    for(const [id, r] of Object.entries(b.repertorios||{})) ops.push({path:'repertorios/'+id, data:r});
    for(const m of b.acervo||[]){ const {id, ...x} = m; ops.push({path:'acervo/'+id, data:x}); }
    if(b.config) ops.push({path:'config/geral', data:b.config});
    if(imp.opcoes.membros) for(const m of b.membros||[]){ const {id, ...x} = m; ops.push({path:'membros/'+id, data:x}); }
  }
  if(!ops.length){ toast('Nada para gravar'); return; }
  impBusy = true; btn.disabled = true;
  const ok = await guarded(()=>gravarLote(ops, prog), ops.length+' registros gravados');
  impBusy = false;
  if(ok){ imp.dados = null; imp.arquivo = ''; location.hash = d.cultos ? 'mes' : d.repertorios ? 'historico' : d.musicas ? 'musicas' : 'agenda'; }
  else render();
}
function baixarArquivo(nome, conteudo, tipo){
  const url = URL.createObjectURL(new Blob([conteudo], {type:tipo}));
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url), 2000);
}
async function exportarBackup(){
  toast('Preparando o backup…', 8000);
  try{
    const todos = async c => (await db.collection(c).get()).docs.map(d=>({id:d.id, ...d.data()}));
    const [cs, rs, ac, cf] = await Promise.all([todos('cultos'), todos('repertorios'), todos('acervo'), todos('confirmacoes')]);
    const repertorios = {}; for(const r of rs){ const {id, ...x} = r; repertorios[id] = x; }
    const b = {app:'escala-louvor', schema:SCHEMA_VERSION, versaoApp:APP_VERSION, exportadoEm:new Date().toISOString(),
      cultos:cs, repertorios, acervo:ac, config, confirmacoes:cf, membros:isAdmin?membros:[]};
    baixarArquivo('backup-escala-'+today()+'.json', JSON.stringify(b, null, 1), 'application/json');
    toast('Backup baixado');
  }catch(e){ console.error(e); toast('Não consegui gerar o backup. Tente de novo.', 5000); }
}

/* ---------- Versão e manutenção ---------- */
const MIGRACOES = {
  // Para mudar a estrutura dos dados: SCHEMA_VERSION++ e crie aqui a função do novo número.
  // Ela recebe o estado atual e devolve as gravações [{path, data}] necessárias.
  1: () => []
};
async function migrar(btn){
  const atual = (meta && meta.schema) || 0, ops = [];
  for(let v = atual+1; v <= SCHEMA_VERSION; v++) if(MIGRACOES[v]) ops.push(...MIGRACOES[v]({cultos, reps, acervo, config}));
  ops.push({path:'meta/app', data:{schema:SCHEMA_VERSION, versaoApp:APP_VERSION, em:Date.now()}});
  btn.disabled = true; await guarded(()=>gravarLote(ops), 'Dados atualizados'); render();
}
function viewSistema(){
  const s = (meta && meta.schema) || 0;
  return '<a class="back" href="#gestao">← Gestão</a><h1>Versão e manutenção</h1>'
    +'<div class="card"><table><tbody><tr><td>Versão do app</td><td class="n">'+esc(APP_VERSION)+'</td></tr><tr><td>Estrutura dos dados</td><td class="n">'+s+' de '+SCHEMA_VERSION+'</td></tr><tr><td>Banco</td><td class="n">'+(mode==='firebase'?'Firebase':'Demonstração (neste aparelho)')+'</td></tr>'
    +'<tr><td>Registros</td><td class="n">'+cultos.length+' cultos · '+Object.keys(reps).length+' repertórios · '+acervo.length+' músicas</td></tr></tbody></table>'
    +(s < SCHEMA_VERSION && isAdmin?'<p class="warnbox">Esta versão do app traz ajustes na estrutura dos dados.</p><div class="btns"><button class="btn pri" id="migrar">Atualizar dados agora</button></div>':'')
    +(novaVersao?'<p class="infobox" style="margin-top:12px">Versão '+esc(novaVersao.versao)+' disponível.</p><div class="btns"><button class="btn pri" id="recarregar">Atualizar app</button></div>':'')
    +'</div><h2>Modelos de planilha</h2><div class="card list">'
    +[['modelo_escala.xlsx','Escala do mês'],['modelo_repertorios.xlsx','Histórico de repertórios'],['modelo_musicas.xlsx','Acervo de músicas']].map(([f,l])=>'<a class="row" href="modelos/'+f+'" download>'+icoBox('down')+'<div><div class="t">'+l+'</div><div class="d">'+f+'</div></div><span class="pill">baixar</span></a>').join('')+'</div>'
    +(mode==='local'?'<h2>Demonstração</h2><div class="card"><p style="margin-top:0">Sem o Firebase configurado, os dados ficam só neste navegador.</p><div class="btns"><button class="btn" id="demoCarregar">Carregar dados iniciais</button><button class="btn warn" id="demoLimpar">'+(delArm==='demo'?'Toque de novo para apagar tudo':'Apagar dados da demonstração')+'</button></div></div>':'');
}
async function verificarVersao(){
  try{ const r = await fetch('version.json?t='+Date.now(), {cache:'no-store'}); if(!r.ok) return; const v = await r.json();
    if(v && v.versao && v.versao !== APP_VERSION){ novaVersao = v; mostrarBanner(); } }catch(e){}
}
function mostrarBanner(){
  let b = $('#upd'); if(!b){ b = document.createElement('div'); b.id = 'upd'; b.className = 'updbar'; document.querySelector('main').prepend(b); }
  b.innerHTML = '<span>Nova versão '+esc(novaVersao.versao)+' disponível</span><button class="btn pri" id="recarregar2">Atualizar</button>';
  b.querySelector('button').onclick = async ()=>{ try{ const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); const ks = await caches.keys(); await Promise.all(ks.map(k=>caches.delete(k))); }catch(e){} location.reload(); };
}

/* ---------- Rotas ---------- */
const route = () => (location.hash||'').slice(1) || 'agenda';
// Botão "Voltar ao início" no fim das telas compridas (qualquer aba)
function botaoTopo(){
  const velho = $('#topo'); if(velho) velho.parentNode.remove();
  if(fase !== 'app' || document.documentElement.scrollHeight < innerHeight * 1.8) return;
  const d = document.createElement('div'); d.className = 'btns'; d.style.justifyContent = 'center';
  d.innerHTML = '<button class="btn" id="topo" type="button">↑ Voltar ao início</button>';
  const nota = app.querySelector(':scope > .note'); nota ? app.insertBefore(d, nota) : app.appendChild(d);
}
function render(){ renderTela(); botaoTopo(); preencherAuto(); }
// Funções no culto a partir da escala: todo mundo que já foi escalado é músico (vocal e/ou instrumentista).
// Só completa quem ainda não tem função definida; o que o gestor já marcou nunca é trocado.
// Completa por grupo: se a pessoa não tem nada marcado em Instrumentista (ou Vocal, ou Líder) e a escala
// mostra que ela já fez isso, acrescenta. Ex.: marcada só como Vocal, mas já tocou guitarra → ganha Guitarra.
const GRUPO_DE = f => INSTR.includes(f) ? 'Instrumentista' : f;
function funcoesPelaEscala(){
  const funcoes = {...((nomesCfg && nomesCfg.funcoes) || {})}, naipes = {...((nomesCfg && nomesCfg.naipes) || {})}; let n = 0;
  for(const e of equipe()){
    const antes = funcoes[e.k] || [], grupos = new Set(antes.map(GRUPO_DE));
    const add = FUNC_EQ.filter(x => e.func[x] && !antes.includes(x) && !grupos.has(GRUPO_DE(x)));
    let novo = FUNC_EQ.filter(x => antes.includes(x) || add.includes(x));
    // Hoje quem canta não toca e vice-versa: se ficou marcado nos dois e a escala só mostra um, fica o da escala
    const cantou = !!e.func['Vocal'], tocou = INSTR.some(i=>e.func[i]);
    if(novo.includes('Vocal') && novo.some(f=>INSTR.includes(f)) && cantou !== tocou && (cantou || tocou)){
      novo = cantou ? novo.filter(f=>!INSTR.includes(f)) : novo.filter(f=>f!=='Vocal');
      if(!cantou) delete naipes[e.k];
    }
    if(novo.join() !== antes.join()){ if(novo.length) funcoes[e.k] = novo; else delete funcoes[e.k]; n++; }
  }
  return {funcoes, naipes, n};
}
async function completarPelaEscala(manual){
  if(preenchendo) return; preenchendo = true;
  try{ const {funcoes, naipes, n} = funcoesPelaEscala(); if(n || manual) await salvarNomesCfg({funcoes, naipes, preenchidoEscala:Date.now(), preenchidoVersao:4}); if(manual || n) toast(n ? n+' pessoas ajustadas pela escala' : 'Tudo de acordo com a escala'); }
  catch(e){ console.error(e); } finally{ preenchendo = false; }
}
// Uma vez só, quando o gestor abre o app com o histórico carregado
// Só roda com a escala inteira carregada (recente do servidor + histórico); antes da 2.14.4 podia rodar com a lista pela metade
// Toda vez que o gestor abre o app (uma vez por sessão), confere com a escala inteira: quem está na escala
// já vem com a função dela (vocal ou o instrumento). Só acrescenta em grupo vazio e tira o Vocal de quem só toca.
let conferidoEscala = false;
function preencherAuto(){ if(!conferidoEscala && isAdmin && nomesLido && hist.estado === 'ok' && (cRecServidor || mode !== 'firebase') && cultos.length && !preenchendo){ conferidoEscala = true; completarPelaEscala(false); } }
function renderTela(){
  const r = route();
  const tab = r.startsWith('importar-')||r==='sistema' ? 'gestao' : r==='mes'||r.startsWith('escala-') ? 'mes' : r==='musicas'||r.startsWith('musica-') ? 'musicas' : r==='lideres'||r.startsWith('lider-')||r==='equipe'||r.startsWith('pessoa-') ? 'equipe' : r==='gestao'||r==='membros'||r.startsWith('gestao-') ? 'gestao' : r==='historico' ? 'historico' : r==='avisos' ? '' : 'agenda';
  document.querySelectorAll('#tabs a').forEach(a=>a.classList.toggle('on', a.dataset.t===tab));
  const tg = $('#tabs a[data-t=gestao]'); if(tg) tg.hidden = !podeGestao();
  document.body.classList.toggle('semabas', fase !== 'app');
  const eb = $('#eubtn'); if(eu){ eb.innerHTML = av(eu,'sm'); eb.classList.add('ic'); eb.setAttribute('aria-label','Você: '+eu); } else { eb.innerHTML = ICO.users; eb.classList.add('ic'); eb.setAttribute('aria-label','Minha conta'); }
  $('#igreja').textContent = (config && config.igreja) || 'Ministério de Música';
  const rt = (mode === 'local' ? 'Demo · ' : '') + (PAPEIS[papel] || ''); $('#role').textContent = rt; $('#role').hidden = !PAPEIS[papel];
  if(fase === 'login'){ app.innerHTML = viewLogin(); return; }
  if(fase === 'pendente'){ app.innerHTML = viewPendente(); return; }
  if(loaded && precisaHist(r) && hist.estado === 'nao') carregarHistorico();
  if(loaded && !pode('musicas') && acervoEstado === 'nao' && (r==='musicas' || r.startsWith('musica-') || r.startsWith('rep-') || r.startsWith('ver-'))) carregarAcervo();
  if(!loaded){ app.innerHTML = '<p class="muted">'+(slow?'Os dados ainda não chegaram. Verifique a conexão; a página continua tentando.':'Carregando…')+'</p>'; return; }
  let h;
  const permRota = r === 'membros' || r === 'gestao' ? podeGestao() : r.startsWith('gestao-') ? pode('acessos')
    : r === 'importar-escala' || r === 'importar-legado' ? pode('escala') : r === 'importar-musicas' ? pode('musicas')
    : r.startsWith('importar-') || r === 'sistema' ? isAdmin : true;
  if(!permRota){ app.innerHTML = '<div class="card empty"><h1>Sem permissão</h1><p class="muted">Seu perfil não tem acesso a esta área. Fale com o gestor do app.</p><div class="btns" style="justify-content:center"><a class="btn" href="#agenda">Voltar à agenda</a></div></div>'; return; }
  if(r === 'membros' || r === 'gestao'){ app.innerHTML = viewGestao(); return; }
  if(r === 'gestao-novo'){ app.innerHTML = viewNovoMembro(); return; }
  if(r.startsWith('gestao-')){ app.innerHTML = viewGestaoPessoa(r.slice(7)); return; }
  if(r.startsWith('importar-')){ app.innerHTML = viewImportar(imp.aba); return; }
  if(r.startsWith('musica-')){
    app.innerHTML = !pode('musicas') ? '<div class="card empty"><h1>Sem permissão</h1><p class="muted">Só quem administra o acervo pode alterá-lo.</p></div>' : mdraft ? viewMusicaEdit() : '<div class="card empty"><p class="muted">Música não encontrada.</p></div>'; return;
  }
  if(r.startsWith('rep-') || r.startsWith('escala-')){
    const ok = r.startsWith('rep-') ? podeRep(cultos.find(x=>x.id===r.slice(4))) : pode('escala');
    if(!ok) h = '<div class="card empty"><h1>Sem permissão</h1><p class="muted">'+(r.startsWith('rep-')?'Só o gestor do app e o líder de adoração deste culto publicam o repertório.':'Só quem monta a escala pode alterá-la.')+'</p><div class="btns" style="justify-content:center"><a class="btn" href="#agenda">Voltar à agenda</a></div></div>';
    else if(r.startsWith('rep-') && draft) h = viewRep();
    else if(r.startsWith('escala-') && edraft) h = viewEscalaEdit();
    else h = '<div class="card empty"><p class="muted">Culto não encontrado.</p></div>';
    app.innerHTML = h; return;
  }
  h = r==='mes' ? viewMes() : r==='musicas' ? viewAcervo() : r==='lideres' ? (eqF='Líder de adoração', viewEquipe()) : r==='equipe' ? viewEquipe() : r.startsWith('pessoa-') ? viewPessoa(r.slice(7)) : r.startsWith('lider-') ? viewLider(r.slice(6)) : r==='historico' ? viewHist() : r==='avisos' ? viewAvisos() : r==='conta' || r==='eu' ? viewConta() : r==='sistema' ? viewSistema() : r.startsWith('ver-') ? viewCulto(r.slice(4)) : viewAgenda();
  if(precisaHist(r) && hist.estado === 'carregando' && (r==='historico'||r==='lideres'||r.startsWith('lider-')||r==='equipe'||r.startsWith('pessoa-'))) h = '<p class="muted" style="margin:0 0 10px">Carregando o histórico…</p>' + h;
  h += '<p class="note">'+(mode==='firebase'?'Atualiza em tempo real para todos · versão '+APP_VERSION:'Modo demonstração: os dados ficam só neste navegador · versão '+APP_VERSION)+'</p>';
  app.innerHTML = h;
}
function blankCulto(){ const t = 'Dom Noite'; return {id:newId(), isNew:true, tipo:t, extra:'', data:'', hora:TIPOS[t].hora, chegada:TIPOS[t].chegada, lider:'', escala:Object.fromEntries(POS.map(p=>[p,'']))}; }
function onHash(){
  const r = route(); delArm = null; draft = null; edraft = null;
  if(r !== 'avisos') cfgDraft = null;
  if(r.startsWith('importar-')){ const aba = r.slice(9); if(aba !== imp.aba || !imp.dados){ imp.aba = ABAS_IMP.some(a=>a[0]===aba) ? aba : 'escala'; imp.dados = null; imp.arquivo = ''; imp.erro = ''; } }
  mdraft = null;
  if(r.startsWith('musica-')){ const id = r.slice(7); if(id === 'nova') mdraft = {isNew:true, nome:'', artista:'', tom:'', categoria:'', link:'', cifra:'', obs:''}; else { const m = acervo.find(x=>x.id===id); if(m) mdraft = {...Object.fromEntries(ACF.map(([k])=>[k,''])), ...m, lideres:lidTxt(m), isNew:false}; } }
  if(!r.startsWith('lider-')) ldQ = '';
  if(r.startsWith('rep-')){ const id = r.slice(4); if(cultos.some(x=>x.id===id)){ const x = JSON.parse(JSON.stringify(R({id})));
      draft = {id, musicas:(x.musicas||[]).map(s=>({nome:s.nome||'',tom:s.tom||'',link:s.link||''})), playlist:x.playlist||'', obs:x.obs||''};
      while(draft.musicas.length<3) draft.musicas.push({nome:'',tom:'',link:''}); } }
  else if(r === 'escala-novo') edraft = blankCulto();
  else if(r.startsWith('escala-')){ const c = cultos.find(x=>x.id===r.slice(7)); if(c){ edraft = JSON.parse(JSON.stringify(c)); edraft.tipo = tipoOf(c); edraft.escala = {...Object.fromEntries(POS.map(p=>[p,''])), ...(c.escala||{})}; ['extra','hora','chegada','lider','data'].forEach(k=>edraft[k]=edraft[k]||''); } }
  render(); window.scrollTo(0,0);
}
addEventListener('hashchange', onHash);
$('#eubtn').addEventListener('click', ()=>{ location.hash = 'conta'; });
/* ---------- Tema claro / escuro ---------- */
const LST = 'escala-louvor-tema';
const ICS = {
  auto:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/></svg>',
  light:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  dark:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'};
const NOMETEMA = {auto:'Tema automático (do aparelho)', light:'Tema claro', dark:'Tema escuro'};
let tema = 'auto'; try{ tema = localStorage.getItem(LST) || 'auto'; }catch(e){}
function aplicaTema(){
  if(tema === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', tema);
  const b = $('#tema'); b.innerHTML = ICS[tema]; b.setAttribute('aria-label', NOMETEMA[tema]+' · toque para trocar'); b.title = NOMETEMA[tema];
}
aplicaTema();
new MutationObserver(()=>{ if(tema !== 'auto' && document.documentElement.getAttribute('data-theme') !== tema) document.documentElement.setAttribute('data-theme', tema); }).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
$('#tema').addEventListener('click', ()=>{ tema = tema==='auto' ? 'light' : tema==='light' ? 'dark' : 'auto'; try{ localStorage.setItem(LST, tema); }catch(e){} aplicaTema(); toast(NOMETEMA[tema]); });

/* ---------- Eventos ---------- */
app.addEventListener('click', async e=>{
  const b = e.target.closest('button'); if(!b) return;
  const r = route();
  if(b.dataset.tr){ transp[b.dataset.tr] = (transp[b.dataset.tr]||0) + (+b.dataset.d); render(); return; }
  if(b.dataset.meus){ soMeus = b.dataset.meus === '1'; render(); return; }
  if(b.dataset.ldano){ ldAno = b.dataset.ldano; render(); return; }
  if(b.dataset.eqf){ eqF = b.dataset.eqf; render(); return; }
  if(b.dataset.juntar && pode('acessos')){ const todos = equipe(), e = todos.find(x=>x.k===b.dataset.juntar), o = todos.find(x=>x.k===($('#juntar-sel')||{}).value);
    if(!e || !o){ toast('Escolha o outro nome'); return; }
    const mesmos = {...((nomesCfg && nomesCfg.mesmos) || {})};
    for(const n of o.nomes.concat(o.nome)) if(slug(n) && slug(n) !== slug(e.nome)) mesmos[slug(n)] = e.nome;
    for(const [k0, v] of Object.entries(mesmos)) if(slug(v) === o.k) mesmos[k0] = e.nome;   // quem apontava para o outro passa a apontar para este
    if(await guarded(()=>salvarMesmos(mesmos))) toast('Pronto: '+o.nome+' e '+e.nome+' agora são a mesma pessoa'); return; }
  if(b.dataset.completar && pode('acessos')){ if(hist.estado !== 'ok' || (mode === 'firebase' && !cRecServidor)){ toast('Carregando o histórico, tente em instantes'); carregarHistorico(); return; } await completarPelaEscala(true); return; }
  if(b.dataset.reprm){ const id = b.dataset.reprm, c = cultos.find(x=>x.id===id);
    if(!podeRep(c)) return;
    if(delArm !== 'rr:'+id){ delArm = 'rr:'+id; render(); return; }
    delArm = null; if(await guarded(()=>db.collection('repertorios').doc(id).delete())){ toast('Repertório removido'); location.hash = '#ver-'+id; } return; }
  if(b.dataset.nmsalvar && pode('acessos')){
    const nome = ($('#nm-nome').value||'').replace(/\s+/g,' ').trim().toLowerCase().split(' ').map((w,i)=>i&&/^(d[aeo]s?|e)$/.test(w)?w:w.charAt(0).toUpperCase()+w.slice(1)).join(' '), k = slug(nome);
    if(!k){ toast('Escreva o nome'); return; }
    if(equipe().some(x=>x.k===k || x.nomes.some(n=>slug(n)===k))){ toast(nome+' já está na lista. Abrindo…'); location.hash = '#gestao-'+k; return; }
    const marc = [...app.querySelectorAll('input[name=g-func]:checked')].map(x=>x.value);
    if(!marc.length){ toast('Marque pelo menos uma função'); return; }
    const instr = marc.includes('Instrumentista') ? [...app.querySelectorAll('input[name=g-instr]:checked')].map(x=>x.value) : [];
    if(marc.includes('Instrumentista') && !instr.length){ toast('Escolha pelo menos um instrumento'); return; }
    const naipeL = marc.includes('Vocal') ? [...app.querySelectorAll('input[name=g-naipe]:checked')].map(x=>x.value) : [];
    const email = ($('#nm-email').value||'').trim().toLowerCase(), papelN = (app.querySelector('input[name=nm-papel]:checked')||{}).value || 'integrante';
    if(email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ toast('E-mail inválido'); return; }
    if(email && membros.some(x=>x.id===email)){ toast('Esse e-mail já tem cadastro'); return; }
    if(papelN === 'escalador' && !isAdmin) return;
    const funcoes = {...((nomesCfg && nomesCfg.funcoes) || {}), [k]: FUNC_EQ.filter(f=>marc.includes(f)||instr.includes(f))};
    const naipes = {...((nomesCfg && nomesCfg.naipes) || {})}; if(naipeL.length) naipes[k] = naipeL;
    const pessoasN = {...((nomesCfg && nomesCfg.pessoas) || {}), [k]: nome};
    b.disabled = true;
    const ok = await guarded(async()=>{ await salvarNomesCfg({funcoes, naipes, pessoas:pessoasN});
      if(email) await gravarLote([{path:'membros/'+email, data:{nome, papel:papelN, email, apelidos:[], permissoes:[], em:Date.now()}}, {path:'pedidos/'+email, apagar:true}]); });
    b.disabled = false;
    if(ok){ toast('Salvo!'); location.hash = '#gestao'; } return; }
  if(b.dataset.gsv){ gsV = b.dataset.gsv; render(); return; }
  if((b.dataset.gsfsalvar || b.dataset.gsok) && pode('acessos')){
    const so = b.dataset.gsok || '';   // OK de uma pessoa só
    const funcoes = {...((nomesCfg && nomesCfg.funcoes) || {})}, naipes = {...((nomesCfg && nomesCfg.naipes) || {})};
    const semInstr = [];
    for(const x of app.querySelectorAll('input[name=gs-pess]')){
      if(so && x.value !== so) continue;
      const k = x.value, subs = [...app.querySelectorAll('input[name=gs-sub][data-k="'+CSS.escape(k)+'"]:checked')].map(y=>y.value);
      const tira = gsFunc==='Instrumentista' ? INSTR : [gsFunc];
      const atual = (funcoes[k]||[]).filter(f=>!tira.includes(f));
      const poe = !x.checked ? [] : gsFunc==='Instrumentista' ? subs : [gsFunc];
      if(x.checked && gsFunc==='Instrumentista' && !subs.length){ semInstr.push((equipe().find(z=>z.k===k)||{}).nome||k); continue; }
      const novo = FUNC_EQ.filter(f=>atual.includes(f)||poe.includes(f));
      if(novo.length) funcoes[k] = novo; else delete funcoes[k];
      if(gsFunc==='Vocal'){ if(x.checked && subs.length) naipes[k] = NAIPES.filter(n=>subs.includes(n)); else delete naipes[k]; }
    }
    if(semInstr.length){ toast('Escolha o instrumento de: '+semInstr.join(', ')); return; }
    b.disabled = true;
    if(so) delete gsPend[gsFunc+'|'+so]; else for(const k of Object.keys(gsPend)) if(k.startsWith(gsFunc+'|')) delete gsPend[k];
    const ok = await guarded(()=>salvarNomesCfg({funcoes, naipes})); b.disabled = false;
    if(ok) toast('Salvo!'); return; }
  if(b.dataset.gsalvar && pode('acessos')){ const e = equipe().find(x=>x.k===b.dataset.gsalvar); if(!e) return;
    const marc = [...app.querySelectorAll('input[name=g-func]:checked')].map(x=>x.value);
    const instr = marc.includes('Instrumentista') ? [...app.querySelectorAll('input[name=g-instr]:checked')].map(x=>x.value) : [];
    if(marc.includes('Instrumentista') && !instr.length){ toast('Escolha pelo menos um instrumento'); return; }
    const funcs = FUNC_EQ.filter(f=>marc.includes(f)||instr.includes(f));
    const naipeL = funcs.includes('Vocal') ? [...app.querySelectorAll('input[name=g-naipe]:checked')].map(x=>x.value) : [];
    const papelN = (app.querySelector('input[name=g-papel]:checked')||{}).value || 'integrante';
    const apelidos = ($('#g-apelidos').value||'').split(',').map(x=>x.trim()).filter(x=>x && norm(x)!==norm(e.nome));
    const m = e.cad, emailN = m ? m.id : (($('#g-email')||{}).value||'').trim().toLowerCase();
    if(!m && emailN && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailN)){ toast('E-mail inválido'); return; }
    if(!m && emailN && membros.some(x=>x.id===emailN)){ toast('Esse e-mail já tem cadastro com outro nome'); return; }
    if(m && authUser && m.id===authUser.email.toLowerCase() && papelN!=='escalador'){ toast('Você não pode tirar seu próprio perfil de gestor do app'); return; }
    if(!isAdmin && (papelN==='escalador' || (m && m.papel==='escalador'))){ toast('Só um gestor do app mexe no perfil de gestor'); return; }
    const permissoes = !isAdmin ? ((m&&m.permissoes)||[]) : papelN!=='integrante' ? [] : [...app.querySelectorAll('input[name=g-perm]:checked')].map(x=>x.value);   // só o gestor muda permissões (as regras do banco exigem)
    const lote = [];
    if(m){ const {id, ...x} = m; lote.push({path:'membros/'+id, data:{...x, papel:papelN, apelidos, permissoes}}); }
    else if(emailN) lote.push({path:'membros/'+emailN, data:{nome:e.nome, papel:papelN, email:emailN, apelidos, permissoes, em:Date.now()}}, {path:'pedidos/'+emailN, apagar:true});
    b.disabled = true;
    const funcoes = {...((nomesCfg && nomesCfg.funcoes) || {})}; if(funcs.length) funcoes[e.k] = funcs; else delete funcoes[e.k];
    const naipes = {...((nomesCfg && nomesCfg.naipes) || {})}; if(naipeL.length) naipes[e.k] = naipeL; else delete naipes[e.k];
    const ok = await guarded(async()=>{ await salvarNomesCfg({funcoes, naipes}); if(lote.length) await gravarLote(lote); });
    b.disabled = false;
    if(ok) toast(!m && emailN ? 'Acesso liberado para '+e.nome : !m ? 'Funções salvas (sem acesso ao app)' : 'Salvo');
    return; }
  if(b.dataset.separar && pode('acessos')){ const mesmos = {...((nomesCfg && nomesCfg.mesmos) || {})}; delete mesmos[slug(b.dataset.separar)];
    if(await guarded(()=>salvarMesmos(mesmos))) toast('Separado'); return; }
  if(b.id === 'copylider'){ const l = lideres().find(x=>x.k===r.slice(6)); if(l) copy(l.cultos.filter(c=>nMus(c)&&(ldAno==='tudo'||(c.data||'').startsWith(ldAno))).sort((a,b)=>(a.data||'').localeCompare(b.data||'')).map(zapRep).join('\n\n———\n\n')); return; }
  if(b.dataset.ano){ anoSel = b.dataset.ano; render(); return; }
  if(b.dataset.eu !== undefined){ eu = b.dataset.eu; euManual = true; try{ eu ? localStorage.setItem(LSEU, eu) : localStorage.removeItem(LSEU); }catch(err){} soMeus = false; toast(eu ? 'Olá, '+eu.split(' ')[0]+'!' : 'Pronto'); location.hash = 'agenda'; return; }
  if(b.dataset.voltar){ const cid = b.dataset.voltar, nome = b.dataset.nome; if(delArm !== 'v|'+cid){ delArm = 'v|'+cid; render(); return; } delArm = null; b.disabled = true;
    if(await guarded(()=>setConf(cid, nome, 'sim'))){ if(tgCfg && tgCfg.bot) enviarNotif('confirmou', cid, {campos:{antes:'nao'}, msg:'Pronto! Você voltou para a escala.'}); else { toast('Confirmado. Peça ao gestor do app para colocar seu nome de volta.'); render(); } } else render();
    return; }
  if(b.dataset.conf){ const c = cultos.find(x=>x.id===(b.dataset.cid || r.slice(4))); const n = c && pessoasDe(c).find(isMe); if(!n) return; const v = b.dataset.conf;
    if(v==='n'){
      const k = 'nao|'+c.id; if(delArm !== k){ delArm = k; b.textContent = 'Toque de novo: avisar que não posso'; return; }
      delArm = null; b.disabled = true;
      if(await guarded(()=>setConf(c.id, n, 'nao'))){
        if(tgCfg && tgCfg.bot) enviarNotif('naoposso', c.id, {msg:'Anotado. Seu nome saiu da escala e o gestor do app foi avisado.'}); else { toast('Anotado: você não pode neste culto.'); render(); }
      } else render();
      return;
    }
    const antes = naoPode(c.id, n) ? 'nao' : '';
    b.disabled = true;
    if(await guarded(()=>setConf(c.id, n, v==='1'?'sim':''))){
      if(v==='1' && tgCfg && tgCfg.bot) enviarNotif('confirmou', c.id, {campos:{antes}, msg: antes ? 'Confirmado! Avisamos a banda que você vai poder.' : 'Presença confirmada ✅'});
      else { toast(v==='1'?'Presença confirmada':'Desfeito'); render(); }
    } else render();
    return; }
  if(b.dataset.notif){ const k = b.dataset.notif+'|'+b.dataset.cid; if(notifEnviando) return; if(delArm !== 'n:'+k){ delArm = 'n:'+k; render(); return; } enviarNotif(b.dataset.notif, b.dataset.cid); return; }
  if(b.dataset.copy){ const c = cultos.find(x=>x.id===r.slice(4)); if(c) copy(b.dataset.copy==='rep'?zapRep(c):zapEsc(c)); return; }
  if(b.id === 'copymes'){ copy('*ESCALA '+mesNome(mesSel).toUpperCase()+'*\n\n'+sorted().filter(c=>(c.data||'').startsWith(mesSel)).map(zapEsc).join('\n\n')); return; }
  if(b.id === 'copyano'){ copy(sorted().filter(c=>(c.data||'').startsWith(anoSel) && nMus(c)).map(zapRep).join('\n\n———\n\n')); return; }
  if(b.id === 'gerar'){
    const [y,m] = mesSel.split('-').map(Number); const novos = [];
    for(let d = new Date(y, m-1, 1, 12); d.getMonth() === m-1; d.setDate(d.getDate()+1)){
      const ds = iso(d), tipos = d.getDay()===0 ? ['Dom Manhã','Dom Noite'] : d.getDay()===3 ? ['Quarta'] : [];
      for(const t of tipos) if(!cultos.some(c=>c.data===ds && tipoOf(c)===t)) novos.push({id:'c'+ds+'-'+(t==='Dom Manhã'?'manha':t==='Dom Noite'?'noite':'quarta'), tipo:t, data:ds, hora:TIPOS[t].hora, chegada:TIPOS[t].chegada, lider:'', extra:'', escala:{}});
    }
    if(!novos.length){ toast('Todos os domingos e quartas já existem'); return; }
    b.disabled = true; let ok = 0;
    for(const c of novos){ if(await guarded(()=>saveCulto(c))) ok++; else break; }
    if(ok) toast(ok+' cultos criados'); render(); return;
  }
  if(b.id === 'entrar'){ entrarGoogle(); return; }
  if(b.id === 'topo'){ window.scrollTo({top:0, behavior:'smooth'}); return; }
  if(b.id === 'sair'){ if(window.firebase) firebase.auth().signOut(); return; }
  if(b.dataset.foto){ fotoAlvo = b.dataset.foto; let i = document.getElementById('fotoinput');
    if(!i){ i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.id = 'fotoinput'; i.hidden = true; document.body.appendChild(i);
      i.addEventListener('change', ()=>{ const f = i.files && i.files[0]; i.value = ''; if(f && fotoAlvo) salvarFoto(fotoAlvo, f); }); }
    i.click(); return; }
  if(b.dataset.semfoto){ const n = b.dataset.semfoto, k = 'f:'+slug(n); if(!podeFoto(n)) return; if(delArm !== k){ delArm = k; render(); return; } delArm = null; if(await guarded(()=>db.doc('fotos/'+slug(n)).delete(), 'Foto removida')){ delete fotos[slug(n)]; render(); } return; }
  if(b.id === 'acatualizar'){ toast('Atualizando a lista…'); carregarAcervo(true); return; }
  if(b.dataset.salvanome && pode('acessos')){ const m = membros.find(x=>x.id===b.dataset.salvanome), inp = app.querySelector('input[data-nomecad="'+CSS.escape(b.dataset.salvanome)+'"]');
    const nome = inp ? inp.value.replace(/\s+/g,' ').trim() : ''; if(!m || !nome){ toast('Escreva o nome'); return; }
    const {id, ...x} = m; if(await guarded(()=>gravarLote([{path:'membros/'+id, data:{...x, nome}}]))) toast('Salvo!'); return; }
  if(b.dataset.editarm && $('#mb-email')){ const m = membros.find(x=>x.id===b.dataset.editarm); if(!m) return; $('#mb-email').value = m.id; $('#mb-nome').value = m.nome||''; $('#mb-apelidos').value = (m.apelidos||[]).join(', ');
    const rb = app.querySelector('input[name=mb-papel][value="'+(m.papel||'integrante')+'"]'); if(rb) rb.checked = true; $('#mbf').scrollIntoView({behavior:'smooth', block:'center'}); toast('Edite e toque em Adicionar para salvar'); return; }
  if(b.id === 'tgconectar'){
    const a = new Uint8Array(12); crypto.getRandomValues(a);
    const cod = Array.from(a, x => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'[x % 56]).join('');
    b.disabled = true;
    if(await guarded(()=>db.doc('telegramCodigos/'+cod).set({email:authUser.email.toLowerCase(), nome:(membro&&membro.nome)||authUser.displayName||'', criado:Date.now()}))) tgCodigo = cod;
    render(); return;
  }
  if(b.id === 'tgdesligar'){
    if(delArm !== 'tg'){ delArm = 'tg'; render(); return; }
    delArm = null; b.disabled = true;
    await guarded(()=>db.doc('telegram/'+authUser.email.toLowerCase()).delete(), 'Telegram desconectado'); render(); return;
  }
  if(b.dataset.simular){ papel = b.dataset.simular; try{ localStorage.setItem('escala-louvor-demo-papel', papel); }catch(err){} aplicaPapel(); render(); return; }
  if(b.id === 'imptextook'){ const t = $('#imptexto').value; if(!t.trim()){ toast('Cole o texto primeiro'); return; } processarArquivo(new File([t], 'texto colado.txt', {type:'text/plain'})); return; }
  if(b.id === 'impconfirma'){ confirmarImportacao(b); return; }
  if(b.id === 'impcancela'){ imp.dados = null; imp.arquivo = ''; imp.erro = ''; render(); return; }
  if(b.id === 'exportar'){ exportarBackup(); return; }
  if(b.id === 'migrar'){ migrar(b); return; }
  if(b.id === 'recarregar'){ location.reload(); return; }
  if(b.id === 'demoCarregar'){ try{ const r = await fetch('dados-iniciais.json', {cache:'no-store'}); imp.aba = 'backup'; imp.dados = {backup:await r.json()}; imp.arquivo = 'dados-iniciais.json'; imp.erro = ''; location.hash = 'importar-backup'; render(); }catch(err){ toast('Não encontrei dados-iniciais.json'); } return; }
  if(b.id === 'demoLimpar'){ if(delArm !== 'demo'){ delArm = 'demo'; render(); return; } delArm = null; db._limpar(); toast('Dados apagados'); return; }
  if(b.dataset.aprovar){ const id = b.dataset.aprovar, p = pedidos.find(x=>x.id===id) || {}; b.disabled = true;
    await guarded(()=>gravarLote([{path:'membros/'+id, data:{nome:p.nome||'', papel:b.dataset.papelnovo, email:id, em:Date.now()}}, {path:'pedidos/'+id, apagar:true}]), 'Acesso liberado'); return; }
  if(b.dataset.recusar){ await guarded(()=>db.doc('pedidos/'+b.dataset.recusar).delete(), 'Pedido recusado'); return; }
  if(b.dataset.rmembro){ const id = b.dataset.rmembro; if(!isAdmin && (membros.find(x=>x.id===id)||{}).papel==='escalador'){ toast('Só um gestor do app tira o acesso de outro gestor'); return; } if(delArm !== 'm:'+id){ delArm = 'm:'+id; render(); toast('Toque de novo para remover'); return; } delArm = null; await guarded(()=>db.doc('membros/'+id).delete(), 'Removido'); return; }
  if(b.dataset.accat !== undefined){ acCat = b.dataset.accat; render(); return; }
  if(b.dataset.acand !== undefined){ acAnd = b.dataset.acand; render(); return; }
  if(b.dataset.aclid !== undefined){ acLid = b.dataset.aclid; render(); return; }
  if(b.id === 'mdel' && mdraft){ if(delArm !== mdraft.id){ delArm = mdraft.id; render(); return; } b.disabled = true; if(await guarded(()=>delMusica(mdraft.id), 'Música removida')) location.hash = 'musicas'; else render(); return; }
  if(b.id === 'cfged'){ cfgDraft = JSON.parse(JSON.stringify(config || {})); render(); return; }
  if(edraft){
    if(b.dataset.tipo){ const old = TIPOS[tipoOf(edraft)]; edraft.tipo = b.dataset.tipo; const nt = TIPOS[edraft.tipo];
      if(!edraft.hora || edraft.hora===old.hora) edraft.hora = nt.hora; if(!edraft.chegada || edraft.chegada===old.chegada) edraft.chegada = nt.chegada; render(); return; }
    if(b.dataset.extra){ edraft.extra = b.dataset.extra; render(); return; }
    if(b.id === 'del'){ if(delArm !== edraft.id){ delArm = edraft.id; render(); return; } b.disabled = true; if(await guarded(()=>delCulto(edraft.id), 'Culto apagado')) location.hash = 'mes'; else render(); return; }
  }
  if(draft){
    if(b.dataset.addsong){ const i = draft.musicas.findIndex(x=>!x.nome.trim()); const am = acFind(b.dataset.addsong); const it = {nome:b.dataset.addsong, tom:b.dataset.addtom||'', link:b.dataset.addlink||(am?safeUrl(am.link):'')||''}; if(i<0) draft.musicas.push(it); else draft.musicas[i] = it; render(); toast(it.nome+' adicionada'); return; }
    if(b.id === 'add'){ draft.musicas.push({nome:'',tom:'',link:''}); render(); const ins = app.querySelectorAll('[data-k="nome"]'); ins[ins.length-1]?.focus(); return; }
    if(b.dataset.rm !== undefined){ draft.musicas.splice(+b.dataset.rm,1); render(); return; }
    if(b.dataset.mv !== undefined){ const i = +b.dataset.mv, j = i + (+b.dataset.d); if(j<0||j>=draft.musicas.length) return; [draft.musicas[i],draft.musicas[j]] = [draft.musicas[j],draft.musicas[i]]; render(); return; }
  }
});
app.addEventListener('input', e=>{
  const t = e.target;
  if(t.id === 'notiftxt'){ notifTxt[t.dataset.ntk] = t.value; return; }
  if(t.id === 'acq'){ acQ = t.value; $('#acbox').innerHTML = acRows(); botaoTopo(); return; }
  if(t.id === 'rq'){ $('#rbox').innerHTML = repAcRows(t.value); return; }
  if(mdraft && t.dataset.m){ mdraft[t.dataset.m] = t.value; return; }
  if(t.id === 'gsq'){ gsQ = t.value; const pos = t.selectionStart; render(); const n = $('#gsq'); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(err){} } return; }
  if(t.id === 'eqq'){ eqQ = t.value; const pos = t.selectionStart; render(); const n = $('#eqq'); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(err){} } return; }
  if(t.id === 'ldq'){ ldQ = t.value; const pos = t.selectionStart; render(); const n = $('#ldq'); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(err){} } return; }
  if(t.id === 'q'){ libQ = t.value; $('#libbox').innerHTML = libRows(); return; }
  if(t.id === 'euq'){ const q = norm(t.value); app.querySelectorAll('#pick button').forEach(b=>b.hidden = !!q && !norm(b.dataset.eu).includes(q)); return; }
  if(t.id === 'ms'){ if(t.value){ mesSel = t.value; render(); } return; }
  if(cfgDraft && t.dataset.c){ cfgDraft[t.dataset.c] = t.dataset.c==='igreja' ? t.value : t.value.split('\n').map(s=>s.trim()).filter(Boolean); return; }
  if(edraft){ if(t.dataset.f) edraft[t.dataset.f] = t.value; if(t.dataset.p){ if(t.dataset.p==='lider') edraft.lider = t.value; else edraft.escala[t.dataset.p] = t.value; } return; }
  if(draft){
    if(t.dataset.f) draft[t.dataset.f] = t.value;
    if(t.dataset.s !== undefined){ const s = draft.musicas[+t.dataset.s]; s[t.dataset.k] = t.value;
      if(t.dataset.k==='nome' && !s.tom){ const cl = cultos.find(x=>x.id===draft.id); const lt = cl ? tomDoLider(cl.lider, t.value) : ''; const am = acFind(t.value); if(am && am.link && !s.link){ s.link = safeUrl(am.link); const lk = app.querySelector('[data-s="'+t.dataset.s+'"][data-k="link"]'); if(lk) lk.value = s.link; } const hit = lt ? {tom:lt} : (am && am.tom) ? am : library('').find(x=>norm(x.nome)===norm(t.value)); if(hit&&hit.tom){ s.tom = hit.tom; const k = app.querySelector('[data-s="'+t.dataset.s+'"][data-k="tom"]'); if(k) k.value = hit.tom; } } }
  }
});
app.addEventListener('change', async e=>{
  const t = e.target;
  if(t.name === 'g-papel'){ const g = $('#g-perms'); if(g) g.hidden = t.value !== 'integrante'; return; }
  if(t.id === 'gs-todos'){ gsTodos = t.checked; render(); return; }
  if(t.id === 'gs-func'){ gsFunc = t.value; render(); return; }
  if(t.name === 'gs-pess' || t.name === 'gs-sub'){
    const k = t.name === 'gs-pess' ? t.value : t.dataset.k, c = app.querySelector('input[name=gs-pess][value="'+CSS.escape(k)+'"]');
    if(t.name === 'gs-sub' && t.checked && c) c.checked = true;
    const d = app.querySelector('[data-subs="'+CSS.escape(k)+'"]'); if(d && c) d.hidden = !c.checked;
    gsPend[gsFunc+'|'+k] = {on: !!(c && c.checked), subs: [...app.querySelectorAll('input[name=gs-sub][data-k="'+CSS.escape(k)+'"]:checked')].map(y=>y.value)};
    return; }
  if(t.name === 'g-func' && t.value === 'Vocal'){ const n = $('#g-naipe'); if(n) n.hidden = !t.checked; return; }
  if(t.name === 'g-func' && t.value === 'Instrumentista'){ const n = $('#g-instr'); if(n) n.hidden = !t.checked; return; }
  if((t.name === 'g-naipe' || t.name === 'g-instr') && t.checked){ const c = app.querySelector('input[name=g-func][value="'+(t.name==='g-naipe'?'Vocal':'Instrumentista')+'"]'); if(c) c.checked = true; return; }
  if(t.id === 'impfile' && t.files && t.files[0]){ processarArquivo(t.files[0]); return; }
  if(t.id === 'optAvisos'){ imp.opcoes.avisos = t.checked; return; }
  if(t.id === 'optCriar'){ imp.opcoes.criar = t.checked; render(); return; }
  if(t.id === 'optMembros'){ imp.opcoes.membros = t.checked; return; }
  if(t.dataset.papel){ const m = membros.find(x=>x.id===t.dataset.papel); if(m){ const {id, ...x} = m; await guarded(()=>db.doc('membros/'+id).set({...x, papel:t.value}), 'Perfil alterado'); } return; }
  if(t.id === 'consultaAberta'){ await guarded(()=>db.doc('config/acesso').set({consultaAberta:t.checked}), t.checked ? 'Consulta aberta' : 'Consulta só para membros'); return; }
});
app.addEventListener('submit', async e=>{
  e.preventDefault();
  if(e.target.id === 'mbf'){
    const email = $('#mb-email').value.trim().toLowerCase(), nome = $('#mb-nome').value.trim(), p = (app.querySelector('input[name=mb-papel]:checked')||{}).value || 'integrante';
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ toast('Informe um e-mail válido'); return; }
    const apelidos = ($('#mb-apelidos').value||'').split(',').map(x=>x.trim()).filter(x=>x && norm(x)!==norm(nome));
    const existe = membros.some(m=>m.id===email);
    if(await guarded(()=>gravarLote([{path:'membros/'+email, data:{nome, papel:p, email, apelidos, em:Date.now()}}, {path:'pedidos/'+email, apagar:true}]), existe?'Cadastro atualizado':'Pessoa adicionada')){ e.target.reset(); }
    return;
  }
  const btn = e.target.querySelector('[type=submit]');
  if(e.target.id === 'mf' && mdraft){
    if(!mdraft.nome.trim()){ toast('Informe o nome da música'); $('#mf-nome').focus(); return; }
    const id = mdraft.isNew ? acId(mdraft) : mdraft.id;
    if(mdraft.isNew && acervo.some(x=>x.id===id)){ toast('Essa música já está no acervo'); return; }
    btn.disabled = true; if(await guarded(()=>saveMusica(id, mdraft), 'Música salva')) location.hash = 'musicas'; else btn.disabled = false; return;
  }
  if(e.target.id === 'cf'){ btn.disabled = true; if(await guarded(()=>saveConfig(cfgDraft), 'Avisos salvos')) cfgDraft = null; render(); return; }
  if(e.target.id === 'ef' && edraft){
    if(!edraft.data){ toast('Escolha a data'); $('#fdt').focus(); return; }
    if(tipoOf(edraft)==='Especial' && !edraft.extra.trim()){ toast('Dê um nome ao evento'); $('#fx').focus(); return; }
    btn.disabled = true;
    if(await guarded(()=>saveCulto(edraft), 'Escala salva')) location.hash = 'ver-'+edraft.id; else btn.disabled = false;
    return;
  }
  if(e.target.id === 'rf' && draft){
    if(!draft.musicas.some(s=>s.nome.trim())){ toast('Adicione pelo menos uma música'); return; }
    btn.disabled = true;
    if(await guarded(()=>saveRep(draft.id, draft), 'Repertório publicado')) location.hash = 'ver-'+draft.id; else btn.disabled = false;
  }
});

/* ---------- Carga inicial (dados-iniciais.js) ----------
   Soma ao banco o que ainda não existe (cultos, repertórios, músicas, avisos).
   Nunca sobrescreve o que já está gravado. Quando chegarem dados novos,
   acrescente em dados-iniciais.json/.js e mude "seedVersao": o app soma de novo. */
async function aplicarCargaInicial(){
  const D = window.DADOS_INICIAIS; if(!D || !D.seedVersao || !isAdmin) return;
  try{
    const ms = await db.doc('meta/app').get(); const m = ms.exists ? ms.data() : {};
    if(m.seed === D.seedVersao) return;
    const existentes = async col => new Set((await db.collection(col).get()).docs.map(x=>x.id));
    const [ec, er, ea] = await Promise.all([existentes('cultos'), existentes('repertorios'), existentes('acervo')]);
    const ops = [];
    for(const c of D.cultos||[]) if(!ec.has(c.id)){ const {id, ...x} = c; ops.push({path:'cultos/'+id, data:x}); }
    for(const [id, r] of Object.entries(D.repertorios||{})) if(!er.has(id)) ops.push({path:'repertorios/'+id, data:r});
    for(const a of D.acervo||[]) if(!ea.has(a.id)){ const {id, ...x} = a; ops.push({path:'acervo/'+id, data:x}); }
    const cg = await db.doc('config/geral').get(); if(!cg.exists && D.config) ops.push({path:'config/geral', data:D.config});
    ops.push({path:'meta/app', data:{...m, schema:m.schema||SCHEMA_VERSION, versaoApp:APP_VERSION, seed:D.seedVersao, em:Date.now()}});
    await gravarLote(ops);
    if(ops.length > 1) toast((ops.length-1)+' registros da carga inicial adicionados');
  }catch(e){ console.error('carga inicial', e); }
}

/* ---------- Início: banco, login e perfis ---------- */
let unsubs = [];
function aplicaPapel(){ isAdmin = papel === 'escalador'; canMember = isAdmin || papel === 'integrante'; }
function desligarTudo(){ unsubs.forEach(f=>{ try{ f(); }catch(e){} }); unsubs = []; loaded = false; }
function assinar(){
  desligarTudo();
  const timer = setTimeout(()=>{ slow = true; render(); }, 10000);
  const editing = () => draft || edraft || cfgDraft || mdraft || impBusy;
  let gotC = false, gotR = false;
  const ready = (fresh) => { const first = !loaded; if(gotC && gotR) loaded = true; if(fresh){ clearTimeout(timer); slow = false; } if(first && loaded) onHash(); else if(loaded && !editing()) render(); };
  const falha = (q) => (e) => { console.error(q, e); };
  const on = (ref, cb, q) => unsubs.push(ref.onSnapshot(cb, falha(q)));
  cRec = []; cHist = []; rRec = {}; rHist = {}; fRec = []; fHist = []; cRecServidor = false; hist.estado = 'nao'; acervoEstado = 'nao';
  on(db.collection('cultos').where('data','>=',corteData()), s=>{ cRec = s.docs.map(d=>({id:d.id, ...d.data()})); juntar(); gotC = true; if(!s.metadata.fromCache) cRecServidor = true; ready(!s.metadata.fromCache); }, 'cultos');
  on(db.collection('repertorios').where('data','>=',corteData()), s=>{ const m = {}; for(const d of s.docs) m[d.id] = d.data(); rRec = m; juntar(); gotR = true; ready(!s.metadata.fromCache); }, 'repertorios');
  const re = () => { if(loaded && !editing()) render(); };
  on(db.collection('confirmacoes').where('em','>=',corteMs()), s=>{ fRec = s.docs.map(d=>({id:d.id, ...d.data()})); juntar(); re(); }, 'confirmacoes');
  on(db.collection('fotos'), s=>{ const f = {}; s.docs.forEach(d=>{ const x = d.data(); if(x && x.img) f[d.id] = x.img; }); fotos = f; re(); }, 'fotos');
  if(pode('musicas')) on(db.collection('acervo'), s=>{ acervo = s.docs.map(d=>({id:d.id, ...d.data()})); acervoEstado = 'ok'; re(); }, 'acervo');   // quem edita o acervo vê ao vivo

  on(db.doc('config/geral'), s=>{ config = s.exists ? s.data() : null; re(); }, 'config');
  on(db.doc('config/nomes'), s=>{ nomesCfg = s.exists ? s.data() : null; nomesLido = true; re(); }, 'config/nomes');
  on(db.doc('meta/app'), s=>{
    if(!s.exists && isAdmin){ meta = {schema:SCHEMA_VERSION}; db.doc('meta/app').set({schema:SCHEMA_VERSION, versaoApp:APP_VERSION, em:Date.now()}).catch(()=>{}); }
    else meta = s.exists ? s.data() : {schema:SCHEMA_VERSION};
    re(); }, 'meta');
  if(pode('acessos')){
    on(db.collection('membros'), s=>{ membros = s.docs.map(d=>({id:d.id, ...d.data()})); re(); }, 'membros');
    on(db.collection('pedidos'), s=>{ pedidos = s.docs.map(d=>({id:d.id, ...d.data()})); re(); }, 'pedidos');
    on(db.doc('config/acesso'), s=>{ acessoCfg = s.exists ? s.data() : null; re(); }, 'acesso');
    on(db.collection('telegram'), s=>{ tgLig = s.docs.map(d=>d.id); re(); }, 'telegram');
  }
  if(authUser){
    on(db.doc('config/telegram'), s=>{ tgCfg = s.exists ? s.data() : null; re(); }, 'config/telegram');
    on(db.doc('telegram/'+authUser.email.toLowerCase()), s=>{ const antes = tgMeu; tgMeu = s.exists ? s.data() : null; if(tgMeu && !antes && tgCodigo){ tgCodigo = ''; toast('Telegram conectado'); } re(); }, 'telegram/eu');
  }
}
async function entrarGoogle(){
  const prov = new firebase.auth.GoogleAuthProvider();
  try{ await firebase.auth().signInWithPopup(prov); }
  catch(e){ if(e && /popup|cancelled|operation-not-supported/.test(e.code||'')) await firebase.auth().signInWithRedirect(prov); else { console.error(e); toast('Não foi possível entrar: '+(e.code||e.message)); } }
}
async function entrar(u){
  const email = String(u.email||'').toLowerCase();
  fase = 'carregando'; loaded = false; render();
  let m = null;
  try{ const s = await db.doc('membros/'+email).get(); m = s.exists ? s.data() : null; }catch(e){ console.error(e); }
  if(!m && CFG.donoEmail && CFG.donoEmail.toLowerCase() === email){
    m = {nome:u.displayName||'', papel:'escalador', email, em:Date.now()};
    try{ await db.doc('membros/'+email).set(m); }catch(e){ console.error(e); }
  }
  if(!m){
    let aberta = false; try{ const s = await db.doc('config/acesso').get(); aberta = s.exists && !!s.data().consultaAberta; }catch(e){}
    if(aberta) m = {nome:'', papel:'consulta'};
    else {
      try{ await db.doc('pedidos/'+email).set({nome:u.displayName||'', em:Date.now()}); }catch(e){ console.error(e); }
      fase = 'pendente'; render();
      unsubs.push(db.doc('membros/'+email).onSnapshot(s=>{ if(s.exists) entrar(u); }, ()=>{}));
      return;
    }
  }
  membro = m; papel = m.papel || 'consulta'; aplicaPapel();
  if(m.nome){ eu = m.nome; euManual = false; try{ localStorage.removeItem(LSEU); }catch(e){} }
  fase = 'app';
  await aplicarCargaInicial();
  assinar();
}
document.addEventListener('error', e => { if(e.target && e.target.matches && e.target.matches('img[data-somecapa]')) e.target.remove(); }, true);
// Funciona sem internet: guarda o app no aparelho (os dados já ficam no cache do Firebase)
if('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', ()=>navigator.serviceWorker.register('sw.js?v='+APP_VERSION, {updateViaCache:'none'}).catch(()=>{}));
async function boot(){
  const temFirebase = CFG.firebase && CFG.firebase.apiKey && window.firebase;
  if(temFirebase){
    mode = 'firebase';
    firebase.initializeApp(CFG.firebase);
    db = firebase.firestore();
    try{ await db.enablePersistence({synchronizeTabs:true}); }catch(e){}
    firebase.auth().onAuthStateChanged(u=>{
      authUser = u; desligarTudo(); membro = null; papel = ''; tgMeu = null; tgCfg = null; tgCodigo = ''; aplicaPapel();
      if(!u){ fase = 'login'; render(); return; }
      entrar(u);
    });
    firebase.auth().getRedirectResult().catch(e=>{ console.error(e); toast('Não foi possível entrar: '+(e.code||e.message)); });
  } else {
    mode = 'local';
    db = LocalDB('escala-louvor-demo');
    try{ papel = localStorage.getItem('escala-louvor-demo-papel') || 'escalador'; }catch(e){ papel = 'escalador'; }
    aplicaPapel(); fase = 'app';
    await aplicarCargaInicial();
    assinar();
  }
  verificarVersao(); setInterval(verificarVersao, 10*60*1000);
  document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) verificarVersao(); });
}
render();
boot();

}
