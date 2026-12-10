var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// importadores.js
var require_importadores = __commonJS({
  "importadores.js"(exports, module) {
    (function(root) {
      "use strict";
      const BANDA = ["Teclado", "Guitarra", "Viol\xE3o", "Baixo", "Bateria"];
      const VOCAL = ["Vocal 1", "Vocal 2", "Vocal 3"];
      const POS2 = [...BANDA, ...VOCAL];
      const MESES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
      const MES3 = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
      const TIPO_PADRAO = {
        "Dom Manh\xE3": { hora: "08:30", chegada: "07:00" },
        "Dom Noite": { hora: "18:30", chegada: "16:30" },
        "Quarta": { hora: "19:30", chegada: "19:00" },
        "Especial": { hora: "", chegada: "" }
      };
      const norm2 = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
      const slug = (s) => norm2(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      const pad = (n) => String(n).padStart(2, "0");
      const iso = (y, m, d) => y + "-" + pad(m) + "-" + pad(d);
      const SIGLAS = ["nv", "dm", "libras", "tv"];
      const PARTICULAS = ["de", "da", "do", "das", "dos", "e", "di", "du"];
      function nomeProprio(s) {
        s = String(s ?? "").replace(/\s+/g, " ").trim();
        if (!s || s === "-" || s === "\u2013") return s ? "-" : "";
        if (s !== s.toUpperCase()) return s;
        return s.toLowerCase().split(" ").map((w, i) => i > 0 && PARTICULAS.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      }
      function capitalizar(s) {
        s = String(s || "").trim().toLowerCase();
        return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
      }
      function tipoDe2(titulo) {
        const t = norm2(titulo);
        if (/manha/.test(t)) return { tipo: "Dom Manh\xE3", extra: "" };
        if (/noite/.test(t)) return { tipo: "Dom Noite", extra: "" };
        if (/quarta/.test(t)) return { tipo: "Quarta", extra: "" };
        return { tipo: "Especial", extra: capitalizarTitulo(titulo) };
      }
      function capitalizarTitulo(s) {
        s = String(s || "").replace(/\*/g, "").trim();
        if (s !== s.toUpperCase()) return s;
        return s.toLowerCase().split(" ").map((w, i) => SIGLAS.includes(w) ? w.toUpperCase() : i > 0 && PARTICULAS.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      }
      function idCulto(data, tipo, extra) {
        const base = tipo === "Dom Manh\xE3" ? "manha" : tipo === "Dom Noite" ? "noite" : tipo === "Quarta" ? "quarta" : slug(extra).slice(0, 40) || "especial";
        return "c" + data + "-" + base;
      }
      function mesDe(palavra) {
        const p = norm2(palavra).replace(/[^a-z]/g, "");
        let i = MESES.indexOf(p);
        if (i >= 0) return i + 1;
        i = MES3.indexOf(p.slice(0, 3));
        return i >= 0 ? i + 1 : 0;
      }
      function pdfParaLinhas(pages) {
        const linhas = [];
        for (const pg of pages) {
          const meio = pg.width / 2;
          for (const col of [0, 1]) {
            const its = pg.items.filter((it) => it.str.trim() && (col === 0 ? it.x < meio : it.x >= meio));
            const grupos = [];
            for (const it of its.sort((a, b) => b.y - a.y || a.x - b.x)) {
              const g = grupos.find((g2) => Math.abs(g2.y - it.y) < 3);
              if (g) g.items.push(it);
              else grupos.push({ y: it.y, items: [it] });
            }
            const RE_ROT = /^(TECLADO|GUITARRA|VIOL[AÃ]O|BAIXO|BATERIA|VOCAL)$/i;
            const temRot = (g) => g.items.some((i) => RE_ROT.test(i.str.trim()));
            for (const g of grupos.slice()) {
              if (temRot(g) || g.items.some((i) => /[–—-]|\d{2}/.test(i.str) && !/^x+$/i.test(i.str.trim()))) continue;
              const alvo = grupos.filter((o) => o !== g && temRot(o) && Math.abs(o.y - g.y) <= 7).sort((a, b) => Math.abs(a.y - g.y) - Math.abs(b.y - g.y))[0];
              if (alvo) {
                alvo.items.push(...g.items);
                grupos.splice(grupos.indexOf(g), 1);
              }
            }
            for (const g of grupos.sort((a, b) => b.y - a.y)) linhas.push(g.items.sort((a, b) => a.x - b.x).map((i) => i.str.trim()).join(" ").replace(/\s+/g, " "));
          }
        }
        return linhas;
      }
      function lerEscalaLinhas(linhas, opcoes) {
        opcoes = opcoes || {};
        let ano = opcoes.ano || (/* @__PURE__ */ new Date()).getFullYear();
        const cultos = [], ignoradas = [];
        let atual = null;
        const RE_CAB = /^(.+?)\s*[–—-]\s*(\d{1,2})\s*(?:de\s+)?([A-Za-zÀ-ÿ]+)(?:\s*[–—-]\s*(.+))?$/i;
        const valor = (v) => {
          v = String(v || "").trim();
          if (!v) return "";
          if (/^[–—-]+$/.test(v)) return "-";
          if (/^x+$/i.test(v)) return "-";
          return nomeProprio(v);
        };
        const RE_POS = /(TECLADO|GUITARRA|VIOL[AÃ]O|BAIXO|BATERIA|VOCAL\s*\d)/gi;
        for (let raw of linhas) {
          const l = String(raw || "").replace(/\s+/g, " ").trim();
          if (!l) continue;
          const mAno = l.match(/ESCALA\s+([A-Za-zÇç]+)\s+(\d{4})/i);
          if (mAno) {
            ano = +mAno[2];
            continue;
          }
          const n = norm2(l);
          if (/^banda\s*vocal$/.test(n) || n === "banda" || n === "vocal") continue;
          const mLid = l.match(/^L[IÍ]DER\s*[–—:-]?\s*(.+)$/i);
          if (atual && /^L[IÍ]DER\s*[–—:-]*$/i.test(l)) continue;
          if (mLid && atual) {
            atual.lider = valor(mLid[1]);
            continue;
          }
          const mCab = l.match(RE_CAB);
          if (mCab && mesDe(mCab[3]) && !/^(teclado|guitarra|violao|baixo|bateria|vocal)/.test(n)) {
            const mes = mesDe(mCab[3]);
            const { tipo, extra } = tipoDe2(mCab[1]);
            const data = iso(ano, mes, +mCab[2]);
            const destaque = mCab[4] ? capitalizarTitulo(mCab[4]) : "";
            const ex = tipo === "Especial" ? extra : destaque;
            atual = { id: idCulto(data, tipo, ex), tipo, extra: ex, data, hora: TIPO_PADRAO[tipo].hora, chegada: TIPO_PADRAO[tipo].chegada, lider: "", escala: Object.fromEntries(POS2.map((p) => [p, ""])) };
            cultos.push(atual);
            continue;
          }
          if (atual && !atual._pos && !atual._dest && !RE_POS.test(l) && !/^(horarios|envio|sobre|recomenda)/.test(n)) {
            RE_POS.lastIndex = 0;
            const d = capitalizarTitulo(l.replace(/^especial\s*[–—-]\s*/i, ""));
            atual.extra = atual.extra ? atual.extra + " \xB7 " + d : d;
            atual._dest = true;
            continue;
          }
          RE_POS.lastIndex = 0;
          if (atual && RE_POS.test(l)) {
            RE_POS.lastIndex = 0;
            const partes = l.split(RE_POS).map((x) => x.trim());
            for (let i = 1; i < partes.length; i += 2) {
              const chave = partes[i].toUpperCase().replace(/\s+/g, " ");
              const pos = chave.startsWith("VOCAL") ? "Vocal " + chave.replace(/\D/g, "") : POS2.find((p) => norm2(p) === norm2(chave));
              if (pos && POS2.includes(pos)) atual.escala[pos] = valor(partes[i + 1] || "");
            }
            atual._pos = true;
            continue;
          }
          RE_POS.lastIndex = 0;
          ignoradas.push(l);
        }
        for (const c of cultos) {
          delete c._pos;
          delete c._dest;
        }
        const extras = lerAvisosDoPdf(ignoradas);
        for (const c of cultos) {
          const h2 = extras.horas[c.tipo];
          if (h2) {
            if (h2.hora) c.hora = h2.hora;
            if (h2.chegada) c.chegada = h2.chegada;
          }
        }
        return { cultos, ignoradas, avisos: extras.avisos };
      }
      function lerAvisosDoPdf(linhas) {
        const horas = {}, avisos = { horarios: [], prazos: [], apoio: [], recs: [] };
        let secao = "", ultimoTipo = "", emApoio = false;
        const hhmm = (s) => {
          const m = String(s).match(/(\d{1,2})\s*h\s*(\d{2})?/i);
          return m ? pad(+m[1]) + ":" + pad(m[2] ? +m[2] : 0) : "";
        };
        const limpa = (s) => s.replace(/^[•●o\-\*·]\s+/, "").replace(/^\*/, "").trim();
        for (const l of linhas) {
          const n = norm2(l);
          if (/^horarios:?$/.test(n)) {
            secao = "h";
            continue;
          }
          if (/^(sobre )?envio/.test(n)) {
            secao = "p";
            emApoio = false;
            continue;
          }
          if (/^recomendacoes/.test(n)) {
            secao = "r";
            continue;
          }
          if (secao === "h") {
            const t = /manha/.test(n) ? "Dom Manh\xE3" : /noite/.test(n) ? "Dom Noite" : /quarta/.test(n) ? "Quarta" : "";
            if (t && /\d\s*h/.test(n)) {
              ultimoTipo = t;
              horas[t] = { hora: hhmm(l.split(":").slice(1).join(":")), chegada: "" };
              avisos.horarios.push(capitalizar(limpa(l)).replace(/(\d)h(\d{2})/g, "$1h$2"));
              continue;
            }
            if (/chegada|sound|passagem/.test(n) && ultimoTipo) {
              horas[ultimoTipo].chegada = hhmm(l.split(/[–—-]/).pop());
              avisos.horarios[avisos.horarios.length - 1] += " \xB7 chegada para passagem de som " + hhmm(l.split(/[–—-]/).pop()).replace(":", "h");
              continue;
            }
          }
          if (secao === "p") {
            if (/encaminhar|tambem para/.test(n)) {
              emApoio = true;
              continue;
            }
            if (emApoio && /^o\s/.test(l.trim())) {
              avisos.apoio.push(limpa(l).replace(/^([^:]+):/, (m, a) => capitalizarTitulo(a).replace(/^Libras/, "LIBRAS") + ":"));
              continue;
            }
            if (/^[•●]/.test(l.trim())) emApoio = false;
            avisos.prazos.push(limpa(l));
            continue;
          }
          if (secao === "r") {
            avisos.recs.push(limpa(l));
            continue;
          }
        }
        return { horas, avisos };
      }
      function dataDe(v, anoPadrao) {
        if (v == null || v === "") return "";
        if (v instanceof Date && !isNaN(v)) return iso(v.getFullYear(), v.getMonth() + 1, v.getDate());
        if (typeof v === "number" && v > 2e4 && v < 8e4) {
          const d = new Date(Math.round((v - 25569) * 864e5));
          return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
        }
        const s = String(v).trim();
        let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (m) return iso(+m[1], +m[2], +m[3]);
        m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?$/);
        if (m) {
          let y = m[3] ? +m[3] : anoPadrao || (/* @__PURE__ */ new Date()).getFullYear();
          if (y < 100) y += 2e3;
          return iso(y, +m[2], +m[1]);
        }
        m = s.match(/^(\d{1,2})[\s\-\/]*(?:de\s+)?([A-Za-zÀ-ÿ]+)\.?[\s\-\/]*(?:de\s+)?(\d{2,4})?$/);
        if (m && mesDe(m[2])) {
          let y = m[3] ? +m[3] : anoPadrao || (/* @__PURE__ */ new Date()).getFullYear();
          if (y < 100) y += 2e3;
          return iso(y, mesDe(m[2]), +m[1]);
        }
        return "";
      }
      function horaDe(v) {
        if (v == null || v === "") return "";
        if (v instanceof Date && !isNaN(v)) return pad(v.getHours()) + ":" + pad(v.getMinutes());
        if (typeof v === "number" && v >= 0 && v < 1) {
          const min = Math.round(v * 1440);
          return pad(Math.floor(min / 60)) + ":" + pad(min % 60);
        }
        const m = String(v).trim().match(/^(\d{1,2})\s*[:hH]\s*(\d{2})?/);
        return m ? pad(+m[1]) + ":" + pad(m[2] ? +m[2] : 0) : "";
      }
      function mapaCabecalho(cab, regras) {
        const idx = {};
        cab.map(norm2).forEach((h2, i) => {
          for (const [k, re] of regras) if (idx[k] === void 0 && re.test(h2)) {
            idx[k] = i;
            break;
          }
        });
        return idx;
      }
      const celula = (r, i) => i === void 0 ? "" : r[i] == null ? "" : r[i];
      const texto = (v) => String(v == null ? "" : v).trim();
      function lerEscalaPlanilha(linhas, opcoes) {
        opcoes = opcoes || {};
        const i0 = linhas.findIndex((r) => r.some((c) => /^data$/.test(norm2(c))));
        if (i0 < 0) return { cultos: [], ignoradas: ['N\xE3o encontrei a coluna "Data" no cabe\xE7alho.'] };
        const regras = [
          ["data", /^data$/],
          ["culto", /^(culto|tipo|evento)/],
          ["destaque", /destaque|observ|extra/],
          ["chegada", /chegada|passagem|sound/],
          ["hora", /^(hora|horario|inicio)/],
          ["lider", /^lider/],
          ...POS2.map((p) => [p, new RegExp("^" + norm2(p).replace(" ", "\\s*") + "$")])
        ];
        const idx = mapaCabecalho(linhas[i0], regras);
        const cultos = [], ignoradas = [];
        for (const r of linhas.slice(i0 + 1)) {
          if (!r.some((c) => texto(c))) continue;
          const data = dataDe(celula(r, idx.data), opcoes.ano);
          if (!data) {
            ignoradas.push(r.map(texto).filter(Boolean).join(" | "));
            continue;
          }
          const tit = texto(celula(r, idx.culto));
          let { tipo, extra } = tipoDe2(tit || "Especial");
          const destaque = capitalizarTitulo(texto(celula(r, idx.destaque)));
          if (tipo !== "Especial") extra = destaque;
          else if ((!tit || /^(especial|evento)$/.test(norm2(tit))) && destaque) extra = destaque;
          const escala = Object.fromEntries(POS2.map((p) => [p, nomeProprio(texto(celula(r, idx[p])))]));
          cultos.push({
            id: idCulto(data, tipo, extra),
            tipo,
            extra,
            data,
            hora: horaDe(celula(r, idx.hora)) || TIPO_PADRAO[tipo].hora,
            chegada: horaDe(celula(r, idx.chegada)) || TIPO_PADRAO[tipo].chegada,
            lider: nomeProprio(texto(celula(r, idx.lider))),
            escala
          });
        }
        return { cultos, ignoradas };
      }
      const ITEM = "(?:\\d+\\s*[.)\\-\u2013]\\s*|[\u2022\xB7\u25AA\u25BA]\\s*|[*\\-\u2013]\\s+)";
      const RE_MUSICA_TOM = new RegExp("^" + ITEM + "(.+?)\\s*[-\u2013\u2014:]\\s*([A-G][#b\u266F\u266D]?m?[^\\s]*)\\s*$");
      const RE_MUSICA_TOM_COLCH = new RegExp("^" + ITEM + "(.+?)\\s*[\\[(]\\s*([A-G][#b\u266F\u266D]?m?[^\\s\\])]*)\\s*[\\])]\\s*$");
      const RE_MUSICA = new RegExp("^" + ITEM + "(.+)$");
      const TOM = "[A-G](?:#|b|\u266F|\u266D)?(?:m|maj7|m7|7|9|sus\\d?|add9)?(?:\\/[A-G](?:#|b|\u266F|\u266D)?)?";
      const RE_MUSICA_TOM_EXTRA = new RegExp("^" + ITEM + "(.+?)\\s*[-\u2013\u2014:]\\s*(" + TOM + ")(?=\\s|$)\\s+(.+)$");
      const INVISIVEIS = /[\u200B-\u200F\u2060\uFEFF\u202A-\u202E\u2066-\u2069]/g;
      function lerMusicasDeLinha(l) {
        l = String(l || "").replace(INVISIVEIS, "").trim();
        if (/^[*_~]+[^*_~]+[*_~]+$/.test(l)) return null;
        l = l.replace(/[*_]([A-G][#b♯♭]?m?[^\s*_]*)[*_]/g, "$1");
        const x = l.match(RE_MUSICA_TOM_EXTRA);
        if (x && !l.match(RE_MUSICA_TOM)) return { nome: x[1].replace(/\*/g, "").trim(), tom: x[2].replace("\u266F", "#").replace("\u266D", "b"), link: "", obs: x[3].replace(/[*_]/g, "").trim() };
        let m = l.match(RE_MUSICA_TOM_COLCH) || l.match(RE_MUSICA_TOM);
        if (!m && !RE_MUSICA.test(l) && !/https?:|repert[oó]rio/i.test(l) && !/^(tom|tonalidade|culto|data|dia|hora|hor[áa]rio|l[íi]der|ministro|ministra|banda|vocal|teclado|guitarra|viol[ãa]o|baixo|bateria)\s*[-–—:]/i.test(l)) {
          const s1 = l.match(new RegExp("^([^\\[\\]:]{2,90}?)\\s*[-\u2013\u2014:]\\s*(" + TOM + ")\\s*$")) || l.match(new RegExp("^([^\\[\\]():]{2,60}?)\\s*[\\[(]\\s*(" + TOM + ")\\s*[\\])]\\s*$"));
          if (s1) return { nome: s1[1].replace(/\*/g, "").trim(), tom: s1[2].replace("\u266F", "#").replace("\u266D", "b"), link: "" };
          const s2 = l.match(new RegExp("^([^\\[\\]:]{2,90}?)\\s*[-\u2013\u2014:]\\s*(" + TOM + ")\\s+([^\\d]{1,12})$"));
          if (s2) return { nome: s2[1].replace(/\*/g, "").trim(), tom: s2[2].replace("\u266F", "#").replace("\u266D", "b"), link: "", obs: s2[3].replace(/[*_]/g, "").trim() };
          return null;
        }
        if (m) return { nome: m[1].replace(/\*/g, "").trim(), tom: m[2].replace("\u266F", "#").replace("\u266D", "b"), link: "" };
        m = l.match(RE_MUSICA);
        return m && m[1].replace(/[*_~\s]/g, "") ? { nome: m[1].replace(/\*/g, "").trim(), tom: "", link: "" } : null;
      }
      function lerWhatsApp(txt) {
        const RE_AND = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4}),?\s+(\d{1,2}:\d{2})\s*-\s*([^:]{1,60}):\s?(.*)$/;
        const RE_IOS = /^\[(\d{1,2})\/(\d{1,2})\/(\d{2,4}),?\s+(\d{1,2}:\d{2})(?::\d{2})?\]\s*([^:]{1,60}):\s?(.*)$/;
        const msgs = [];
        let cur = null;
        for (let raw of String(txt || "").replace(INVISIVEIS, "").split(/\r?\n/)) {
          const m = raw.match(RE_AND) || raw.match(RE_IOS);
          if (m) {
            let y = +m[3];
            if (y < 100) y += 2e3;
            cur = { data: iso(y, +m[2], +m[1]), remetente: m[5].trim(), linhas: [m[6]] };
            msgs.push(cur);
          } else {
            if (!cur) {
              cur = { data: "", remetente: "", linhas: [] };
              msgs.push(cur);
            }
            cur.linhas.push(raw);
          }
        }
        const reps = [];
        for (const msg of msgs) {
          let bloco = null, linkAntes = "";
          for (const raw of msg.linhas) {
            const l = raw.trim();
            if (!bloco) {
              const u = l.match(/https?:\/\/\S+/i);
              if (u && /youtu|spotify|deezer|playlist/i.test(u[0])) linkAntes = u[0];
            }
            if (/repert[oó]rio/i.test(l) && !RE_MUSICA.test(l) && (!bloco || !bloco.musicas.length || /^[^\p{L}]*repert[oó]rio/iu.test(l))) {
              bloco = { titulo: l.replace(/\*/g, "").replace(/^.*?repert[oó]rio\s*(d[eoa]s?\s+)?/i, "").replace(/[:\-–]+$/, "").trim(), data: "", musicas: [], playlist: "", obs: [], secao: "", remetente: msg.remetente, dataMensagem: msg.data };
              if (linkAntes) {
                bloco.playlist = linkAntes;
                linkAntes = "";
              }
              reps.push(bloco);
              continue;
            }
            if (!bloco || !l) continue;
            const url = l.match(/https?:\/\/\S+/i);
            if (url && !RE_MUSICA.test(l)) {
              if (!bloco.playlist) bloco.playlist = url[0];
              continue;
            }
            if (!bloco.data && !bloco.musicas.length) {
              const d = dataDe(l.replace(/\*/g, ""), msg.data ? +msg.data.slice(0, 4) : void 0);
              if (d) {
                bloco.data = d;
                continue;
              }
            }
            const mus = lerMusicasDeLinha(l);
            if (mus) {
              if (bloco.secao) {
                mus.obs = bloco.secao;
                bloco.obs.push(bloco.secao + ": " + mus.nome);
                bloco.secao = "";
              }
              bloco.musicas.push(mus);
              continue;
            }
            {
              const limpo = l.replace(/[*_~]/g, "").replace(/^[^\p{L}\d(]+/u, "").replace(/^\((.*)\)$/, "$1").replace(/\s+/g, " ").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").trim();
              if (!limpo || /^playlist:?$/i.test(limpo) || /^(at[ée] (l[áa]|mais|domingo|quarta)|abra[çc]os?|deus (te |vos )?aben[çc]oe|am[ée]m|bjs?|beijos?|obrigad[oa])[\s!.🙏]*$/iu.test(limpo)) continue;
              if (bloco.secao) {
                bloco.obs.push(bloco.secao);
                bloco.secao = "";
              }
              if (bloco.musicas.length && /^[*_~]/.test(l.replace(/^[^\p{L}\d*_~(]+/u, "")) && limpo.length <= 40) bloco.secao = limpo;
              else bloco.obs.push(limpo);
            }
          }
        }
        for (const b of reps) if (b.secao) {
          b.obs.push(b.secao);
          b.secao = "";
        }
        return reps.filter((r) => r.musicas.length).map((r) => {
          const RE_REL = /(^|[^\p{L}])(amanh[ãa]|hoje)(?![\p{L}])/iu;
          const mr = RE_REL.exec(r.titulo), rel = mr ? /^amanh/i.test(mr[2]) ? 1 : 0 : null;
          const t = tipoDe2(r.titulo.replace(new RegExp(RE_REL.source, "giu"), "$1").trim() || "Culto");
          if (rel !== null && !r.data && r.dataMensagem) {
            const d = /* @__PURE__ */ new Date(r.dataMensagem + "T12:00");
            d.setDate(d.getDate() + rel);
            r.data = iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
          }
          if (!r.data) {
            const dm = String(r.titulo || "").match(/(\d{1,2}[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?|\d{1,2}[\s\-\/]*(?:de\s+)?[A-Za-zÀ-ÿ]{3,}\.?(?:[\s\-\/]*(?:de\s+)?\d{2,4})?)/);
            const dd = dm && dataDe(dm[1].trim(), r.dataMensagem ? +r.dataMensagem.slice(0, 4) : void 0);
            if (dd) r.data = dd;
          }
          let data = r.data, dataExplicita = !!r.data;
          if (!data && r.dataMensagem) {
            const d = /* @__PURE__ */ new Date(r.dataMensagem + "T12:00"), alvo = t.tipo === "Quarta" ? 3 : t.tipo === "Dom Manh\xE3" || t.tipo === "Dom Noite" ? 0 : null;
            if (alvo !== null) while (d.getDay() !== alvo) d.setDate(d.getDate() + 1);
            data = iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
          }
          const { secao, ...resto } = r;
          return { ...resto, obs: r.obs.join("\n"), relativo: rel, tipo: t.tipo, extra: t.extra, data: data || r.data, dataExplicita: dataExplicita || !!r.data };
        });
      }
      function lerRepertoriosPlanilha(linhas, opcoes) {
        opcoes = opcoes || {};
        const i0 = linhas.findIndex((r) => r.some((c) => /^data$/.test(norm2(c))));
        if (i0 < 0) return { repertorios: [], ignoradas: ['N\xE3o encontrei a coluna "Data" no cabe\xE7alho.'] };
        const idx = mapaCabecalho(linhas[i0], [["data", /^data$/], ["culto", /^(culto|tipo|evento)/], ["lider", /^lider/], ["ordem", /^(ordem|n|no|numero|#)$/], ["musica", /^(musica|nome|titulo|cancao)/], ["tom", /^tom/], ["link", /^(link|video|referencia)/], ["playlist", /playlist/]]);
        const grupos = /* @__PURE__ */ new Map(), ignoradas = [];
        for (const r of linhas.slice(i0 + 1)) {
          if (!r.some((c) => texto(c))) continue;
          const data = dataDe(celula(r, idx.data), opcoes.ano), nome = texto(celula(r, idx.musica));
          if (!data || !nome) {
            ignoradas.push(r.map(texto).filter(Boolean).join(" | "));
            continue;
          }
          const t = tipoDe2(texto(celula(r, idx.culto)) || "Especial");
          const k = data + "|" + t.tipo + "|" + t.extra;
          const g = grupos.get(k) || { data, tipo: t.tipo, extra: t.extra, titulo: texto(celula(r, idx.culto)), lider: "", musicas: [], playlist: "" };
          if (!g.lider) g.lider = nomeProprio(texto(celula(r, idx.lider)));
          if (!g.playlist) g.playlist = texto(celula(r, idx.playlist));
          g.musicas.push({ nome, tom: texto(celula(r, idx.tom)).replace(/\s+/g, ""), link: texto(celula(r, idx.link)), ordem: +texto(celula(r, idx.ordem)) || g.musicas.length + 1 });
          grupos.set(k, g);
        }
        const repertorios = [...grupos.values()].map((g) => ({ ...g, musicas: g.musicas.sort((a, b) => a.ordem - b.ordem).map(({ ordem, ...m }) => m) }));
        return { repertorios, ignoradas };
      }
      function textoParaLinhas(txt) {
        const ls = String(txt || "").split(/\r?\n/).filter((l) => l.trim());
        if (!ls.length) return [];
        const f = ls[0], sep = f.includes("	") ? "	" : f.split(";").length > f.split(",").length ? ";" : ",";
        return ls.map((l) => l.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, "$1").trim()));
      }
      function lerAcervo(linhas) {
        if (!linhas.length) return { musicas: [], colunas: [] };
        const REGRAS = [["cifra", /cifra/], ["artista", /artista|cantor|banda|interprete|versao/], ["nome", /musica|nome|titulo|cancao/], ["tom", /^tom|tonalidade|^key/], ["link", /link|youtube|video|refer|url/], ["andamento", /andamento|ritmo|velocidade/], ["idade", /idade|epoca/], ["tema", /^tema/], ["categoria", /categ|classe|tipo|estilo|momento|genero/], ["obs", /^obs/], ["num", /^(n|no|nº|n°|num|numero|#)$/]];
        let i0 = linhas.findIndex((r) => r.some((c) => /^(titulo|musica|nome|nome da musica)$/.test(norm2(c))));
        let idx = {}, cab = null;
        if (i0 >= 0) {
          cab = linhas[i0];
          idx = mapaCabecalho(cab, REGRAS);
        } else {
          i0 = -1;
          idx = { nome: 0, artista: 1, tom: 2 };
        }
        const dados = linhas.slice(i0 + 1);
        const usadas = Object.values(idx), colLider = [];
        if (cab) cab.forEach((h2, i) => {
          if (usadas.includes(i) || !texto(h2)) return;
          const v = dados.map((r) => texto(r[i])).filter(Boolean);
          if (v.length && v.every((x) => /^(x|sim|s|✓|ok)$/i.test(x))) colLider.push(i);
        });
        const musicas = dados.map((r) => {
          const o = {};
          for (const k in idx) o[k] = texto(r[idx[k]]);
          if (colLider.length) o.lideres = colLider.filter((i) => texto(r[i])).map((i) => texto(cab[i]));
          o.tom = /^[A-G][#b]?m?\.?$/.test(o.tom || "") ? o.tom.replace(".", "") : "";
          o.idade = (o.idade || "").replace(/mais ou menos/i, "Mais ou menos");
          if (o.num) o.num = +o.num || 0;
          return o;
        }).filter((o) => o.nome && o.nome !== "-");
        return { musicas, colunas: Object.keys(idx).concat(colLider.length ? ["lideres"] : []) };
      }
      const API = {
        POS: POS2,
        BANDA,
        VOCAL,
        TIPO_PADRAO,
        norm: norm2,
        slug,
        nomeProprio,
        tipoDe: tipoDe2,
        idCulto,
        dataDe,
        horaDe,
        pdfParaLinhas,
        lerEscalaLinhas,
        lerEscalaPlanilha,
        lerWhatsApp,
        lerMusicasDeLinha,
        lerRepertoriosPlanilha,
        textoParaLinhas,
        lerAcervo
      };
      if (typeof module !== "undefined" && module.exports) module.exports = API;
      else root.Importadores = API;
    })(typeof window !== "undefined" ? window : globalThis);
  }
});

// robo/firestore.mjs
var ESCOPO = "https://www.googleapis.com/auth/datastore";
var cacheToken = null;
var b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var b64urlTexto = (s) => b64url(new TextEncoder().encode(s));
async function chavePrivada(pem) {
  const corpo = pem.replace(/-----[^-]+-----/g, "").replace(/\\n/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(corpo), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
}
async function assinarJWT(conta, agoraSeg) {
  const cab = b64urlTexto(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const corpo = b64urlTexto(JSON.stringify({ iss: conta.client_email, scope: ESCOPO, aud: conta.token_uri || "https://oauth2.googleapis.com/token", iat: agoraSeg, exp: agoraSeg + 3600 }));
  const chave = await chavePrivada(conta.private_key);
  const ass = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", chave, new TextEncoder().encode(cab + "." + corpo));
  return cab + "." + corpo + "." + b64url(ass);
}
async function token(conta, http) {
  const agora = Math.floor(Date.now() / 1e3);
  if (cacheToken && cacheToken.email === conta.client_email && cacheToken.exp > agora + 120) return cacheToken.valor;
  const jwt = await assinarJWT(conta, agora);
  const r = await http(conta.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + jwt
  });
  const j = await r.json();
  if (!j.access_token) throw new Error("Google recusou a chave do Firebase: " + JSON.stringify(j));
  cacheToken = { email: conta.client_email, valor: j.access_token, exp: agora + (j.expires_in || 3600) };
  return j.access_token;
}
function paraValor(v) {
  if (v === null || v === void 0) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "string") return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: v.length ? { values: v.map(paraValor) } : {} };
  if (typeof v === "object") return { mapValue: { fields: paraCampos(v) } };
  return { stringValue: String(v) };
}
function paraCampos(o) {
  const f = {};
  for (const [k, v] of Object.entries(o || {})) if (v !== void 0) f[k] = paraValor(v);
  return f;
}
function deValor(v) {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return Date.parse(v.timestampValue);
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(deValor);
  if ("mapValue" in v) return deCampos(v.mapValue.fields);
  if ("referenceValue" in v) return v.referenceValue;
  if ("geoPointValue" in v) return v.geoPointValue;
  return null;
}
function deCampos(f) {
  const o = {};
  for (const [k, v] of Object.entries(f || {})) o[k] = deValor(v);
  return o;
}
var deDoc = (d) => ({ id: d.name.split("/").pop(), ...deCampos(d.fields) });
function criarFirestore(conta, http = fetch) {
  const base = "https://firestore.googleapis.com/v1/projects/" + conta.project_id + "/databases/(default)/documents";
  const chamar = async (url, opcoes = {}) => {
    const t = await token(conta, http);
    const r = await http(url, { ...opcoes, headers: { authorization: "Bearer " + t, "content-type": "application/json", ...opcoes.headers || {} } });
    if (r.status === 404) return null;
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error("Firestore " + r.status + ": " + JSON.stringify(j).slice(0, 300));
    return j;
  };
  const caminho = (p) => p.split("/").map(encodeURIComponent).join("/");
  return {
    async get(p) {
      const j = await chamar(base + "/" + caminho(p));
      return j && j.name ? deDoc(j) : null;
    },
    async set(p, dados) {
      await chamar(base + "/" + caminho(p), { method: "PATCH", body: JSON.stringify({ fields: paraCampos(dados) }) });
    },
    async del(p) {
      await chamar(base + "/" + caminho(p), { method: "DELETE" });
    },
    /** Grava só um campo dentro de um mapa (ex.: escala.c2026-12-06-noite), sem tocar no resto do documento. */
    async setCampo(p, mapa, chave, valor) {
      const fp = mapa + ".`" + String(chave).replace(/[`\\]/g, "") + "`";
      await chamar(
        base + "/" + caminho(p) + "?updateMask.fieldPaths=" + encodeURIComponent(fp) + "&currentDocument.exists=true",
        { method: "PATCH", body: JSON.stringify({ fields: { [mapa]: { mapValue: { fields: { [chave]: paraValor(valor) } } } } }) }
      );
    },
    async list(colecao) {
      const out = [];
      let pagina2 = "";
      do {
        const j = await chamar(base + "/" + caminho(colecao) + "?pageSize=300" + (pagina2 ? "&pageToken=" + encodeURIComponent(pagina2) : ""));
        for (const d of j && j.documents || []) out.push(deDoc(d));
        pagina2 = j && j.nextPageToken;
      } while (pagina2);
      return out;
    },
    async query(colecao, campo, op, valor) {
      const j = await chamar(base + ":runQuery", { method: "POST", body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: colecao }],
        where: { fieldFilter: { field: { fieldPath: campo }, op, value: paraValor(valor) } }
      } }) });
      return (j || []).filter((x) => x.document).map((x) => deDoc(x.document));
    },
    async cultosDesde(dataIso) {
      const j = await chamar(base + ":runQuery", { method: "POST", body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: "cultos" }],
        where: { fieldFilter: { field: { fieldPath: "data" }, op: "GREATER_THAN_OR_EQUAL", value: { stringValue: dataIso } } }
      } }) });
      return (j || []).filter((x) => x.document).map((x) => deDoc(x.document));
    },
    async getMany(paths) {
      if (!paths.length) return {};
      const nome = (p) => "projects/" + conta.project_id + "/databases/(default)/documents/" + p;
      const j = await chamar(base + ":batchGet", { method: "POST", body: JSON.stringify({ documents: paths.map(nome) }) });
      const out = {};
      for (const x of j || []) if (x.found) {
        const d = deDoc(x.found);
        out[d.id] = d;
      }
      return out;
    }
  };
}

// notificador/nucleo.mjs
var FUSO = "America/Sao_Paulo";
var POS = ["Teclado", "Guitarra", "Viol\xE3o", "Baixo", "Bateria", "Vocal 1", "Vocal 2", "Vocal 3"];
var TIPOS = { "Dom Manh\xE3": 1, "Dom Noite": 1, "Quarta": 1, "Especial": 1 };
var ESPERA_MS = 5 * 60 * 1e3;
var HORA_VESPERA = 18;
var norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
var h = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
var vago = (v) => !v || !String(v).trim() || String(v).trim() === "-";
function local(agora) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(agora)).map((x) => [x.type, x.value]));
  return { data: p.year + "-" + p.month + "-" + p.day, hora: Number(p.hour) };
}
function somaDias(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}
var DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "s\xE1b"];
function dataCurta(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] + " " + String(d).padStart(2, "0") + "/" + String(m).padStart(2, "0");
}
var tipoDe = (c) => TIPOS[c.tipo] ? c.tipo : "Especial";
function tituloDe(c) {
  const t = tipoDe(c);
  return t === "Especial" ? c.extra || "Evento especial" : t.replace("Dom ", "Domingo ") + (c.extra ? " \xB7 " + c.extra : "");
}
function cabecalho(c) {
  return "<b>" + h(tituloDe(c)) + "</b> \xB7 " + h(dataCurta(c.data));
}
function horario(c) {
  const p = [];
  if (c.hora) p.push("Culto " + c.hora);
  if (c.chegada) p.push("chegada " + c.chegada);
  return p.length ? h(p.join(" \xB7 ")) : "";
}
var nomesDe = (d) => [d && d.nome, ...d && d.apelidos || []].filter(Boolean);
var temPerm = (d, x) => !!d && (d.papel === "escalador" || d.papel === "integrante" && (d.permissoes || []).includes(x));
var ehMeuNome = (d, n) => !!n && nomesDe(d).some((x) => norm(x) === norm(n));
function chaveNoCulto(c, nomes) {
  const pc = pessoasCulto(c);
  for (const n of nomes || []) {
    const k = norm(n);
    if (k && pc.has(k)) return k;
  }
  return "";
}
var slugNome = (n) => norm(n).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
function snapCulto(c) {
  const snap = { d: c.data, t: tituloDe(c), p: {} };
  for (const [k, v] of pessoasCulto(c)) snap.p[k] = { n: v.nome, f: v.funcoes.join(", ") };
  return snap;
}
function pessoasCulto(c) {
  const m = /* @__PURE__ */ new Map();
  const add = (nome, f) => {
    for (const parte of String(nome).split("/")) {
      if (vago(parte)) continue;
      const k = norm(parte);
      if (!m.has(k)) m.set(k, { nome: parte.trim(), funcoes: [] });
      if (!m.get(k).funcoes.includes(f)) m.get(k).funcoes.push(f);
    }
  };
  if (!vago(c.lider)) add(c.lider, "L\xEDder de adora\xE7\xE3o");
  for (const p of POS) {
    const v = (c.escala || {})[p];
    if (!vago(v)) add(v, p);
  }
  return m;
}
function hashRep(r) {
  if (!r || !(r.musicas || []).length) return "";
  return JSON.stringify([(r.musicas || []).map((s) => [s.nome, s.tom || ""]), r.playlist || "", r.obs || ""]);
}
function detectar({ agora, cultos, reps, pedidos, estado, espera = ESPERA_MS }) {
  const { data: hoje, hora } = local(agora);
  const amanha = somaDias(hoje, 1);
  const ant = estado || {};
  const primeira = !ant.iniciado;
  const novo = { iniciado: true, offset: ant.offset || 0, escala: {}, rep: {}, vespera: {}, pedidos: [] };
  const futuros = (cultos || []).filter((c) => c.data && c.data >= hoje).sort((a, b) => (a.data + (a.hora || "")).localeCompare(b.data + (b.hora || "")));
  const porId = new Map(futuros.map((c) => [c.id, c]));
  const escala = /* @__PURE__ */ new Map();
  const pessoa = (k, nome) => {
    if (!escala.has(k)) escala.set(k, { nome, itens: [], saiu: [] });
    return escala.get(k);
  };
  for (const c of futuros) {
    const atual = pessoasCulto(c);
    const snap = { d: c.data, t: tituloDe(c), p: {} };
    for (const [k, v] of atual) snap.p[k] = { n: v.nome, f: v.funcoes.join(", ") };
    const velho = ant.escala && ant.escala[c.id];
    if (!primeira && velho && agora - (c.atualizado || 0) < espera) {
      novo.escala[c.id] = velho;
      continue;
    }
    novo.escala[c.id] = snap;
    if (primeira) continue;
    for (const [k, v] of Object.entries(snap.p)) {
      const antes2 = velho && velho.p[k];
      if (!antes2) pessoa(k, v.n).itens.push({ culto: c, funcoes: v.f, mudou: false });
      else if (antes2.f !== v.f) pessoa(k, v.n).itens.push({ culto: c, funcoes: v.f, mudou: true });
    }
    if (velho) {
      for (const [k, v] of Object.entries(velho.p)) if (!snap.p[k]) pessoa(k, v.n).saiu.push({ titulo: velho.t, data: velho.d });
    }
  }
  for (const [id, velho] of Object.entries(ant.escala || {})) {
    if (porId.has(id) || !velho || velho.d < hoje) continue;
    if (!primeira) for (const [k, v] of Object.entries(velho.p || {})) pessoa(k, v.n).saiu.push({ titulo: velho.t, data: velho.d });
  }
  const repertorios = [];
  for (const c of futuros) {
    const r = (reps || {})[c.id];
    const hs = hashRep(r);
    const velho = (ant.rep || {})[c.id] || "";
    if (!primeira && hs && hs !== velho && agora - (r.atualizado || 0) < espera) {
      if (velho) novo.rep[c.id] = velho;
      continue;
    }
    if (hs) novo.rep[c.id] = hs;
    if (!primeira && hs && hs !== velho) repertorios.push({ culto: c, rep: r, novo: !velho });
  }
  const vespera = [];
  for (const c of futuros) {
    if ((ant.vespera || {})[c.id]) {
      novo.vespera[c.id] = 1;
      continue;
    }
    if (c.data === amanha && hora >= HORA_VESPERA) {
      novo.vespera[c.id] = 1;
      if (!primeira) vespera.push({ culto: c, rep: (reps || {})[c.id] });
    }
  }
  const antes = new Set(ant.pedidos || []);
  const pedidosNovos = [];
  for (const p of pedidos || []) {
    novo.pedidos.push(p.id);
    if (!primeira && !antes.has(p.id)) pedidosNovos.push(p);
  }
  for (const [k, v] of escala) if (!v.itens.length && !v.saiu.length) escala.delete(k);
  return { escala, repertorios, vespera, pedidosNovos, estado: novo, futuros };
}
var temAlgo = (d) => d.escala.size || d.repertorios.length || d.vespera.length || d.pedidosNovos.length;
function destinatarios(membros, telegram) {
  const porEmail = new Map((membros || []).map((m) => [m.id, m]));
  const lista2 = [];
  for (const t of telegram || []) {
    if (!t.chatId) continue;
    const m = porEmail.get(t.id) || {};
    lista2.push({ email: t.id, chatId: t.chatId, nome: m.nome || "", apelidos: m.apelidos || [], papel: m.papel || "consulta", permissoes: m.permissoes || [] });
  }
  const porNome = /* @__PURE__ */ new Map();
  for (const d of lista2) for (const n of nomesDe(d)) {
    const k = norm(n);
    if (!porNome.has(k)) porNome.set(k, []);
    if (!porNome.get(k).includes(d)) porNome.get(k).push(d);
  }
  return { lista: lista2, porNome };
}
function listaMusicas(r) {
  return (r.musicas || []).map((s, i) => i + 1 + ". " + h(s.nome) + (s.tom ? " \u2014 <b>" + h(s.tom) + "</b>" : "")).join("\n");
}
function blocoRep(r) {
  let t = listaMusicas(r);
  if (r.playlist) t += '\n\n\u25B6\uFE0F <a href="' + h(r.playlist) + '">Playlist</a>';
  if (r.obs && String(r.obs).trim()) t += "\n\n\u{1F4DD} " + h(String(r.obs).trim());
  return t;
}
var link = (app, rota, txt) => '<a href="' + h(app + "/#" + rota) + '">' + h(txt) + "</a>";
var corta = (t) => t.length > 4e3 ? t.slice(0, 3990) + "\u2026" : t;
function textoEscala(p, app) {
  const partes = [];
  const novos = p.itens.filter((i) => !i.mudou), mud = p.itens.filter((i) => i.mudou);
  const bloco = (i) => cabecalho(i.culto) + "\n" + (horario(i.culto) ? horario(i.culto) + "\n" : "") + "Sua fun\xE7\xE3o: <b>" + h(i.funcoes) + "</b>";
  if (novos.length) partes.push("\u{1F5D3}\uFE0F <b>Voc\xEA est\xE1 na escala</b>\n\n" + novos.map(bloco).join("\n\n"));
  if (mud.length) partes.push("\u{1F501} <b>Sua escala mudou</b>\n\n" + mud.map(bloco).join("\n\n"));
  if (p.saiu.length) partes.push("\u2796 <b>Voc\xEA n\xE3o est\xE1 mais na escala de:</b>\n" + p.saiu.map((s) => "\u2022 " + h(s.titulo) + " \xB7 " + h(dataCurta(s.data))).join("\n"));
  if (p.itens.some((i) => /Líder/.test(i.funcoes))) partes.push("\u{1F3A4} Como l\xEDder de adora\xE7\xE3o, publique o repert\xF3rio no app.");
  partes.push(link(app, "agenda", "Abrir o app"));
  return corta(partes.join("\n\n"));
}
function textoRepertorio(x, app) {
  const c = x.culto;
  return corta("\u{1F3B5} <b>Repert\xF3rio " + (x.novo ? "publicado" : "atualizado") + "</b>\n" + cabecalho(c) + (c.lider ? "\nL\xEDder de adora\xE7\xE3o: " + h(c.lider) : "") + "\n\n" + blocoRep(x.rep) + "\n\n" + link(app, "ver-" + c.id, "Ver no app"));
}
function textoVespera(x, funcoes, app) {
  const c = x.culto;
  return corta("\u23F0 <b>Amanh\xE3 voc\xEA est\xE1 na escala</b>\n" + cabecalho(c) + (horario(c) ? "\n" + horario(c) : "") + "\nSua fun\xE7\xE3o: <b>" + h(funcoes) + "</b>\n\n" + (x.rep && (x.rep.musicas || []).length ? "<b>Repert\xF3rio</b>\n" + blocoRep(x.rep) : "O repert\xF3rio ainda n\xE3o foi publicado.") + "\n\n" + link(app, "ver-" + c.id, "Ver no app"));
}
function textoPedido(p, app) {
  return "\u{1F514} <b>Novo pedido de acesso</b>\n" + h(p.nome || "(sem nome)") + "\n" + h(p.id) + "\n\nLibere em Minha conta \u2192 Membros e acessos.\n" + link(app, "membros", "Abrir Membros e acessos");
}
function textoProximos(d, futuros, reps, app) {
  const nomes = nomesDe(d), k = nomes.length;
  const meus = futuros.filter((c) => chaveNoCulto(c, nomes));
  if (meus.length) {
    return "<b>Seus pr\xF3ximos cultos</b>\n\n" + meus.slice(0, 8).map((c) => cabecalho(c) + "\n" + h(pessoasCulto(c).get(chaveNoCulto(c, nomes)).funcoes.join(", ")) + ((reps || {})[c.id] && (reps[c.id].musicas || []).length ? " \xB7 repert\xF3rio \u2713" : "")).join("\n\n") + "\n\n" + link(app, "agenda", "Abrir o app");
  }
  if (!futuros.length) return "Ainda n\xE3o h\xE1 cultos na escala. " + link(app, "agenda", "Abrir o app");
  return (k ? "Voc\xEA n\xE3o est\xE1 em nenhum culto marcado. " : "") + "<b>Pr\xF3ximos cultos</b>\n\n" + futuros.slice(0, 5).map((c) => cabecalho(c) + (c.lider ? "\nL\xEDder de adora\xE7\xE3o: " + h(c.lider) : "") + ((reps || {})[c.id] && (reps[c.id].musicas || []).length ? " \xB7 repert\xF3rio \u2713" : "")).join("\n\n") + "\n\n" + link(app, "agenda", "Abrir o app");
}
function textoBoasVindas(d, futuros, reps, app) {
  const oque = d.papel === "consulta" ? "\u2022 os repert\xF3rios de cada culto, assim que forem publicados" : "\u2022 quando voc\xEA entrar ou sair da escala\n\u2022 o repert\xF3rio dos cultos em que voc\xEA est\xE1\n\u2022 um lembrete na v\xE9spera, \xE0s 18h" + (temPerm(d, "acessos") ? "\n\u2022 pedidos de acesso ao app" : "");
  return corta("\u2705 <b>Pronto" + (d.nome ? ", " + h(d.nome.split(" ")[0]) : "") + "!</b> Este Telegram est\xE1 ligado ao app NV Music.\n\nVoc\xEA vai receber aqui:\n" + oque + "\n\nToque em /ajuda para ver tudo o que d\xE1 para fazer por aqui.\n\n" + textoProximos(d, futuros, reps, app));
}
var TEXTO_AJUDA = "Para receber os avisos, abra o app NV Music, v\xE1 em <b>Minha conta</b> e toque em <b>Conectar Telegram</b>.";
var TEXTO_CODIGO_RUIM = "Este link de conex\xE3o n\xE3o vale mais. Abra o app, v\xE1 em <b>Minha conta</b> e toque em <b>Conectar Telegram</b> de novo.";
var TEXTO_PAROU = "Pronto, voc\xEA n\xE3o vai mais receber avisos aqui. Para voltar, use <b>Conectar Telegram</b> no app.";
function acompanhamRepertorios(dest, futuros) {
  const lideres = new Set((futuros || []).map((c) => norm(c.lider)).filter(Boolean));
  return dest.lista.filter((d) => d.papel === "consulta" || d.papel === "escalador" || nomesDe(d).some((n) => lideres.has(norm(n))));
}
function montarEnvios(det, dest, app) {
  const envios = [];
  const manda = (lista2, texto, tipo, teclado) => {
    const vistos = /* @__PURE__ */ new Set();
    for (const d of lista2) {
      if (vistos.has(d.chatId)) continue;
      vistos.add(d.chatId);
      envios.push({ chatId: d.chatId, email: d.email, texto, tipo, ...teclado ? { teclado } : {} });
    }
  };
  for (const [k, p] of det.escala) manda(dest.porNome.get(k) || [], textoEscala(p, app), "escala", tecladoConfirmar(p.itens.map((i) => i.culto)));
  const extras = acompanhamRepertorios(dest, det.futuros);
  for (const x of det.repertorios) {
    const nomes = [...pessoasCulto(x.culto).keys()];
    const lista2 = [...nomes.flatMap((k) => dest.porNome.get(k) || []), ...extras].filter((d) => !x.rep.por || d.email !== x.rep.por);
    manda(lista2, textoRepertorio(x, app), "repertorio");
  }
  for (const x of det.vespera) {
    for (const [k, v] of pessoasCulto(x.culto)) manda(dest.porNome.get(k) || [], textoVespera(x, v.funcoes.join(", "), app), "vespera", tecladoConfirmar([x.culto]));
  }
  for (const p of det.pedidosNovos) manda(dest.lista.filter((d) => temPerm(d, "acessos")), textoPedido(p, app), "pedido", tecladoPedido(p.id));
  return envios;
}
var cabe = (s) => new TextEncoder().encode(s).length <= 64;
function tecladoConfirmar(cultos) {
  const lista2 = (cultos || []).filter((c) => c && cabe("c1|" + c.id)).slice(0, 8);
  if (!lista2.length) return null;
  if (lista2.length === 1) return { inline_keyboard: [[{ text: "\u2705 Confirmo", callback_data: "c1|" + lista2[0].id }, { text: "\u274C N\xE3o posso", callback_data: "c0|" + lista2[0].id }]] };
  return { inline_keyboard: lista2.map((c) => [{ text: "\u2705 " + dataCurta(c.data), callback_data: "c1|" + c.id }, { text: "\u274C " + dataCurta(c.data), callback_data: "c0|" + c.id }]) };
}
function tecladoPedido(email) {
  if (!cabe("pi|" + email)) return null;
  return { inline_keyboard: [[{ text: "\u{1F3B8} Integrante", callback_data: "pi|" + email }, { text: "\u{1F440} Consulta", callback_data: "pc|" + email }], [{ text: "\u{1F6AB} Recusar", callback_data: "pr|" + email }]] };
}
function textoAjuda(papel) {
  let t = "<b>Comandos</b>\n/proximos \u2014 seus pr\xF3ximos cultos\n/escala \u2014 pr\xF3ximos cultos com a banda\n/repertorio \u2014 repert\xF3rio do pr\xF3ximo culto\n/confirmar \u2014 confirmar presen\xE7a\n/musica nome \u2014 procurar no acervo (tom)\n/avisos \u2014 hor\xE1rios e prazos\n/parar \u2014 deixar de receber";
  if (papel === "escalador" || papel === "integrante") t += "\n\n<b>Gestor do App e l\xEDder de adora\xE7\xE3o do culto</b>\n/aviso 06/12 noite texto \u2014 mensagem para a banda\n/lembrar 06/12 noite \u2014 lembrete com hor\xE1rio e repert\xF3rio\n/pendentes 06/12 noite \u2014 quem n\xE3o confirmou (bot\xE3o Cobrar)";
  if (papel === "escalador") t += "\n\n<b>S\xF3 gestor do app</b>\n/aviso texto \u2014 mensagem para todos\n/trocar 06/12 noite Teclado Nome \u2014 muda a escala e avisa\n/rodar \u2014 verifica os avisos agora\n/backup \u2014 recebe o backup do app\n/conectados \u2014 quem j\xE1 conectou o Telegram";
  if (papel === "escalador" || papel === "integrante") t += "\n\n<b>L\xEDder de adora\xE7\xE3o:</b> para publicar o repert\xF3rio, mande <b>/soberep</b> e cole a mensagem do WhatsApp (pode ser como voc\xEA j\xE1 manda para a banda):\n<code>/soberep\nSegue o repert\xF3rio de amanh\xE3:\n* M\xFAsica [ E ]\n* Outra m\xFAsica [ D ]\nhttps://link-da-playlist</code>\nO rob\xF4 mostra a data e o culto para voc\xEA conferir (ou escolher) antes de publicar.";
  return t;
}
function textoCultoCompleto(c, rep) {
  const linhas = [cabecalho(c)];
  if (horario(c)) linhas.push(horario(c));
  linhas.push("L\xEDder de adora\xE7\xE3o: <b>" + h(vago(c.lider) ? "a definir" : c.lider) + "</b>");
  for (const p of POS) {
    const v = (c.escala || {})[p];
    if (v && String(v).trim()) linhas.push(h(p) + ": " + (String(v).trim() === "-" ? "\u2014" : h(v)));
  }
  linhas.push(rep && (rep.musicas || []).length ? "\u{1F3B5} Repert\xF3rio publicado (" + rep.musicas.length + " m\xFAsicas)" : "\u{1F3B5} Repert\xF3rio ainda n\xE3o publicado");
  return linhas.join("\n");
}
function textoEscalaProximos(futuros, reps, app, n = 3) {
  if (!futuros.length) return "Ainda n\xE3o h\xE1 cultos na escala.";
  return futuros.slice(0, n).map((c) => textoCultoCompleto(c, (reps || {})[c.id])).join("\n\n") + "\n\n" + link(app, "agenda", "Ver todos no app");
}
function textoRepertorioDe(c, rep, app) {
  if (!c) return "N\xE3o h\xE1 cultos futuros na escala.";
  if (!rep || !(rep.musicas || []).length) return cabecalho(c) + (c.lider ? "\nL\xEDder de adora\xE7\xE3o: " + h(c.lider) : "") + "\n\nO repert\xF3rio ainda n\xE3o foi publicado.";
  return corta("\u{1F3B5} " + cabecalho(c) + (c.lider ? "\nL\xEDder de adora\xE7\xE3o: " + h(c.lider) : "") + "\n\n" + blocoRep(rep) + "\n\n" + link(app, "ver-" + c.id, "Ver no app"));
}
function textoAvisos(cfg) {
  const sec = (t2, a) => a && a.length ? "<b>" + t2 + "</b>\n" + a.map((x) => "\u2022 " + h(x)).join("\n") : "";
  const t = cfg ? [sec("Hor\xE1rios", cfg.horarios), sec("Prazos", cfg.prazos), sec("Equipe de apoio", cfg.apoio), sec("Recomenda\xE7\xF5es", cfg.recs)].filter(Boolean).join("\n\n") : "";
  return corta(t || "Ainda n\xE3o h\xE1 avisos cadastrados.");
}
function buscarMusicas(acervo, termo) {
  const t = norm(termo);
  if (!t) return [];
  const palavras = t.split(" ");
  return (acervo || []).filter((m) => {
    const n = norm(m.nome);
    return palavras.every((p) => n.includes(p));
  }).sort((a, b) => (norm(a.nome).startsWith(t) ? 0 : 1) - (norm(b.nome).startsWith(t) ? 0 : 1) || String(a.nome).localeCompare(String(b.nome))).slice(0, 10);
}
function textoMusicas(lista2, termo) {
  if (!termo) return "Escreva o nome depois do comando. Ex.: <code>/musica bondade</code>";
  if (!lista2.length) return 'N\xE3o achei "' + h(termo) + '" no acervo.';
  return '<b>Acervo: "' + h(termo) + '"</b>\n\n' + lista2.map((m) => "\u2022 " + h(m.nome) + (m.tom ? " \u2014 <b>" + h(m.tom) + "</b>" : "") + ([m.categoria, m.andamento].filter(Boolean).length ? " \xB7 " + h([m.categoria, m.andamento].filter(Boolean).join(", ")) : "") + ((m.lideres || []).length ? "\n   L\xEDderes: " + h(m.lideres.join(", ")) : "")).join("\n");
}
function textosTeste(d, futuros, reps, app) {
  const nomes = nomesDe(d);
  const c = futuros.find((x) => chaveNoCulto(x, nomes)) || futuros[0];
  if (!c) return ["\u{1F9EA} <b>TESTE</b>\n\nN\xE3o h\xE1 cultos futuros na escala para montar os exemplos."];
  const f = (pessoasCulto(c).get(chaveNoCulto(c, nomes)) || { funcoes: ["Teclado"] }).funcoes.join(", ");
  const out = [textoEscala({ nome: d.nome, itens: [{ culto: c, funcoes: f, mudou: false }], saiu: [] }, app)];
  const cr = futuros.find((x) => reps[x.id] && (reps[x.id].musicas || []).length);
  out.push(cr ? textoRepertorio({ culto: cr, rep: reps[cr.id], novo: true }, app) : "Exemplo de repert\xF3rio: nenhum culto futuro tem repert\xF3rio publicado ainda.");
  out.push(textoVespera({ culto: c, rep: reps[c.id] }, f, app));
  if (d.papel === "escalador") out.push(textoPedido({ id: "exemplo@gmail.com", nome: "Pessoa de Exemplo" }, app));
  return out.map((t, i) => "\u{1F9EA} <b>TESTE " + (i + 1) + "/" + out.length + "</b>\n\n" + t);
}
function comando(texto) {
  const m = /^\/(\w+)(?:@\w+)?(?:\s+(\S+))?/.exec(String(texto || "").trim());
  if (!m) return { cmd: "" };
  return { cmd: m[1].toLowerCase(), arg: m[2] || "" };
}
var codigoValido = (s) => /^[A-Za-z0-9]{8,40}$/.test(String(s || ""));

