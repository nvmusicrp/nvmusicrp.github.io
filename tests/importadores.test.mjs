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
