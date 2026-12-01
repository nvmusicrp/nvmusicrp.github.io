// =====================================================================
// firestore.mjs — acesso ao Firestore pela API REST, com a conta de
// serviço do Firebase (sem bibliotecas: roda no Cloudflare Workers).
// =====================================================================

const ESCOPO = 'https://www.googleapis.com/auth/datastore';
let cacheToken = null;   // reaproveitado enquanto o Worker continua "quente"

const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlTexto = s => b64url(new TextEncoder().encode(s));

async function chavePrivada(pem) {
  const corpo = pem.replace(/-----[^-]+-----/g, '').replace(/\\n/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(corpo), c => c.charCodeAt(0));
  return crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
}

export async function assinarJWT(conta, agoraSeg) {
  const cab = b64urlTexto(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const corpo = b64urlTexto(JSON.stringify({ iss: conta.client_email, scope: ESCOPO, aud: conta.token_uri || 'https://oauth2.googleapis.com/token', iat: agoraSeg, exp: agoraSeg + 3600 }));
  const chave = await chavePrivada(conta.private_key);
  const ass = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', chave, new TextEncoder().encode(cab + '.' + corpo));
  return cab + '.' + corpo + '.' + b64url(ass);
}

async function token(conta, http) {
  const agora = Math.floor(Date.now() / 1000);
  if (cacheToken && cacheToken.email === conta.client_email && cacheToken.exp > agora + 120) return cacheToken.valor;
  const jwt = await assinarJWT(conta, agora);
  const r = await http(conta.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + jwt
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('Google recusou a chave do Firebase: ' + JSON.stringify(j));
  cacheToken = { email: conta.client_email, valor: j.access_token, exp: agora + (j.expires_in || 3600) };
  return j.access_token;
}

// ---------- conversão de valores ----------
export function paraValor(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: v.length ? { values: v.map(paraValor) } : {} };
  if (typeof v === 'object') return { mapValue: { fields: paraCampos(v) } };
  return { stringValue: String(v) };
}
export function paraCampos(o) { const f = {}; for (const [k, v] of Object.entries(o || {})) if (v !== undefined) f[k] = paraValor(v); return f; }
export function deValor(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(deValor);
  if ('mapValue' in v) return deCampos(v.mapValue.fields);
  if ('referenceValue' in v) return v.referenceValue;
  if ('geoPointValue' in v) return v.geoPointValue;
  return null;
}
export function deCampos(f) { const o = {}; for (const [k, v] of Object.entries(f || {})) o[k] = deValor(v); return o; }
const deDoc = d => ({ id: d.name.split('/').pop(), ...deCampos(d.fields) });

/** Cliente simples: get, set (substitui o documento), del, list, cultosDesde, getMany. */
export function criarFirestore(conta, http = fetch) {
  const base = 'https://firestore.googleapis.com/v1/projects/' + conta.project_id + '/databases/(default)/documents';
  const chamar = async (url, opcoes = {}) => {
    const t = await token(conta, http);
    const r = await http(url, { ...opcoes, headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json', ...(opcoes.headers || {}) } });
    if (r.status === 404) return null;
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('Firestore ' + r.status + ': ' + JSON.stringify(j).slice(0, 300));
    return j;
  };
  const caminho = p => p.split('/').map(encodeURIComponent).join('/');
  return {
    async get(p) { const j = await chamar(base + '/' + caminho(p)); return j && j.name ? deDoc(j) : null; },
    async set(p, dados) { await chamar(base + '/' + caminho(p), { method: 'PATCH', body: JSON.stringify({ fields: paraCampos(dados) }) }); },
    async del(p) { await chamar(base + '/' + caminho(p), { method: 'DELETE' }); },
    /** Grava só um campo dentro de um mapa (ex.: escala.c2026-12-06-noite), sem tocar no resto do documento. */
    async setCampo(p, mapa, chave, valor) {
      const fp = mapa + '.`' + String(chave).replace(/[`\\]/g, '') + '`';
      await chamar(base + '/' + caminho(p) + '?updateMask.fieldPaths=' + encodeURIComponent(fp) + '&currentDocument.exists=true',
        { method: 'PATCH', body: JSON.stringify({ fields: { [mapa]: { mapValue: { fields: { [chave]: paraValor(valor) } } } } }) });
    },
    async list(colecao) {
      const out = []; let pagina = '';
      do {
        const j = await chamar(base + '/' + caminho(colecao) + '?pageSize=300' + (pagina ? '&pageToken=' + encodeURIComponent(pagina) : ''));
        for (const d of (j && j.documents) || []) out.push(deDoc(d));
        pagina = j && j.nextPageToken;
      } while (pagina);
      return out;
    },
    async query(colecao, campo, op, valor) {
      const j = await chamar(base + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: colecao }],
        where: { fieldFilter: { field: { fieldPath: campo }, op, value: paraValor(valor) } }
      } }) });
      return (j || []).filter(x => x.document).map(x => deDoc(x.document));
    },
    async cultosDesde(dataIso) {
      const j = await chamar(base + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: 'cultos' }],
        where: { fieldFilter: { field: { fieldPath: 'data' }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: dataIso } } }
      } }) });
      return (j || []).filter(x => x.document).map(x => deDoc(x.document));
    },
    async getMany(paths) {
      if (!paths.length) return {};
      const nome = p => 'projects/' + conta.project_id + '/databases/(default)/documents/' + p;
      const j = await chamar(base + ':batchGet', { method: 'POST', body: JSON.stringify({ documents: paths.map(nome) }) });
      const out = {};
      for (const x of j || []) if (x.found) { const d = deDoc(x.found); out[d.id] = d; }
      return out;
    }
  };
}