// robo/robo.mjs
var import_importadores = __toESM(require_importadores(), 1);

// robo/acoes.mjs
var POSICOES = ["L\xEDder de adora\xE7\xE3o", ...POS];
var enviar = (ctx, chatId, texto, teclado) => ctx.tg("sendMessage", { chat_id: chatId, text: texto, parse_mode: "HTML", disable_web_page_preview: true, ...teclado ? { reply_markup: teclado } : {} });
var podeNoCulto = (pessoa, c) => !!pessoa && (temPerm(pessoa, "escala") || pessoa.papel === "integrante" && !!c && !vago(c.lider) && ehMeuNome(pessoa, c.lider));
function acharCultoRef(texto, cultos, { padrao = true } = {}) {
  let t = String(texto || "").trim();
  const TIPO = /^(manh[aã]|noite|quarta|especial|dom(?:ingo)?(?:\s+(?:manh[aã]|noite))?)\b\s*/i;
  let tipo = "", data = "";
  const pegaTipo = () => {
    const m = TIPO.exec(t);
    if (m) {
      tipo = norm(m[1]);
      t = t.slice(m[0].length);
    }
  };
  pegaTipo();
  const md = /^(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b\s*/.exec(t);
  if (md) {
    data = String(md[2]).padStart(2, "0") + "-" + String(md[1]).padStart(2, "0");
    t = t.slice(md[0].length);
    pegaTipo();
  } else if (/^pr[oó]ximo\b\s*/i.test(t)) t = t.replace(/^pr[oó]ximo\b\s*/i, "");
  const casaTipo = (c) => !tipo || (/manh/.test(tipo) ? tipoDe(c) === "Dom Manh\xE3" : /noite/.test(tipo) ? tipoDe(c) === "Dom Noite" : /quarta/.test(tipo) ? tipoDe(c) === "Quarta" : /especial/.test(tipo) ? tipoDe(c) === "Especial" : /dom/.test(tipo) ? /^Dom/.test(tipoDe(c)) : true);
  let lista2 = cultos;
  if (data) lista2 = lista2.filter((c) => c.data && c.data.slice(5) === data);
  if (data || tipo) lista2 = lista2.filter(casaTipo);
  const achou = data || tipo;
  if (!achou && !padrao) return { culto: null, resto: t, ref: false };
  return { culto: lista2[0] || null, resto: t.trim(), ref: !!achou, ambiguo: !!data && lista2.length > 1 };
}
function bandaDoCulto(c, dest) {
  const ligados = [], semTelegram = [];
  for (const [k, p] of pessoasCulto(c)) {
    const ds = dest.porNome.get(k) || [];
    if (ds.length) for (const d of ds) ligados.push({ d, nome: p.nome, funcoes: p.funcoes.join(", ") });
    else semTelegram.push(p.nome);
  }
  return { ligados, semTelegram };
}
async function mandarUnico(ctx, lista2, montar, nomes) {
  const vistos = /* @__PURE__ */ new Set();
  let enviados = 0;
  for (const x of lista2) {
    const chat = x.d.chatId;
    if (vistos.has(chat)) continue;
    vistos.add(chat);
    const [texto, teclado] = montar(x);
    const r = await enviar(ctx, chat, texto, teclado);
    if (r.ok) {
      enviados++;
      if (nomes && x.d.nome && !nomes.includes(x.d.nome)) nomes.push(x.d.nome);
    } else if (r.error_code === 403 && x.d.email) await ctx.fs.del("telegram/" + x.d.email);
  }
  return enviados;
}
var assinatura = (autor) => autor ? "\n\n\u2014 " + h(autor) : "";
function textoLembrete(c, rep, funcoes, app, autor) {
  return corta("\u23F0 <b>Lembrete</b>\n" + cabecalho(c) + (horario(c) ? "\n" + horario(c) : "") + "\nSua fun\xE7\xE3o: <b>" + h(funcoes) + "</b>\n\n" + (rep && (rep.musicas || []).length ? "<b>Repert\xF3rio</b>\n" + blocoRep(rep) : "O repert\xF3rio ainda n\xE3o foi publicado.") + assinatura(autor) + "\n\n" + link(app, "ver-" + c.id, "Ver no app"));
}
function textoCobranca(c, funcoes, app, autor) {
  return "\u{1F514} <b>Confirme sua presen\xE7a</b>\n" + cabecalho(c) + (horario(c) ? "\n" + horario(c) : "") + "\nSua fun\xE7\xE3o: <b>" + h(funcoes) + "</b>\n\nToque em um dos bot\xF5es abaixo." + assinatura(autor);
}
function textoMensagem(c, texto, app, autor) {
  return corta("\u{1F4E3} <b>" + (c ? "Aviso para a banda" : "Aviso do minist\xE9rio") + "</b>" + (c ? "\n" + cabecalho(c) : "") + "\n\n" + h(texto) + assinatura(autor) + "\n\n" + link(app, c ? "ver-" + c.id : "agenda", "Abrir o app"));
}
async function avisarEscala(ctx, c, dest, autor) {
  const { ligados, semTelegram } = bandaDoCulto(c, dest);
  const enviados = await mandarUnico(ctx, ligados, (x) => [textoEscala({ nome: x.nome, itens: [{ culto: c, funcoes: x.funcoes, mudou: false }], saiu: [] }, ctx.app).replace(/\n\n(<a [^>]+>Abrir o app<\/a>)$/, assinatura(autor) + "\n\n$1"), tecladoConfirmar([c])]);
  return { enviados, semTelegram };
}
async function enviarRepertorio(ctx, c, rep, dest, autor) {
  if (!rep || !(rep.musicas || []).length) return { enviados: 0, semTelegram: [], erro: "Este culto ainda n\xE3o tem repert\xF3rio publicado." };
  const { ligados, semTelegram } = bandaDoCulto(c, dest);
  const futuros = await ctx.fs.cultosDesde(local(ctx.agora).data);
  const consulta = acompanhamRepertorios(dest, futuros).map((d) => ({ d }));
  const texto = textoRepertorio({ culto: c, rep, novo: true }, ctx.app).replace("Repert\xF3rio publicado", "Repert\xF3rio").replace(/\n\n(<a [^>]+>Ver no app<\/a>)$/, assinatura(autor) + "\n\n$1");
  const enviados = await mandarUnico(ctx, [...ligados, ...consulta], () => [texto, null]);
  return { enviados, semTelegram };
}
async function lembrar(ctx, c, rep, dest, autor) {
  const { ligados, semTelegram } = bandaDoCulto(c, dest);
  const enviados = await mandarUnico(ctx, ligados, (x) => [textoLembrete(c, rep, x.funcoes, ctx.app, autor), tecladoConfirmar([c])]);
  return { enviados, semTelegram };
}
async function pendentesDoCulto(ctx, c) {
  const confs = await ctx.fs.query("confirmacoes", "culto", "EQUAL", c.id);
  const st = new Map(confs.map((x) => [norm(x.nome), x.status === "nao" ? "nao" : "sim"]));
  const todos = [...pessoasCulto(c)].map(([k, p]) => ({ k, nome: p.nome, funcoes: p.funcoes.join(", "), status: st.get(k) || "" }));
  const naoPodem = Object.values(c.ausencias || {}).map((a) => ({ k: norm(a.nome), nome: a.nome, funcoes: (a.funcoes || []).join(", "), status: "nao" }));
  for (const x of todos) if (x.status === "nao" && !naoPodem.some((y) => y.k === x.k)) naoPodem.push(x);
  return { confirmaram: todos.filter((x) => x.status === "sim"), naoPodem, pendentes: todos.filter((x) => !x.status) };
}
async function cobrar(ctx, c, dest, autor) {
  const { pendentes } = await pendentesDoCulto(ctx, c);
  const ligados = [], semTelegram = [];
  for (const p of pendentes) {
    const ds = dest.porNome.get(p.k) || [];
    if (ds.length) for (const d of ds) ligados.push({ d, nome: p.nome, funcoes: p.funcoes });
    else semTelegram.push(p.nome);
  }
  const enviados = await mandarUnico(ctx, ligados, (x) => [textoCobranca(c, x.funcoes, ctx.app, autor), tecladoConfirmar([c])]);
  return { enviados, semTelegram, pendentes: pendentes.length };
}
async function mensagem(ctx, c, texto, dest, autor) {
  if (!String(texto || "").trim()) return { enviados: 0, semTelegram: [], erro: "Mensagem vazia." };
  let lista2, semTelegram = [];
  if (c) ({ ligados: lista2, semTelegram } = bandaDoCulto(c, dest));
  else lista2 = dest.lista.map((d) => ({ d }));
  const enviados = await mandarUnico(ctx, lista2, () => [textoMensagem(c, texto, ctx.app, autor), null]);
  return { enviados, semTelegram };
}
function chatsDaPessoa(dest, quem, nome) {
  const s = /* @__PURE__ */ new Set();
  if (quem.chatId) s.add(quem.chatId);
  for (const d of dest.lista) if (quem.email && d.email === quem.email || ehMeuNome(d, nome)) s.add(d.chatId);
  return s;
}
async function marcarVisto(ctx, c) {
  try {
    await ctx.fs.setCampo("privado/telegram", "escala", c.id, { ...snapCulto(c), v: ctx.agora });
  } catch (e) {
    ctx.log("marcarVisto", String(e && e.message || e));
  }
}
async function montarBackup(ctx) {
  const [cultos, reps, acervo, confirmacoes, membros, config] = await Promise.all(
    ["cultos", "repertorios", "acervo", "confirmacoes", "membros", "config"].map((c) => ctx.fs.list(c))
  );
  const repertorios = {};
  for (const r of reps) {
    const { id, ...x } = r;
    repertorios[id] = x;
  }
  const geral = config.find((x) => x.id === "geral");
  if (geral) delete geral.id;
  return JSON.stringify({
    app: "escala-louvor",
    schema: 1,
    versaoApp: "robo",
    exportadoEm: new Date(ctx.agora).toISOString(),
    cultos,
    repertorios,
    acervo,
    config: geral || null,
    confirmacoes,
    membros
  });
}
async function enviarBackup(ctx, dest, so) {
  const json = await montarBackup(ctx);
  const { data } = local(ctx.agora);
  const lista2 = so ? [so] : dest.lista.filter((d) => d.papel === "escalador");
  const vistos = /* @__PURE__ */ new Set();
  let n = 0;
  for (const d of lista2) {
    if (vistos.has(d.chatId)) continue;
    vistos.add(d.chatId);
    const r = await ctx.tg.arquivo(
      d.chatId,
      "backup-escala-" + data + ".json",
      json,
      "\u{1F4BE} <b>Backup do app</b> \xB7 " + h(dataCurta(data)) + "\nGuarde este arquivo. Para restaurar: app \u2192 Gest\xE3o \u2192 Importar dados \u2192 Backup."
    );
    if (r && r.ok) n++;
  }
  return n;
}
async function limpar(ctx) {
  let apagados = 0;
  const max = 15;
  for (const c of await ctx.fs.list("telegramCodigos")) {
    if (apagados >= max) break;
    if (ctx.agora - (c.criado || 0) > 2 * 864e5) {
      await ctx.fs.del("telegramCodigos/" + c.id);
      apagados++;
    }
  }
  for (const n of await ctx.fs.query("notificacoes", "feito", "LESS_THAN", ctx.agora - 60 * 864e5)) {
    if (apagados >= max) break;
    await ctx.fs.del("notificacoes/" + n.id);
    apagados++;
  }
  for (const p of await ctx.fs.list("privado")) {
    if (apagados >= max) break;
    if (/^rasc_/.test(p.id) && ctx.agora - (p.em || 0) > 864e5) {
      await ctx.fs.del("privado/" + p.id);
      apagados++;
    }
  }
  return apagados;
}
async function tirarDaEscala(ctx, cid, nome) {
  const c = await ctx.fs.get("cultos/" + cid);
  if (!c) return null;
  const { id, ...doc } = c;
  const k = norm(nome), funcoes = [];
  if (!vago(doc.lider) && norm(doc.lider) === k) {
    doc.lider = "";
    funcoes.push("L\xEDder de adora\xE7\xE3o");
  }
  doc.escala = { ...doc.escala || {} };
  for (const p of POS) for (const parte of String(doc.escala[p] || "").split("/")) if (norm(parte) === k) {
    doc.escala[p] = "";
    funcoes.push(p);
  }
  if (!funcoes.length) return { culto: c, funcoes };
  doc.ausencias = { ...doc.ausencias || {}, [slugNome(nome)]: { nome, funcoes, em: ctx.agora } };
  doc.atualizado = ctx.agora;
  await ctx.fs.set("cultos/" + id, doc);
  const novo = { id, ...doc };
  await marcarVisto(ctx, novo);
  return { culto: novo, funcoes };
}
async function devolverNaEscala(ctx, cid, nome) {
  const c = await ctx.fs.get("cultos/" + cid);
  if (!c) return null;
  const { id, ...doc } = c;
  const chave = slugNome(nome);
  const a = (doc.ausencias || {})[chave];
  if (!a) return null;
  const vazio = (v) => !String(v || "").trim();
  const voltou = [], ocupadas = [];
  doc.escala = { ...doc.escala || {} };
  for (const f of a.funcoes || []) {
    if (f === "L\xEDder de adora\xE7\xE3o") {
      if (vazio(doc.lider)) {
        doc.lider = a.nome;
        voltou.push(f);
      } else ocupadas.push(f + " (" + doc.lider + ")");
    } else if (vazio(doc.escala[f])) {
      doc.escala[f] = a.nome;
      voltou.push(f);
    } else ocupadas.push(f + " (" + doc.escala[f] + ")");
  }
  const aus = { ...doc.ausencias };
  delete aus[chave];
  doc.ausencias = aus;
  doc.atualizado = ctx.agora;
  await ctx.fs.set("cultos/" + id, doc);
  const novo = { id, ...doc };
  await marcarVisto(ctx, novo);
  return { culto: novo, voltou, ocupadas, nome: a.nome };
}
async function avisarAusencia(ctx, c, pessoa, dest, quem) {
  const { ligados } = bandaDoCulto(c, dest);
  const meus = chatsDaPessoa(dest, quem, pessoa.nome);
  const lista2 = [...dest.lista.filter((d) => temPerm(d, "escala")).map((d) => ({ d })), ...ligados].filter((x) => x.d.email !== quem.email && !meus.has(x.d.chatId));
  const lider = vago(c.lider) ? "" : c.lider;
  const texto = "\u26A0\uFE0F <b>" + h(pessoa.nome) + "</b> n\xE3o poder\xE1 participar\n" + cabecalho(c) + "\nFun\xE7\xE3o: <b>" + h(pessoa.funcoes) + "</b>" + (lider && norm(lider) !== norm(pessoa.nome) ? "\nL\xEDder de adora\xE7\xE3o: " + h(lider) : "") + "\n\n" + (pessoa.funcoes ? "A fun\xE7\xE3o ficou <b>vaga</b> na escala." : "") + "\n" + link(ctx.app, "ver-" + c.id, "Ver no app");
  const nomes = [];
  const enviados = await mandarUnico(ctx, lista2, () => [texto, null], nomes);
  await recibo(ctx, c, pessoa, dest, quem, "nao", nomes);
  return { enviados, semTelegram: [] };
}
async function recibo(ctx, c, pessoa, dest, quem, tipo, nomes, extra) {
  const chats = chatsDaPessoa(dest, quem, pessoa.nome);
  if (!chats.size) return;
  const avisados = nomes.length ? "Avisamos pelo Telegram: " + h(nomes.join(", ")) + "." : "Ningu\xE9m mais deste culto est\xE1 com o Telegram conectado ainda; o gestor do app v\xEA no app.";
  const texto = (tipo === "nao" ? "\u{1F4DD} Voc\xEA registrou <b>aus\xEAncia</b> na escala" : "\u{1F4DD} Voc\xEA <b>confirmou presen\xE7a</b> na escala") + "\n" + cabecalho(c) + (horario(c) ? "\n" + horario(c) : "") + "\nFun\xE7\xE3o: <b>" + h(pessoa.funcoes) + "</b>" + (tipo === "nao" ? "\nSeu nome saiu da escala e a fun\xE7\xE3o ficou vaga." : "") + (extra ? "\n" + extra : "") + "\n\n" + avisados;
  const teclado = ("c1|" + c.id).length <= 64 ? { inline_keyboard: [[tipo === "nao" ? { text: "\u2705 Mudei de ideia, consigo ir", callback_data: "c1|" + c.id } : { text: "\u274C N\xE3o vou poder mais", callback_data: "c0|" + c.id }]] } : null;
  for (const chat of chats) await enviar(ctx, chat, texto, teclado);
}
async function avisarConfirmacao(ctx, c, pessoa, dest, quem, antes) {
  const voltou = antes === "nao";
  const lider = vago(c.lider) ? "" : c.lider;
  let lista2 = [...dest.lista.filter((d) => temPerm(d, "escala")).map((d) => ({ d })), ...lider ? (dest.porNome.get(norm(lider)) || []).map((d) => ({ d })) : []];
  if (voltou) lista2.push(...bandaDoCulto(c, dest).ligados);
  const meus = chatsDaPessoa(dest, quem, pessoa.nome);
  lista2 = lista2.filter((x) => x.d.email !== quem.email && !meus.has(x.d.chatId));
  const texto = (voltou ? "\u{1F504} <b>" + h(pessoa.nome) + "</b> agora <b>vai poder</b> participar" : "\u2705 <b>" + h(pessoa.nome) + "</b> confirmou presen\xE7a") + "\n" + cabecalho(c) + "\nFun\xE7\xE3o: <b>" + h(pessoa.funcoes) + "</b>\n\n" + link(ctx.app, "ver-" + c.id, "Ver no app");
  const nomes = [];
  const enviados = await mandarUnico(ctx, lista2, () => [texto, null], nomes);
  if (quem.recibo || voltou) await recibo(ctx, c, pessoa, dest, quem, "sim", nomes, quem.extra);
  return { enviados, semTelegram: [] };
}
var lista = (x) => Array.isArray(x) ? x : [x];
var ausenciaDe = (c, nomes) => lista(nomes).map((n) => (c.ausencias || {})[slugNome(n)]).find(Boolean);
async function naoPossoComo(ctx, c, nomes, dest, quem) {
  const p = pessoasCulto(c).get(chaveNoCulto(c, lista(nomes)));
  if (!p) return ausenciaDe(c, nomes) ? { enviados: 0, semTelegram: [], jaAvisou: true } : { erro: "Voc\xEA n\xE3o est\xE1 na escala deste culto." };
  const pessoa = { nome: p.nome, funcoes: p.funcoes.join(", ") };
  await ctx.fs.set("confirmacoes/" + c.id + "__" + norm(p.nome).replace(/[^a-z0-9]+/g, "-"), { culto: c.id, nome: p.nome, status: "nao", em: ctx.agora, por: quem.email || "" });
  await tirarDaEscala(ctx, c.id, p.nome);
  return avisarAusencia(ctx, c, pessoa, dest, quem);
}
async function confirmarComo(ctx, c, nomes, dest, quem) {
  let p = pessoasCulto(c).get(chaveNoCulto(c, lista(nomes))), antes = "", extra = "";
  const aus = !p && ausenciaDe(c, nomes);
  if (aus) {
    const d = await devolverNaEscala(ctx, c.id, aus.nome);
    if (d && d.voltou.length) {
      c = d.culto;
      p = pessoasCulto(c).get(norm(aus.nome));
      antes = "nao";
    }
    if (d && d.ocupadas.length) extra = "J\xE1 preenchida por outra pessoa: " + h(d.ocupadas.join(", ")) + ". Fale com o gestor do app.";
    if (!p) return { erro: "Sua fun\xE7\xE3o j\xE1 foi preenchida por outra pessoa. Fale com o gestor do app.", enviados: 0, semTelegram: [] };
  }
  if (!p) return { erro: "Voc\xEA n\xE3o est\xE1 na escala deste culto." };
  const prev = await ctx.fs.get("confirmacoes/" + c.id + "__" + norm(p.nome).replace(/[^a-z0-9]+/g, "-"));
  if (prev && prev.status === "nao") antes = "nao";
  await ctx.fs.set("confirmacoes/" + c.id + "__" + norm(p.nome).replace(/[^a-z0-9]+/g, "-"), { culto: c.id, nome: p.nome, status: "sim", em: ctx.agora, por: quem.email || "" });
  return avisarConfirmacao(ctx, c, { nome: p.nome, funcoes: p.funcoes.join(", ") }, dest, { ...quem, extra }, antes);
}
function resumo(r) {
  if (r.erro) return "\u26A0\uFE0F " + r.erro;
  let t = "Enviado para " + r.enviados + " pessoa" + (r.enviados === 1 ? "" : "s") + ".";
  if (r.semTelegram && r.semTelegram.length) t += " Sem Telegram: " + r.semTelegram.join(", ") + ".";
  return t;
}
async function processarFila(ctx, pessoas2) {
  const itens = await ctx.fs.query("notificacoes", "pendente", "EQUAL", true);
  if (!itens.length) return [];
  const { membros, dest } = await pessoas2(ctx);
  const out = [];
  for (const n of itens.slice(0, 5)) {
    let r;
    try {
      const m = membros.find((x) => x.id === String(n.por || "").toLowerCase());
      const autor = m ? { ...m, papel: m.papel || "consulta" } : null;
      const c = n.culto ? await ctx.fs.get("cultos/" + n.culto) : null;
      if (!autor) r = { erro: "Quem enviou n\xE3o est\xE1 cadastrado." };
      else if (n.culto && !c) r = { erro: "Culto n\xE3o encontrado." };
      else if (n.tipo === "confirmou") r = await confirmarComo(ctx, c, nomesDe(autor), dest, { email: autor.id, recibo: true });
      else if (n.tipo === "naoposso") r = await naoPossoComo(ctx, c, nomesDe(autor), dest, { email: autor.id });
      else if (c ? !podeNoCulto(autor, c) : !temPerm(autor, "avisos")) r = { erro: c ? "S\xF3 o gestor do app ou o l\xEDder de adora\xE7\xE3o deste culto podem avisar." : "S\xF3 o gestor do app manda aviso para todos." };
      else {
        const nome = autor.nome || "";
        const rep = c ? await ctx.fs.get("repertorios/" + c.id) : null;
        if (n.tipo === "escala") r = await avisarEscala(ctx, c, dest, nome);
        else if (n.tipo === "repertorio") r = await enviarRepertorio(ctx, c, rep, dest, nome);
        else if (n.tipo === "lembrete") r = await lembrar(ctx, c, rep, dest, nome);
        else if (n.tipo === "cobrar") r = await cobrar(ctx, c, dest, nome);
        else if (n.tipo === "mensagem") r = await mensagem(ctx, c, n.texto, dest, nome);
        else r = { erro: "Tipo de aviso desconhecido." };
      }
    } catch (e) {
      r = { erro: "Falha: " + String(e && e.message || e).slice(0, 200) };
    }
    const { id, ...dados } = n;
    await ctx.fs.set("notificacoes/" + id, { ...dados, pendente: false, feito: ctx.agora, resultado: { enviados: r.enviados || 0, semTelegram: r.semTelegram || [], erro: r.erro || "" } });
    out.push({ id, ...r, texto: resumo(r) });
  }
  return out;
}

// robo/robo.mjs
var ESTADO = "privado/telegram";
var LIMITE_ENVIOS = 35;
var VALIDADE_CODIGO = 2 * 24 * 3600 * 1e3;
var PAPEL_NOME = { integrante: "Integrante", consulta: "Consulta", escalador: "Gestor do App" };
function criarTelegram(token2, http = fetch) {
  const url = (m) => "https://api.telegram.org/bot" + token2 + "/" + m;
  const tg = async (metodo, corpo) => {
    try {
      const r = await http(url(metodo), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) });
      const j = await r.json().catch(() => ({}));
      return { status: r.status, ...j };
    } catch (e) {
      return { ok: false, description: String(e && e.message || e) };
    }
  };
  tg.arquivo = async (chatId, nome, conteudo, legenda) => {
    try {
      const f = new FormData();
      f.append("chat_id", String(chatId));
      f.append("caption", legenda || "");
      f.append("parse_mode", "HTML");
      f.append("document", new Blob([conteudo], { type: "application/json" }), nome);
      const r = await http(url("sendDocument"), { method: "POST", body: f });
      return await r.json().catch(() => ({ ok: r.ok }));
    } catch (e) {
      return { ok: false, description: String(e && e.message || e) };
    }
  };
  return tg;
}
var enviar2 = (ctx, chatId, texto, teclado) => ctx.tg("sendMessage", { chat_id: chatId, text: texto, parse_mode: "HTML", disable_web_page_preview: true, ...teclado ? { reply_markup: teclado } : {} });
async function cultosFuturos(ctx) {
  const { data: hoje } = local(ctx.agora);
  const cultos = (await ctx.fs.cultosDesde(hoje)).sort((a, b) => (a.data + (a.hora || "")).localeCompare(b.data + (b.hora || "")));
  const reps = await ctx.fs.getMany(cultos.map((c) => "repertorios/" + c.id));
  return { cultos, reps };
}
async function pessoas(ctx) {
  const [membros, telegram] = await Promise.all([ctx.fs.list("membros"), ctx.fs.list("telegram")]);
  return { membros, telegram, dest: destinatarios(membros, telegram) };
}
async function rodadaAvisos(ctx, { semEspera = false, fila = true } = {}) {
  if (fila) {
    try {
      await processarFila(ctx, pessoas);
    } catch (e) {
      ctx.log("fila falhou", String(e && e.message || e));
    }
  }
  const estado = await ctx.fs.get(ESTADO) || {};
  delete estado.id;
  const { cultos, reps } = await cultosFuturos(ctx);
  const pedidos = await ctx.fs.list("pedidos");
  const det = detectar({ agora: ctx.agora, cultos, reps, pedidos, estado, espera: semEspera ? 0 : ESPERA_MS });
  const novo = det.estado;
  let envios = [...estado.fila || []];
  if (temAlgo(det)) {
    const { dest } = await pessoas(ctx);
    envios.push(...montarEnvios(det, dest, ctx.app));
  }
  const cfg = await ctx.fs.get("config/geral");
  const hCfg = cfg ? JSON.stringify(["horarios", "prazos", "apoio", "recs"].map((k) => cfg[k] || [])) : "";
  if (!estado.iniciado || estado.avisos === void 0) {
    novo.avisos = hCfg;
    novo.avisosVisto = hCfg;
  } else {
    novo.avisos = estado.avisos;
    novo.avisosVisto = hCfg;
    if (hCfg && hCfg !== estado.avisos && hCfg === estado.avisosVisto) {
      const { dest } = await pessoas(ctx);
      const texto = "\u{1F4CC} <b>Avisos atualizados</b>\n\n" + textoAvisos(cfg) + "\n\n" + link(ctx.app, "avisos", "Ver no app");
      const vistos = /* @__PURE__ */ new Set();
      for (const d of dest.lista) if (!vistos.has(d.chatId)) {
        vistos.add(d.chatId);
        envios.push({ chatId: d.chatId, email: d.email, texto, tipo: "avisos" });
      }
      novo.avisos = hCfg;
    }
  }
  novo.backup = estado.backup;
  novo.limpeza = estado.limpeza;
  const agora = envios.slice(0, LIMITE_ENVIOS), resto = envios.slice(LIMITE_ENVIOS);
  let enviados = 0, falhas = 0;
  for (const e of agora) {
    const r = await enviar2(ctx, e.chatId, e.texto, e.teclado);
    if (r.ok) enviados++;
    else {
      falhas++;
      ctx.log("envio falhou", e.tipo, e.email, r.description);
      if (r.error_code === 403 && e.email) await ctx.fs.del("telegram/" + e.email);
    }
  }
  if (resto.length) novo.fila = resto;
  let tarefa = null;
  if (!envios.length && estado.iniciado) {
    const { data: hoje, hora } = local(ctx.agora);
    const [y, m, d] = hoje.split("-").map(Number), diaSemana = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (diaSemana === 1 && hora >= 9 && estado.backup !== hoje) {
      tarefa = "backup";
      novo.backup = hoje;
    } else if (hora >= 3 && estado.limpeza !== hoje) {
      tarefa = "limpeza";
      novo.limpeza = hoje;
    }
  }
  if (JSON.stringify(novo) !== JSON.stringify(estado)) {
    const atual = await ctx.fs.get(ESTADO);
    for (const [cid, v] of Object.entries(atual && atual.escala || {})) {
      const antes = (estado.escala || {})[cid];
      if (v && v.v && (!antes || (antes.v || 0) < v.v)) novo.escala[cid] = v;
    }
    await ctx.fs.set(ESTADO, novo);
  }
  if (tarefa === "backup") {
    try {
      const { dest } = await pessoas(ctx);
      ctx.log("backup", await enviarBackup(ctx, dest));
    } catch (e) {
      ctx.log("backup falhou", String(e && e.message || e));
    }
  } else if (tarefa === "limpeza") {
    try {
      ctx.log("limpeza", await limpar(ctx));
    } catch (e) {
      ctx.log("limpeza falhou", String(e && e.message || e));
    }
  }
  const resumo2 = { cultosFuturos: cultos.length, enviados, falhas, naFila: resto.length, primeiraRodada: !estado.iniciado };
  ctx.log("rodada", JSON.stringify(resumo2));
  return resumo2;
}
async function tratarUpdate(u, ctx) {
  if (u.callback_query) return tratarBotao(u.callback_query, ctx);
  const msg = u.message;
  if (!msg || !msg.chat || msg.chat.type !== "private" || typeof msg.text !== "string") return;
  const chatId = msg.chat.id;
  const { cmd, arg } = comando(msg.text);
  const resto = msg.text.replace(/^\/\w+(@\w+)?\s*/, "").trim();
  let { membros, telegram, dest } = await pessoas(ctx);
  const meu = dest.lista.find((d) => d.chatId === chatId);
  const responder = (t, k) => enviar2(ctx, chatId, t, k);
  if (cmd === "start" && codigoValido(arg)) {
    const c = await ctx.fs.get("telegramCodigos/" + arg);
    if (!c || !c.email || ctx.agora - (c.criado || 0) > VALIDADE_CODIGO) return responder(TEXTO_CODIGO_RUIM);
    const email = String(c.email).toLowerCase();
    await ctx.fs.set("telegram/" + email, { chatId, nomeTelegram: [msg.from && msg.from.first_name, msg.from && msg.from.last_name].filter(Boolean).join(" "), usuario: msg.from && msg.from.username || "", conectado: ctx.agora });
    await ctx.fs.del("telegramCodigos/" + arg);
    telegram = telegram.filter((t) => t.id !== email).concat([{ id: email, chatId }]);
    const d = destinatarios(membros, telegram).lista.find((x) => x.email === email);
    const { cultos, reps } = await cultosFuturos(ctx);
    ctx.log("conectado", email);
    await responder(textoBoasVindas(d, cultos, reps, ctx.app));
    const nome = d && d.nome || (membros.find((m) => m.id === email) || {}).nome || email;
    for (const g of destinatarios(membros, telegram).lista.filter((x) => temPerm(x, "acessos") && x.chatId !== chatId))
      await enviar2(ctx, g.chatId, "\u{1F4F2} <b>" + h(nome) + "</b> conectou o Telegram e j\xE1 recebe os avisos.");
    return;
  }
  if (cmd === "parar" || cmd === "stop") {
    for (const t of telegram.filter((t2) => t2.chatId === chatId)) await ctx.fs.del("telegram/" + t.id);
    if (meu) for (const g of dest.lista.filter((x) => temPerm(x, "acessos") && x.chatId !== chatId))
      await enviar2(ctx, g.chatId, "\u{1F515} <b>" + h(meu.nome || meu.email) + "</b> desligou o Telegram e n\xE3o recebe mais os avisos.");
    return responder(TEXTO_PAROU);
  }
  if (!meu) return responder(TEXTO_AJUDA);
  switch (cmd) {
    case "start":
    case "ajuda":
    case "help":
    case "comandos":
      return responder(textoAjuda(meu.papel));
    case "proximos":
    case "meus": {
      const { cultos, reps } = await cultosFuturos(ctx);
      return responder(textoProximos(meu, cultos, reps, ctx.app));
    }
    case "escala": {
      const { cultos, reps } = await cultosFuturos(ctx);
      return responder(textoEscalaProximos(cultos, reps, ctx.app, 3));
    }
    case "repertorio":
    case "repert\xF3rio": {
      const { cultos, reps } = await cultosFuturos(ctx);
      const c = cultos.find((x) => chaveNoCulto(x, nomesDe(meu))) || cultos[0];
      return responder(textoRepertorioDe(c, c && reps[c.id], ctx.app));
    }
    case "confirmar": {
      const { cultos } = await cultosFuturos(ctx);
      const meus = cultos.filter((x) => chaveNoCulto(x, nomesDe(meu))).slice(0, 6);
      if (!meus.length) return responder("Voc\xEA n\xE3o est\xE1 em nenhum culto marcado. Se acha que est\xE1, confira se o seu nome no app \xE9 igual ao da escala.");
      return responder("<b>Confirmar presen\xE7a</b>\n\n" + meus.map((c) => "\u2022 " + c.data.split("-").reverse().slice(0, 2).join("/") + " \u2014 " + h(tituloDe(c)) + ": " + h(pessoasCulto(c).get(chaveNoCulto(c, nomesDe(meu))).funcoes.join(", "))).join("\n"), tecladoConfirmar(meus));
    }
    case "musica":
    case "m\xFAsica":
    case "tom": {
      const acervo = await ctx.fs.list("acervo");
      return responder(textoMusicas(buscarMusicas(acervo, resto), resto));
    }
    case "avisos": {
      return responder(textoAvisos(await ctx.fs.get("config/geral")));
    }
    case "teste": {
      const { cultos, reps } = await cultosFuturos(ctx);
      for (const t of textosTeste(meu, cultos, reps, ctx.app)) await responder(t);
      return;
    }
    case "aviso":
    case "avisar": {
      const { cultos } = await cultosFuturos(ctx);
      const ref = acharCultoRef(resto, cultos, { padrao: false });
      if (ref.ref && ref.ambiguo) return responder("Tem mais de um culto nesse dia. Diga qual: <code>/aviso 06/12 noite texto</code>");
      if (ref.ref && !ref.culto) return responder("N\xE3o achei esse culto.");
      if (!ref.resto) return responder("Escreva o aviso depois do comando.\n<code>/aviso texto</code> \u2014 para todos\n<code>/aviso 06/12 noite texto</code> \u2014 s\xF3 para a banda desse culto");
      if (ref.culto ? !podeNoCulto(meu, ref.culto) : !temPerm(meu, "avisos")) return responder(ref.culto ? "S\xF3 o gestor do app ou o l\xEDder de adora\xE7\xE3o desse culto podem avisar a banda." : "S\xF3 o gestor do app manda aviso para todos. Para a banda do seu culto: <code>/aviso 06/12 noite texto</code>");
      const r = await mensagem(ctx, ref.culto, ref.resto, dest, meu.nome);
      return responder("\u2705 " + resumo(r));
    }
    case "lembrar":
    case "pendentes": {
      const { cultos, reps } = await cultosFuturos(ctx);
      const ref = acharCultoRef(resto, cultos, { padrao: false });
      if (ref.ref && ref.ambiguo) return responder("Tem mais de um culto nesse dia. Diga qual, ex.: <code>/" + cmd + " 06/12 noite</code>");
      const c = ref.ref ? ref.culto : temPerm(meu, "escala") ? cultos[0] : cultos.find((x) => podeNoCulto(meu, x));
      if (!c) return responder(ref.ref ? "N\xE3o achei esse culto." : "N\xE3o achei um culto seu. Use <code>/" + cmd + " 06/12 noite</code>");
      if (!podeNoCulto(meu, c)) return responder("S\xF3 o gestor do app ou o l\xEDder de adora\xE7\xE3o desse culto podem usar /" + cmd + ".");
      if (cmd === "lembrar") return responder("\u2705 Lembrete de " + h(tituloDe(c)) + " \xB7 " + dataCurta(c.data) + ": " + resumo(await lembrar(ctx, c, reps[c.id], dest, meu.nome)));
      const { confirmaram, naoPodem, pendentes } = await pendentesDoCulto(ctx, c);
      const ligado = (p) => (dest.porNome.get(p.k) || []).length ? "" : " <i>(sem Telegram)</i>";
      const t = "<b>Confirma\xE7\xF5es</b> \xB7 " + cabecalho(c) + "\n\n\u2705 " + confirmaram.length + " confirmaram" + (confirmaram.length ? ": " + confirmaram.map((p) => h(p.nome)).join(", ") : "") + (naoPodem.length ? "\n\u274C " + naoPodem.length + " n\xE3o pode" + (naoPodem.length === 1 ? "" : "m") + ": " + naoPodem.map((p) => h(p.nome) + " (" + h(p.funcoes) + ")").join(", ") : "") + "\n\u23F3 " + pendentes.length + " pendente" + (pendentes.length === 1 ? "" : "s") + (pendentes.length ? ":\n" + pendentes.map((p) => "\u2022 " + h(p.nome) + " \u2014 " + h(p.funcoes) + ligado(p)).join("\n") : "");
      return responder(t, pendentes.length ? { inline_keyboard: [[{ text: "\u{1F514} Cobrar os pendentes", callback_data: ("cb|" + c.id).slice(0, 64) }]] } : null);
    }
    case "trocar": {
      if (!temPerm(meu, "escala")) return responder("S\xF3 quem monta a escala pode alter\xE1-la.");
      const { cultos } = await cultosFuturos(ctx);
      const ref = acharCultoRef(resto, cultos, { padrao: false });
      const uso = "Use: <code>/trocar 06/12 noite Teclado Nome da Pessoa</code>\nFun\xE7\xF5es: L\xEDder de adora\xE7\xE3o, Teclado, Guitarra, Viol\xE3o, Baixo, Bateria, Vocal 1, Vocal 2, Vocal 3. Use <code>-</code> para ningu\xE9m.";
      if (!ref.ref) return responder(uso);
      if (ref.ambiguo) return responder("Tem mais de um culto nesse dia. Diga qual: manh\xE3 ou noite.\n" + uso);
      if (!ref.culto) return responder("N\xE3o achei esse culto.");
      const m = /^(l[ií]der(?:\s+de\s+adora[cç][aã]o)?|teclado|guitarra|viol[aã]o|baixo|bateria|vocal\s*([123]))\s+(.+)$/i.exec(ref.resto);
      if (!m) return responder(uso);
      const pos = /^l/i.test(m[1]) ? "L\xEDder de adora\xE7\xE3o" : m[2] ? "Vocal " + m[2] : POS.find((p) => norm(p) === norm(m[1]));
      let nome = m[3].trim();
      if (/^(-|ningu[eé]m|nenhum)$/i.test(nome)) nome = "-";
      else {
        const mm = membros.find((x) => norm(x.nome) === norm(nome));
        nome = mm ? mm.nome : nome.split(/\s+/).map((w) => /^(da|de|do|das|dos|e)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      }
      const c = await ctx.fs.get("cultos/" + ref.culto.id);
      const { id, ...doc } = c;
      const antes = pos === "L\xEDder de adora\xE7\xE3o" ? doc.lider : (doc.escala || {})[pos];
      if (pos === "L\xEDder de adora\xE7\xE3o") doc.lider = nome;
      else doc.escala = { ...doc.escala || {}, [pos]: nome };
      doc.atualizado = ctx.agora;
      await ctx.fs.set("cultos/" + id, doc);
      const r = await rodadaAvisos(ctx, { semEspera: true, fila: false });
      return responder("\u2705 <b>" + h(tituloDe(c)) + "</b> \xB7 " + dataCurta(c.data) + "\n" + h(pos) + ": " + h(antes || "\u2014") + " \u2192 <b>" + h(nome === "-" ? "ningu\xE9m" : nome) + "</b>\nAvisos enviados: " + r.enviados + ".");
    }
    case "conectados": {
      if (!temPerm(meu, "acessos")) return responder("S\xF3 o gestor do app v\xEA essa lista.");
      const lig = new Set(telegram.map((t) => t.id));
      const nome = (m) => m.nome || m.id;
      const com = membros.filter((m) => lig.has(m.id)).map(nome).sort((a, b) => a.localeCompare(b, "pt-BR"));
      const sem = membros.filter((m) => !lig.has(m.id)).map(nome).sort((a, b) => a.localeCompare(b, "pt-BR"));
      return responder("\u{1F4F2} <b>Conectados ao Telegram (" + com.length + " de " + membros.length + ")</b>\n" + (com.length ? com.map((n) => "\u2022 " + h(n)).join("\n") : "\u2014 ningu\xE9m ainda") + (sem.length ? "\n\n\u{1F515} <b>Ainda sem Telegram (" + sem.length + ")</b>\n" + sem.map((n) => "\u2022 " + h(n)).join("\n") + '\n\nPara conectar: no app, Minha conta \u2192 "Conectar Telegram".' : ""));
    }
    case "backup": {
      if (meu.papel !== "escalador") return responder("S\xF3 o gestor do app recebe o backup.");
      await responder("Preparando o backup\u2026");
      const n = await enviarBackup(ctx, dest, meu);
      return n ? void 0 : responder("N\xE3o consegui mandar o arquivo agora. Tente de novo em alguns minutos.");
    }
    case "rodar": {
      if (meu.papel !== "escalador") return responder("S\xF3 o gestor do app pode usar /rodar.");
      const r = await rodadaAvisos(ctx, { semEspera: true });
      return responder("Rodei os avisos agora: " + r.enviados + " enviado(s)" + (r.falhas ? ", " + r.falhas + " falha(s)" : "") + (r.naFila ? ", " + r.naFila + " na fila" : "") + ".");
    }
    case "soberep":
    case "subirrep":
    case "repertorionovo":
      return rascunhoRepertorio(resto, meu, chatId, ctx, true);
    case "":
      return rascunhoRepertorio(msg.text, meu, chatId, ctx);
    default:
      return responder("N\xE3o conhe\xE7o esse comando. " + textoAjuda(meu.papel));
  }
}
async function rascunhoRepertorio(texto, meu, chatId, ctx, pedido) {
  const linhasMus = texto.split(/\r?\n/).filter((l) => import_importadores.default.lerMusicasDeLinha(l.trim())).length;
  if (linhasMus < (pedido ? 1 : 2)) return enviar2(ctx, chatId, pedido ? "Cole o repert\xF3rio depois do comando, uma m\xFAsica por linha. Exemplo:\n<code>/soberep\nRepert\xF3rio 09/12 quarta\n* Nome da m\xFAsica [ E ]\n* Outra m\xFAsica - D</code>" : "N\xE3o entendi. " + textoAjuda(meu.papel));
  if (meu.papel === "consulta") return enviar2(ctx, chatId, "Seu perfil \xE9 de consulta: s\xF3 o l\xEDder de adora\xE7\xE3o do culto ou o gestor do app publicam repert\xF3rio.");
  const txt = /repert[oó]rio/i.test(texto) ? texto : "Repert\xF3rio\n" + texto;
  const r = (import_importadores.default.lerWhatsApp(txt) || [])[0];
  if (!r || !r.musicas.length) return enviar2(ctx, chatId, "N\xE3o consegui ler as m\xFAsicas. Use uma por linha: <code>* Nome da m\xFAsica [ E ]</code>");
  const { cultos } = await cultosFuturos(ctx);
  const { data: hoje } = local(ctx.agora);
  const tit = String(r.titulo || "").replace(/(^|[^\p{L}])(amanh[ãa]|hoje)(?![\p{L}])/giu, "$1");
  let data = "";
  if (r.relativo === 0 || r.relativo === 1) {
    const d = /* @__PURE__ */ new Date(hoje + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + r.relativo);
    data = d.toISOString().slice(0, 10);
  }
  const dt = /(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/.exec(tit);
  if (!data && dt) {
    let ano = dt[3] ? +dt[3] < 100 ? 2e3 + +dt[3] : +dt[3] : +hoje.slice(0, 4);
    if (!dt[3] && +dt[2] < +hoje.slice(5, 7) - 6) ano++;
    data = ano + "-" + String(dt[2]).padStart(2, "0") + "-" + String(dt[1]).padStart(2, "0");
  }
  if (!data && r.dataExplicita && r.data) data = r.data;
  const podeEm = (x) => temPerm(meu, "escala") || ehMeuNome(meu, x.lider);
  const temTipo = /manh|noite|quarta/i.test(tit), domingo = !temTipo && /domingo/i.test(tit);
  const casaTipo = (x) => temTipo ? tipoDe(x) === r.tipo : domingo ? /^Dom/.test(tipoDe(x)) : true;
  const gestor = temPerm(meu, "escala");
  let candidatos;
  if (data) candidatos = cultos.filter((x) => x.data === data && casaTipo(x));
  else if (temTipo || domingo) {
    const doTipo = cultos.filter(casaTipo), meus = doTipo.filter((x) => ehMeuNome(meu, x.lider));
    const prox = doTipo.length ? doTipo.filter((x) => x.data === doTipo[0].data) : [];
    candidatos = !gestor && meus.length ? [meus[0]] : prox;
  } else candidatos = gestor ? [] : cultos.filter((x) => ehMeuNome(meu, x.lider));
  if (candidatos.length === 1 && !podeEm(candidatos[0])) {
    const x = candidatos[0];
    return enviar2(ctx, chatId, "O l\xEDder de adora\xE7\xE3o de " + h(tituloDe(x)) + " \xB7 " + dataCurta(x.data) + " \xE9 " + h(x.lider || "a definir") + ". S\xF3 o l\xEDder de adora\xE7\xE3o do culto ou o gestor do app publicam o repert\xF3rio.");
  }
  const c = candidatos.length === 1 && podeEm(candidatos[0]) ? candidatos[0] : null;
  await ctx.fs.set("privado/rasc_" + chatId, {
    cid: c ? c.id : "",
    musicas: r.musicas.map((m) => ({ nome: m.nome, tom: m.tom || "", link: "", ...m.obs ? { obs: m.obs } : {} })),
    playlist: r.playlist || "",
    obs: r.obs || "",
    em: ctx.agora,
    email: meu.email
  });
  if (c) return mostrarPrevia(ctx, chatId, c);
  return escolherCulto(ctx, chatId, meu, cultos, data ? "N\xE3o achei um culto seu em " + dataCurta(data) + ". " : "");
}
async function escolherCulto(ctx, chatId, meu, cultos, prefixo, editar) {
  const lista2 = cultos.filter((x) => temPerm(meu, "escala") || ehMeuNome(meu, x.lider)).slice(0, 8);
  if (!lista2.length) return enviar2(ctx, chatId, (prefixo || "") + "Voc\xEA n\xE3o \xE9 o l\xEDder de adora\xE7\xE3o de nenhum culto pr\xF3ximo. S\xF3 o l\xEDder do culto ou o gestor do app publicam o repert\xF3rio.");
  const teclado = { inline_keyboard: lista2.map((x) => [{ text: dataCurta(x.data) + " \xB7 " + tituloDe(x) + (x.lider ? " \xB7 " + x.lider.split(" ")[0] : ""), callback_data: "rc|" + x.id.slice(0, 60) }]).concat([[{ text: "Cancelar", callback_data: "rx|" }]]) };
  const t = (prefixo || "") + "\u{1F4C5} <b>Para qual culto \xE9 este repert\xF3rio?</b>";
  return editar ? editar(t, teclado) : enviar2(ctx, chatId, t, teclado);
}
async function mostrarPrevia(ctx, chatId, c, editar) {
  const rasc = await ctx.fs.get("privado/rasc_" + chatId);
  if (!rasc) return;
  const atual = await ctx.fs.get("repertorios/" + c.id);
  const prev = "\u{1F4DD} <b>Pr\xE9via do repert\xF3rio</b>\n\u{1F4C5} <b>" + h(dataCurta(c.data)) + " \xB7 " + h(tituloDe(c)) + "</b>" + (c.hora ? " \xB7 " + h(c.hora) : "") + (c.lider ? "\nL\xEDder de adora\xE7\xE3o: " + h(c.lider) : "") + "\n\n" + rasc.musicas.map((m, i) => i + 1 + ". " + h(m.nome) + (m.tom ? " \u2014 <b>" + h(m.tom) + "</b>" : " \u2014 <i>sem tom</i>") + (m.obs ? " <i>(" + h(m.obs) + ")</i>" : "")).join("\n") + (rasc.playlist ? "\n\n\u25B6\uFE0F Playlist: " + h(rasc.playlist) : "") + (rasc.obs ? "\n\n\u{1F4CC} " + h(rasc.obs).replace(/\n/g, "\n\u{1F4CC} ") : "") + (atual && (atual.musicas || []).length ? "\n\n\u26A0\uFE0F Este culto j\xE1 tem um repert\xF3rio (" + atual.musicas.length + " m\xFAsicas). Publicar vai substituir." : "") + "\n\nConfira a data e o culto. A banda \xE9 avisada alguns minutos depois de publicar.";
  const teclado = { inline_keyboard: [[{ text: "\u{1F4E4} Publicar", callback_data: "rp|" + c.id.slice(0, 60) }], [{ text: "\u{1F4C5} Outro culto", callback_data: "ro|" }, { text: "Cancelar", callback_data: "rx|" }]] };
  return editar ? editar(prev, teclado) : enviar2(ctx, chatId, prev, teclado);
}
async function tratarBotao(q, ctx) {
  const chatId = q.message && q.message.chat && q.message.chat.id;
  const [acao, valor] = String(q.data || "").split("|");
  const aviso = (texto, alerta) => ctx.tg("answerCallbackQuery", { callback_query_id: q.id, text: texto, show_alert: !!alerta });
  const trocarBotoes = (teclado) => ctx.tg("editMessageReplyMarkup", { chat_id: chatId, message_id: q.message.message_id, reply_markup: teclado || { inline_keyboard: [] } });
  const { dest } = await pessoas(ctx);
  const meu = dest.lista.find((d) => d.chatId === chatId);
  if (!meu) return aviso("Este Telegram n\xE3o est\xE1 ligado ao app. Use Conectar Telegram em Minha conta.", true);
  if (acao === "c1" || acao === "c0") {
    const c = await ctx.fs.get("cultos/" + valor);
    if (!c) return aviso("Esse culto n\xE3o existe mais.", true);
    const linha = q.message.reply_markup && q.message.reply_markup.inline_keyboard || [];
    const novaLinha = acao === "c1" ? [{ text: "\u2705 Confirmado \xB7 " + dataCurta(c.data) + " \u2014 n\xE3o posso mais", callback_data: "c0|" + c.id }] : [{ text: "\u274C Avisado \xB7 " + dataCurta(c.data) + " \u2014 consigo ir", callback_data: "c1|" + c.id }];
    const teclado = { inline_keyboard: linha.map((l) => l.some((b) => String(b.callback_data || "").endsWith("|" + c.id)) ? novaLinha : l) };
    const quem = { email: meu.email, chatId };
    if (acao === "c1") {
      const r2 = await confirmarComo(ctx, c, nomesDe(meu), dest, quem);
      if (r2.erro) return aviso(r2.erro, true);
      await trocarBotoes(teclado);
      return aviso("Presen\xE7a confirmada \u2705");
    }
    const r = await naoPossoComo(ctx, c, nomesDe(meu), dest, quem);
    if (r.erro) return aviso(r.erro, true);
    await trocarBotoes(teclado);
    if (r.jaAvisou) return aviso("Voc\xEA j\xE1 tinha avisado que n\xE3o pode.");
    return aviso("Ok! Seu nome saiu da escala e avisamos " + r.enviados + " pessoa(s).");
  }
  if (acao === "cb") {
    const c = await ctx.fs.get("cultos/" + valor);
    if (!c) return aviso("Esse culto n\xE3o existe mais.", true);
    if (!podeNoCulto(meu, c)) return aviso("S\xF3 o gestor do app ou o l\xEDder de adora\xE7\xE3o desse culto podem cobrar.", true);
    const r = await cobrar(ctx, c, dest, meu.nome);
    await trocarBotoes({ inline_keyboard: [[{ text: "\u{1F514} Cobran\xE7a enviada (" + r.enviados + ")", callback_data: "cb|" + c.id }]] });
    return aviso(resumo(r), true);
  }
  if (acao === "pi" || acao === "pc" || acao === "pr") {
    if (!temPerm(meu, "acessos")) return aviso("Voc\xEA n\xE3o tem permiss\xE3o para liberar acessos.", true);
    const p = await ctx.fs.get("pedidos/" + valor);
    if (!p) {
      await trocarBotoes(null);
      return aviso("Esse pedido j\xE1 foi resolvido.");
    }
    if (acao === "pr") {
      await ctx.fs.del("pedidos/" + valor);
      await ctx.tg("editMessageText", { chat_id: chatId, message_id: q.message.message_id, parse_mode: "HTML", text: "\u{1F6AB} Pedido de " + h(p.nome || valor) + " recusado." });
      return aviso("Recusado.");
    }
    const papel = acao === "pi" ? "integrante" : "consulta";
    await ctx.fs.set("membros/" + valor, { nome: p.nome || "", papel, email: valor, em: ctx.agora });
    await ctx.fs.del("pedidos/" + valor);
    await ctx.tg("editMessageText", {
      chat_id: chatId,
      message_id: q.message.message_id,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      text: "\u2705 <b>" + h(p.nome || valor) + "</b> liberado como <b>" + PAPEL_NOME[papel] + "</b>.\n" + h(valor) + (papel === "integrante" ? "\n\nConfira em Minha conta \u2192 Membros e acessos se o nome est\xE1 igual ao da escala." : "")
    });
    return aviso("Liberado como " + PAPEL_NOME[papel] + ".");
  }
  const editarMsg = (texto, teclado) => ctx.tg("editMessageText", { chat_id: chatId, message_id: q.message.message_id, text: texto, parse_mode: "HTML", disable_web_page_preview: true, reply_markup: teclado });
  if (acao === "rc" || acao === "ro") {
    const rasc = await ctx.fs.get("privado/rasc_" + chatId);
    if (!rasc || ctx.agora - (rasc.em || 0) > 24 * 3600 * 1e3) {
      await trocarBotoes(null);
      return aviso("Essa pr\xE9via expirou. Mande a lista de novo.", true);
    }
    const { cultos } = await cultosFuturos(ctx);
    if (acao === "ro") {
      await escolherCulto(ctx, chatId, meu, cultos, "", editarMsg);
      return aviso("");
    }
    const c = cultos.find((x) => x.id.startsWith(valor));
    if (!c) return aviso("Esse culto n\xE3o est\xE1 mais na lista.", true);
    if (!temPerm(meu, "escala") && !ehMeuNome(meu, c.lider)) return aviso("S\xF3 o l\xEDder de adora\xE7\xE3o desse culto ou o gestor do app publicam.", true);
    await ctx.fs.set("privado/rasc_" + chatId, { ...rasc, cid: c.id });
    await mostrarPrevia(ctx, chatId, c, editarMsg);
    return aviso("");
  }
  if (acao === "rx") {
    await ctx.fs.del("privado/rasc_" + chatId);
    await trocarBotoes(null);
    return aviso("Cancelado.");
  }
  if (acao === "rp") {
    const r = await ctx.fs.get("privado/rasc_" + chatId);
    if (!r || !String(r.cid).startsWith(valor) || ctx.agora - (r.em || 0) > 24 * 3600 * 1e3) {
      await trocarBotoes(null);
      return aviso("Essa pr\xE9via expirou. Mande a lista de novo.", true);
    }
    const c = await ctx.fs.get("cultos/" + r.cid);
    if (!c) return aviso("Esse culto n\xE3o existe mais.", true);
    if (!temPerm(meu, "escala") && !ehMeuNome(meu, c.lider)) return aviso("S\xF3 o l\xEDder de adora\xE7\xE3o do culto ou o gestor do app publicam.", true);
    const atual = await ctx.fs.get("repertorios/" + c.id);
    await ctx.fs.set("repertorios/" + c.id, {
      musicas: r.musicas,
      playlist: r.playlist || atual && atual.playlist || "",
      obs: r.obs || atual && atual.obs || "",
      data: c.data || "",
      titulo: tituloDe(c),
      lider: c.lider || "",
      atualizado: ctx.agora,
      por: meu.email
    });
    await ctx.fs.del("privado/rasc_" + chatId);
    await trocarBotoes({ inline_keyboard: [[{ text: "\u2705 Publicado \u2014 ver no app", url: ctx.app + "/#ver-" + c.id }]] });
    return aviso("Repert\xF3rio publicado \u2705");
  }
  return aviso("Bot\xE3o antigo. Tente de novo pelo comando.");
}

// robo/worker.mjs
var APP = "https://nvmusicrp.github.io";
var COMANDOS = [
  ["proximos", "Seus pr\xF3ximos cultos"],
  ["escala", "Pr\xF3ximos cultos com a banda"],
  ["repertorio", "Repert\xF3rio do pr\xF3ximo culto"],
  ["confirmar", "Confirmar presen\xE7a"],
  ["musica", "Procurar m\xFAsica no acervo"],
  ["avisos", "Hor\xE1rios e prazos"],
  ["soberep", "Publicar repert\xF3rio (cole o texto)"],
  ["pendentes", "Quem n\xE3o confirmou (l\xEDder/gestor do app)"],
  ["ajuda", "Tudo o que o rob\xF4 faz"],
  ["parar", "Deixar de receber avisos"]
];
async function segredo(token2) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("nvmusic:" + token2));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
}
function contexto(env) {
  if (!env.TELEGRAM_TOKEN || !env.FIREBASE_SERVICE_ACCOUNT) throw new Error("Faltam as vari\xE1veis TELEGRAM_TOKEN e/ou FIREBASE_SERVICE_ACCOUNT no Cloudflare.");
  return { fs: criarFirestore(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)), tg: criarTelegram(env.TELEGRAM_TOKEN), agora: Date.now(), app: APP, log: (...a) => console.log(...a) };
}
var pagina = (titulo, corpo, status = 200) => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + titulo + '</title><body style="font-family:system-ui;max-width:560px;margin:40px auto;padding:0 16px;line-height:1.5"><h1>' + titulo + "</h1>" + corpo + "</body>", { status, headers: { "content-type": "text/html; charset=utf-8" } });
var worker_default = {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (url.pathname === "/telegram" && req.method === "POST") {
        if (req.headers.get("x-telegram-bot-api-secret-token") !== await segredo(env.TELEGRAM_TOKEN)) return new Response("n\xE3o", { status: 401 });
        const u = await req.json();
        try {
          await tratarUpdate(u, contexto(env));
        } catch (e) {
          console.error("update falhou", e && e.stack || e);
        }
        return new Response("ok");
      }
      if (url.pathname === "/notificar") {
        const cors = { "access-control-allow-origin": APP, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" };
        if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
        if (req.method !== "POST") return new Response("use POST", { status: 405, headers: cors });
        let feitos = [];
        try {
          feitos = await processarFila(contexto(env), pessoas);
        } catch (e) {
          return new Response(JSON.stringify({ ok: false, erro: String(e.message || e) }), { status: 500, headers: { ...cors, "content-type": "application/json" } });
        }
        return new Response(JSON.stringify({ ok: true, feitos }), { headers: { ...cors, "content-type": "application/json" } });
      }
      if (url.pathname === "/configurar") {
        const ctx = contexto(env);
        const eu = await ctx.tg("getMe", {});
        if (!eu.ok) return pagina("\u274C Token do Telegram recusado", "<p>Confira a vari\xE1vel TELEGRAM_TOKEN.</p><pre>" + (eu.description || "") + "</pre>", 500);
        const wh = await ctx.tg("setWebhook", { url: url.origin + "/telegram", secret_token: await segredo(env.TELEGRAM_TOKEN), allowed_updates: ["message", "callback_query"], drop_pending_updates: false });
        await ctx.tg("setMyCommands", { commands: COMANDOS.map(([command, description]) => ({ command, description })) });
        let banco = "ok";
        try {
          await ctx.fs.set("config/telegram", { bot: eu.result.username, nome: eu.result.first_name || "", url: url.origin, em: Date.now() });
        } catch (e) {
          banco = String(e.message || e);
        }
        const ok = wh.ok && banco === "ok";
        return pagina(
          ok ? "\u2705 Rob\xF4 configurado" : "\u26A0\uFE0F Quase l\xE1",
          "<p>Rob\xF4: <b>@" + eu.result.username + "</b></p><p>Telegram (webhook): " + (wh.ok ? "\u2705" : "\u274C " + (wh.description || "")) + "</p><p>Firebase: " + (banco === "ok" ? "\u2705" : "\u274C " + banco.replace(/</g, "&lt;")) + "</p>" + (ok ? "<p>Pode fechar esta p\xE1gina. Agora os comandos respondem na hora.</p>" : "<p>Corrija o item com \u274C e abra esta p\xE1gina de novo.</p>"),
          ok ? 200 : 500
        );
      }
      return pagina("Rob\xF4 NV Music", '<p>No ar. Para configurar, abra <a href="/configurar">/configurar</a>.</p>');
    } catch (e) {
      return pagina("\u274C Erro", "<pre>" + String(e && e.message || e).replace(/</g, "&lt;") + "</pre>", 500);
    }
  },
  async scheduled(evento, env, ctx) {
    ctx.waitUntil(rodadaAvisos(contexto(env)).catch((e) => console.error("rodada falhou", e && e.stack || e)));
  }
};
export {
  worker_default as default
};
