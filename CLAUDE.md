# Instruções para o Claude — app "Escala e Repertório"

Leia este arquivo inteiro antes de alterar o projeto. Ele descreve como o app é feito
e as regras para manter as atualizações seguras para quem já usa.

## O que é

App web (funciona no celular e no computador, pode ser instalado na tela inicial) do
ministério de louvor NV Music Jacarepaguá. Substitui o grupo de WhatsApp para:
escala mensal, repertório de cada culto, histórico por líder, acervo de músicas e avisos.

- Hospedagem: GitHub Pages em https://nvmusicrp.github.io (repositório nvmusicrp/nvmusicrp.github.io), arquivos estáticos, sem etapa de build.
- Firebase: projeto nvmusicrp.
- Banco e login: Firebase (Cloud Firestore + Authentication com Google), plano gratuito Spark.
- Sem `config.js` preenchido, o app abre em **modo demonstração** (banco `LocalDB`
  no localStorage, com a mesma interface do Firestore). Use isso para testar.

## Arquivos

| Arquivo | Função | Pode alterar? |
|---|---|---|
| `index.html` | Esqueleto da página, carrega Firebase e os scripts | Sim (mantenha a ordem dos scripts) |
| `styles.css` | Visual (tema claro/escuro por `light-dark()` e `data-theme`) | Sim |
| `app.js` | Telas, rotas (#hash), gravação, login, perfis, importação (telas), versão | Sim |
| `importadores.js` | Funções puras que leem PDF/planilha/texto. Testáveis no Node (`require`) | Sim |
| `config.js` | Chaves do Firebase e e-mail do dono **desta igreja** | **Nunca** sobrescreva |
| `firestore.rules` | Regras de segurança do banco (colar no console do Firebase) | Sim, e avise o usuário para republicar |
| `version.json` | Versão publicada; o app compara e mostra "Nova versão disponível" | Sim, a cada versão |
| `CHANGELOG.md` | Histórico de versões em português simples | Sim, a cada versão |
| (sem `dados-iniciais.*`) | A carga inicial com dados reais foi **removida do repositório e do histórico** (privacidade). Dados reais vivem só no Firestore; para restaurar use o backup JSON (Gestão > Importar dados > Backup). Nunca suba dados reais (nomes, escalas, PDFs) para o repositório público | — |
| `modelos/*.xlsx` | Planilhas modelo para o escalador, **só com nomes fictícios** (repositório público) | Se mudar colunas, mude o importador junto |
| `manifest.webmanifest`, `icones/` | Instalação como app | Raramente |
| `libs/pdfjs/` | pdf.js 6.2.108 (legacy) usado na importação do PDF. Teste o leitor com esta mesma versão | Só ao trocar a versão, e reteste |
| `robo/` | Robô do Telegram no Cloudflare Workers. Fontes: `worker.mjs` (entrada), `robo.mjs` (comandos, botões, rodada), `firestore.mjs` (REST + JWT). Usa `notificador/nucleo.mjs` e `importadores.js`. Gere `robo/worker.js` com `esbuild robo/worker.mjs --bundle --format=esm --platform=neutral --outfile=robo/worker.js` e faça commit: o Cloudflare (Workers Builds, conectado ao repositório com pasta raiz `robo`) publica sozinho a partir de `robo/wrangler.toml`. Se a conexão não existir, o usuário cola o worker.js no painel | Sim |
| `notificador/` | Robô do Telegram (Node, roda no GitHub Actions). `nucleo.mjs` = regras puras (testáveis), `executar.mjs` = uma rodada, `notificar.mjs` = entrada com firebase-admin | Sim. Se mudar campos de `cultos`/`repertorios`, confira o robô |
| `sw.js` | Service worker: guarda os arquivos do app para abrir sem internet (rede primeiro; `version.json` nunca em cache). Ao incluir arquivo novo no app, acrescente em `BASE` e suba `CACHE` | Sim |
| `tests/` | Testes com **dados fictícios** (`node tests/importadores.test.mjs`, `node tests/robo.test.mjs`). Nunca coloque nomes reais nem PDFs aqui: o repositório é público | Sim |
| `.github/workflows/testes.yml` | Roda os testes a cada envio | Raramente |

## Dados (Firestore)

| Coleção / doc | Conteúdo | Quem grava |
|---|---|---|
| `cultos/{id}` | `{tipo, extra, data:'AAAA-MM-DD', hora:'HH:MM', chegada, lider, escala:{Teclado, Guitarra, Violão, Baixo, Bateria, 'Vocal 1','Vocal 2','Vocal 3'}, ausencias?:{slug:{nome,funcoes[],em}}, atualizado}`. `ausencias` é gravado pelo robô quando alguém diz "não posso". id = `c{data}-{manha\|noite\|quarta\|slug-do-evento}` | escalador |
| `repertorios/{idDoCulto}` | `{musicas:[{nome,tom,link,obs?}], playlist, obs, data, titulo, lider, atualizado, por}` | integrante+ |
| `confirmacoes/{idCulto}__{slug-nome}` | `{culto, nome, status:'sim'\|'nao', em, por}` (sem status = sim) | integrante+ |
| `acervo/{m-slug-do-titulo}` | `{nome, artista, tom, categoria(classe), andamento, idade, tema, lideres:[], num, link, cifra, obs}` | escalador |
| `config/geral` | `{igreja, horarios[], prazos[], apoio[], recs[]}` (tela Avisos) | escalador |
| `config/acesso` | `{consultaAberta:bool}` | escalador |
| `config/nomes` | `{mesmos:{slug-do-nome:'Nome principal'}, funcoes:{slug:['Guitarra',…]}, naipes:{slug:['Tenor','Barítono']} (lista; texto antigo ainda é lido), pessoas:{slug:'Nome'} (incluídos pela Gestão antes de estar na escala), preenchidoEscala?, preenchidoVersao?, atualizado, por}` — nomes da escala que são a mesma pessoa e funções de cada um no ministério (sem precisar de cadastro); usado em Membros e Gestão | escalador |
| `membros/{email}` | `{nome, papel:'escalador'\|'integrante'\|'consulta', email, apelidos?:[], permissoes?:['escala'\|'musicas'\|'acessos'\|'avisos']}` — apelidos = outros nomes da pessoa na escala; permissoes = extras de um integrante (gestor tem todas; `pode(x)` no app, `perm(x)` nas regras, `N.temPerm` no robô) | escalador (ou "acessos", sem mexer em gestores nem permissões) |
| `pedidos/{email}` | pedido de acesso criado no primeiro login | a própria pessoa |
| `meta/app` | `{schema, versaoApp}` | escalador |
| `config/telegram` | `{bot, nome}` — nome do robô; o app só mostra "Conectar Telegram" quando existe | robô |
| `telegram/{email}` | `{chatId, nomeTelegram, usuario, conectado}` | robô (a pessoa pode apagar) |
| `telegramCodigos/{codigo}` | `{email, nome, criado}` — código do link t.me/robo?start=codigo | a própria pessoa |
| `fotos/{slug-do-nome}` | `{nome, img, por, em}` — img = data URL JPEG 320×320 (~20–40 KB); sem Firebase Storage (exige plano pago) | escalador ou a própria pessoa |
| `privado/telegram` | o que o robô já avisou (sem regra: só o robô acessa) | robô |

Telegram: os segredos `TELEGRAM_TOKEN` e `FIREBASE_SERVICE_ACCOUNT` ficam **só** nas variáveis secretas do Cloudflare (e, se usado, nos Secrets do GitHub). O workflow `telegram.yml` foi removido (o robô roda só no Cloudflare; webhook e getUpdates não convivem). Nunca coloque token ou chave em arquivo do repositório nem no app.

Perfis: no banco `papel` é `'escalador' | 'integrante' | 'consulta'`; na tela o `escalador` aparece como **"Gestor do App"** (`PAPEIS` em app.js, `PAPEL_NOME` no robô). Não renomeie o valor gravado.

Tipos de culto: `Dom Manhã`, `Dom Noite`, `Quarta`, `Especial` (o nome do evento fica em `extra`).
Na escala, `''` = ainda não definido; `'-'` = a função não terá ninguém.
Tons em cifra americana (C, C#, Db… Am). Nomes de pessoas em caixa mista ("Maria Souza").

## Regras para cada atualização

1. **Versão**: suba `APP_VERSION` no topo de `app.js`, a mesma versão em `version.json`
   e nos `?v=` de `index.html` (styles, importadores, app). Registre em `NOVIDADES`
   (app.js) e em `CHANGELOG.md`. Use x.y.z: z = correção, y = recurso novo, x = mudança grande.
2. **Estrutura dos dados**: se mudar o formato de algum documento, incremente
   `SCHEMA_VERSION` e escreva `MIGRACOES[n]` em app.js, que recebe o estado e devolve
   `[{path, data}]`. O escalador roda pela tela Minha conta > Versão e manutenção.
   Nunca apague campos que versões antigas ainda leem sem migrar.
3. **Coleção nova**: inclua regra em `firestore.rules` e diga ao usuário para colar e publicar
   as regras de novo no console do Firebase.
4. **Segurança**: todo valor vindo do banco ou de arquivos vai para a tela com `esc()`;
   links só se começarem com `https://` (`safeUrl`). Não use `innerHTML` com dados crus.
5. **Não quebre o que existe**: rotas (#agenda, #mes, #musicas, #lideres, #historico,
   #avisos, #conta, #membros, #importar-escala|musicas|legado|backup, #sistema, #ver-ID,
   #rep-ID, #escala-ID, #lider-SLUG, #musica-ID, #equipe, #pessoa-SLUG, #gestao, #gestao-SLUG, #gestao-novo). A aba "Membros" é `#equipe` (todos; `#lideres` abre ela filtrada em Líderes); a aba "Gestão" é `#gestao` (só escalador; `#membros` abre a mesma tela) podem estar salvas como atalho.
6. **Importadores**: mantenha as funções puras em `importadores.js`. Ao mudar, rode os testes
   abaixo com os arquivos de exemplo.
7. **Texto da interface** em português do Brasil, frases curtas, sem jargão.
8. Não altere `config.js`. Se precisar de configuração nova, leia com valor padrão
   (`CFG.algo || padrao`) e explique ao usuário o que acrescentar.

## Leituras do banco (plano gratuito)

- O app escuta ao vivo só os últimos 60 dias (`CORTE_DIAS`) de cultos, repertórios e confirmações.
  O que é mais antigo é lido uma vez por `carregarHistorico()` quando a tela precisa (`precisaHist`)
  e fica no cache do Firestore por 7 dias. O acervo é lido sob demanda (`carregarAcervo`), exceto
  para o escalador. Não crie listeners novos sem filtro de data.
- `index.html` tem CSP: nada de `onclick`/`onerror` inline nem script de outro domínio sem incluir na política.

## Robô: tarefas automáticas

- Toda segunda ≥ 9h (numa rodada sem envios): backup JSON para os escaladores ligados (`/backup` pede na hora).
- Todo dia ≥ 3h: limpeza só de sobras técnicas (telegramCodigos > 2 dias, notificacoes feitas > 60 dias,
  privado/rasc_* > 1 dia). **Nunca apague histórico** (cultos, repertórios, confirmações, acervo, fotos).
- Botões gravam no estado só o trecho do culto (`fs.setCampo`); a rodada preserva esses trechos.

## Como testar

```bash
# servidor local (modo demonstração, sem Firebase)
python3 -m http.server 8000
# abra http://localhost:8000/#sistema > "Carregar dados iniciais" > Restaurar
# em Minha conta, "Simular perfil" troca entre escalador / integrante / consulta

# importadores no Node
node -e "const I=require('./importadores.js'); console.log(I.lerWhatsApp('*Repertório Dom Noite*\n29-NOV-26\n1. Escape - B'))"
```

Checklist antes de entregar: `node --check app.js importadores.js`; `node tests/importadores.test.mjs && node tests/robo.test.mjs` (depois de gerar `robo/worker.js`); telas em 390 px de
largura no claro e no escuro sem rolagem lateral; importar o PDF da escala e as três
planilhas modelo; perfis integrante e consulta sem acesso às áreas do escalador.

## Como entregar a atualização

- Se o repositório GitHub estiver conectado: faça commit na branch principal com a
  mensagem "vX.Y.Z: resumo". O GitHub Pages publica sozinho em ~1 minuto e o app
  avisa os usuários.
- Se não: entregue os arquivos alterados (nunca o config.js) e explique em 2–3 passos
  como subir pelo site do GitHub (Add file > Upload files > Commit).
