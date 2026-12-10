// Testes dos leitores de arquivos (importadores.js) com dados fictícios.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const I = createRequire(import.meta.url)('../importadores.js');

// nomes e ids
assert.equal(I.nomeProprio('MARIA DA SILVA'), 'Maria da Silva');
assert.equal(I.nomeProprio('João Pedro'), 'João Pedro');
assert.equal(I.nomeProprio('–'), '-');
assert.equal(I.slug('André Souza'), 'andre-souza');
assert.equal(I.idCulto('2026-12-06', 'Dom Noite'), 'c2026-12-06-noite');
assert.equal(I.idCulto('2026-12-24', 'Especial', 'Culto de Natal'), 'c2026-12-24-culto-de-natal');

// repertório colado do WhatsApp
const w = I.lerWhatsApp('*Repertório Dom Noite*\n29-NOV-26\n1. Canção Um - B\n2. Canção Dois - Am\nhttps://youtube.com/playlist?list=EXEMPLO');
assert.equal(w.length, 1);
assert.equal(w[0].data, '2026-11-29'); assert.equal(w[0].tipo, 'Dom Noite');
assert.deepEqual(w[0].musicas.map(m => m.nome + '/' + m.tom), ['Canção Um/B', 'Canção Dois/Am']);
assert.match(w[0].playlist, /^https:\/\/youtube/);

// repertório como o líder manda no WhatsApp (marcadores, [tom], seção, recado, "amanhã")
{ const r = I.lerWhatsApp('Olá!\nSegue o repertório de amanhã:\n* Canção Um [ E ]\n* \u2060Canção Dois [ Am ]\n🤍 *Oferta ( instrumental )*\n* Canção Três (D)\n🎧 *Playlist:*\nhttps://youtube.com/playlist?list=X\n( Passagem de som às 19:00h )')[0];
  assert.equal(r.relativo, 1);
  assert.deepEqual(r.musicas.map(m => m.nome + '/' + m.tom), ['Canção Um/E', 'Canção Dois/Am', 'Canção Três/D']);
  assert.equal(r.musicas[2].obs, 'Oferta (instrumental)'); assert.match(r.obs, /Passagem de som às 19:00h/); assert.match(r.playlist, /list=X/);
  assert.equal(I.lerMusicasDeLinha('*Negrito*'), null); }

// colado no Telegram: sem marcador, artista entre parênteses, data na linha do título
{ const r = I.lerWhatsApp('Repertório – Culto Noite – 13-dez-26\n⌚ Passagem de Som\n❗ 16:45h\nCanção Um (Banda X) – C\nCanção Dois (Banda Y) + Canção Três (Banda Z) – E\nFaremos só o refrão.\nCanção Quatro (Banda W) – D#\nhttps://youtube.com/playlist?list=Q')[0];
  assert.equal(r.tipo, 'Dom Noite'); assert.equal(r.data, '2026-12-13'); assert.ok(r.dataExplicita);
  assert.deepEqual(r.musicas.map(m => m.tom), ['C', 'E', 'D#']); assert.equal(r.musicas[0].nome, 'Canção Um (Banda X)');
  assert.match(r.obs, /Passagem de Som/); assert.match(r.obs, /refrão/); }

// escala em texto (como sai do PDF)
const e = I.lerEscalaLinhas(['Domingo Noite – 06 de Dezembro', 'Teclado: CAIO MENDES', 'Baixo: Laura Pires', 'Bateria: –'], { ano: 2026 });
assert.ok(e.cultos.length >= 1, JSON.stringify(e));

// escala por planilha
const p = I.lerEscalaPlanilha([
  ['Data', 'Culto', 'Hora', 'Líder', 'Teclado', 'Baixo', 'Vocal 1'],
  ['06/12/2026', 'Dom Noite', '18:30', 'André Souza', 'Caio Mendes', '-', 'Laura Pires'],
], { ano: 2026 });
assert.equal(p.cultos.length, 1, JSON.stringify(p));
const c = p.cultos[0];
assert.equal(c.data, '2026-12-06'); assert.equal(c.lider, 'André Souza');
assert.equal(c.escala.Teclado, 'Caio Mendes'); assert.equal(c.escala.Baixo, '-');

// acervo
const a = I.lerAcervo([['Música', 'Artista', 'Tom'], ['Canção Um', 'Grupo Exemplo', 'G'], ['', '', '']]);
assert.equal(a.musicas.length, 1); assert.equal(a.musicas[0].tom, 'G');

console.log('importadores: todos os testes passaram');
