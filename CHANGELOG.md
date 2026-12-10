# Histórico de versões

## App 2.17.5 + Robô 3.10.4 — 10/12/2026
- Leitor de repertório: linha sem número com o artista entre parênteses ("Nome (Artista) – C",
  "A (X) + B (Y) – E") e data dentro da linha do título ("Repertório – Culto Noite – 13-dez-26", "13/12").

## App 2.17.4 — 08/12/2026
- Todos os `.btn` seguem o formato do seletor da Gestão: 36px de altura, cantos de 10px, texto 14px
  (antes 44px e formato de pílula). Chips de filtro e o seletor não mudaram.

## App 2.17.3 — 08/12/2026
- Gestão: sem emojis; "Funções no culto / Acesso ao app" virou um seletor de duas partes (`.seg`) com a opção
  não escolhida bem visível no tema escuro; "+ Novo membro" como botão normal à direita.

## App 2.17.2 — 08/12/2026
- Gestão: "Permissões no app" → **🔑 Acesso ao app** (botão, título e bloco na página da pessoa);
  "🎵 Funções no culto" com ícone. Mantidas separadas: funções = o que faz no culto (edição em lote);
  acesso = perfil, permissões extras e Telegram.

## App 2.17.1 — 08/12/2026
- Gestão (Funções no culto e Permissões no app): a lista começa recolhida. Aparece ao buscar um nome
  (só quem bate com a busca) ou ao marcar "Mostrar todos" (`gsTodos`). Pedidos de acesso continuam sempre à vista.
- Funções no culto: a foto de cada pessoa aparece na lista e, tocando nela (📷), troca a foto ali mesmo.
- Foto encontrada por qualquer nome da pessoa (cadastro, apelidos, nomes juntados) — `fotoDe()`.

## App 2.17.0 — 08/12/2026
- Aba **Líderes** saiu do menu (6 abas): `#lideres` abre Membros já filtrado em Líderes; a página de cada
  líder (`#lider-SLUG`, repertórios e tons) continua, pelo botão na página da pessoa, e volta para Membros.
- Gestão > Permissões no app: saiu o formulário "Adicionar pessoa" (repetia o "+ Novo membro").
  Cadastros sem nome ganham um campo para escrever o nome e OK.

## App 2.16.1 — 08/12/2026
- Gestão > Funções no culto: "+ Novo membro" vira um botão do tamanho das abas, na mesma linha;
  OK numa coluna à direita (alinhado em todas as linhas); sem "N× na escala" nem contagem nos instrumentos.

## App 2.16.0 — 08/12/2026
- Gestão > **+ Novo membro** (#gestao-novo): nome, funções no culto (Líder de adoração, Vocal com naipes,
  Instrumentista com instrumentos) e, opcional, e-mail + perfil (cria `membros/{email}` já liberado).
  O nome fica em `config/nomes.pessoas[slug]`, para aparecer em Membros e na Gestão antes de entrar na escala.

## App 2.15.6 — 08/12/2026
- Gestão > Funções no culto: botão **OK** em cada pessoa salva só ela (aviso "Salvo!"); o botão geral
  virou **"Salvar alterações"**, parado acima de "Incluir outra pessoa" (antes flutuava). Marcações não
  salvas das outras pessoas continuam na tela depois de um OK (`gsPend`).

## App 2.15.5 + Robô 3.10.3 — 08/12/2026
- Robô (/soberep): quando o texto diz o tipo ("domingo de manhã", "noite", "quarta"), o culto escolhido é
  sempre desse tipo — antes, se não achasse, podia cair num culto em que o gestor é líder.
- App: "Remover repertório" no editor (gestor ou líder do culto), com confirmação em dois toques.

## App 2.15.4 + Robô 3.10.2 — 08/12/2026
- Ao colar no Telegram, a numeração "1)" e o negrito somem. O leitor agora aceita música sem número nem
  marcador ("Nome: G", "Nome - Am", "Nome [E]", "Nome: G com VS"), ignorando rótulos como "Tom:", "Culto:",
  "Líder:" e linhas com números depois do tom (ex.: horários).

## App 2.15.3 + Robô 3.10.1 — 08/12/2026
- Leitor de repertório: "1) Nome: *G* com VS" (tom em negrito, texto depois do tom vira obs da música);
  link da playlist antes da frase do repertório; frase de tema e recados (inclusive antes das músicas)
  viram obs; despedidas ("Até lá!") ignoradas; menções do WhatsApp limpas; uma 2ª linha que só cita
  "repertório" não abre outro repertório.
- Robô: "repertório de domingo de manhã" sem data → próximo culto desse tipo.

## App 2.15.2 + Robô 3.10 — 08/12/2026
- Robô: **/soberep** + a mensagem do WhatsApp publica o repertório. Mostra a prévia com 📅 data e culto
  para conferir; "Outro culto" troca; se não achar o culto (ex.: "amanhã" sem culto), pergunta com botões
  os próximos cultos em que a pessoa pode publicar. Colar a lista sem comando continua funcionando.
- Leitor de repertório (`lerWhatsApp`/`lerMusicasDeLinha`): marcadores `*`, `•`, `-`; tom entre `[ ]`
  ou `( )`; caracteres invisíveis do WhatsApp; "repertório de hoje/amanhã" (`relativo`); títulos de seção
  em negrito ("🤍 *Oferta (instrumental)*") viram `obs` da música seguinte; recados depois das músicas
  ("Passagem de som às 19h") viram `obs` do repertório. O app mostra o `obs` de cada música.

## Robô 3.9 — 07/12/2026
- Comando /conectados (gestor e "Gerenciar acessos"): lista quem já conectou o Telegram e quem ainda não.
- Quando alguém conecta o Telegram (/start com o código do app), os gestores e quem tem "Gerenciar
  acessos" recebem: "📲 Fulano conectou o Telegram e já recebe os avisos". Ao usar /parar: "🔕 … desligou".
- (Já existia) Primeiro acesso ao app cria um pedido, e os mesmos recebem o aviso com os botões
  Integrante / Consulta / Recusar.

## App 2.15.1 — 07/12/2026
- Gestão > Permissões no app: cada pessoa mostra "Telegram ✓" ou "sem Telegram", e um resumo de quantas
  já conectaram. Na página da pessoa: "Telegram conectado" ou "não conectado" com a instrução.

## App 2.15.0 — 05/12/2026
- Funções no culto: a lista de cada função (Vocal, Instrumentista, Líder) mostra só quem tem aquela
  função, já marcado conforme a escala; vocalistas com os naipes, instrumentistas com os instrumentos.
  Quem não tem a função fica em "Incluir outra pessoa" (fechado).
- A conferência com a escala roda toda vez que o gestor abre o app (uma vez por sessão, com a escala
  completa carregada), e não mais uma vez só: acrescenta grupo vazio e tira o Vocal de quem só toca.

## App 2.14.4 — 05/12/2026
- Correção: o preenchimento automático podia rodar antes da escala recente chegar do servidor (com a
  lista pela metade), não mudar nada e marcar como feito. Agora espera a escala completa
  (`cRecServidor` + histórico) e roda de novo (`preenchidoVersao: 4`): instrumentistas marcados como
  Vocal sem nunca ter cantado saem do Vocal e ficam com os instrumentos que tocaram.

## App 2.14.3 — 05/12/2026
- Correção: o GitHub Pages manda o navegador guardar os arquivos por 10 minutos, e o app às vezes
  continuava na versão antiga mesmo depois de "Atualizar". Agora o service worker sempre confere com o
  servidor (`cache: 'no-cache'`, CACHE `nvmusic-app-2`) e o botão Atualizar limpa a cópia guardada.

## App 2.14.2 — 05/12/2026
- Hoje ninguém é vocal e instrumentista ao mesmo tempo. Se alguém ficou marcado nos dois e a escala
  só mostra um deles, o app deixa só o da escala (e tira o naipe de quem não canta). Roda sozinho uma
  vez (`preenchidoVersao: 3`) e também no botão "Completar pela escala".

## App 2.14.1 — 05/12/2026
- "Completar pela escala" agora completa por grupo: quem tinha função marcada (ex.: só Vocal) mas já
  tocou na escala ganha os instrumentos que tocou (e vice-versa). Só acrescenta em grupo vazio; não
  troca o que o gestor marcou dentro do grupo. Roda sozinho mais uma vez (`preenchidoVersao: 2`).

## App 2.14.0 — 05/12/2026
- Funções no culto completadas pela escala (todo o histórico): Vocal 1/2/3 → Vocal; Teclado, Guitarra,
  Violão, Baixo, Bateria → Instrumentista com esses instrumentos; líder → Líder de adoração.
  Roda sozinho uma vez quando o gestor abre o app (marca `config/nomes.preenchidoEscala`) e só
  completa quem ainda não tem função; o que o gestor marcou não muda. Botão "Completar pela escala"
  em Gestão > Funções no culto para rodar de novo (ex.: depois de importar uma escala nova).

## App 2.13.1 — 05/12/2026
- Gestão > Funções no culto: as opções de naipe só aparecem para quem está marcado como Vocal, e as
  de instrumento só para quem está marcado como Instrumentista (antes apareciam para todos).
  Quem já tem a função vem primeiro na lista.

## App 2.13.0 — 05/12/2026
- Funções no culto agrupadas em **Líder de adoração**, **Vocal** e **Instrumentista**.
- Instrumentista: escolhe um ou mais instrumentos (Teclado, Guitarra, Violão, Baixo, Bateria), com
  quantas vezes já tocou cada um na escala. Vocal: um ou mais naipes (Soprano, Contralto, Tenor, Barítono).
- `config/nomes.naipes[slug]` passa a ser lista; o app ainda lê o formato antigo (texto) sem migração.
  Os instrumentos continuam gravados em `config/nomes.funcoes[slug]` (os filtros da aba Membros seguem iguais).

## App 2.12.0 + Robô 3.8 — 03/12/2026
- Permissões no app combináveis: além do perfil (Gestor do App / Integrante / Consulta), o gestor marca
  para um integrante quantas permissões extras quiser: **Montar a escala**, **Gerenciar músicas**,
  **Gerenciar acessos**, **Editar avisos** (`membros/{email}.permissoes[]`). O Gestor do App tem todas.
- Quem tem "Gerenciar acessos" cuida de integrantes e consultas, funções no culto e fotos, mas não
  cria/muda gestores nem dá permissões extras. Versão e manutenção e restaurar backup: só gestor.
- Funções no culto continuam independentes: a pessoa pode ter várias, e em cada culto vale o que a
  escala diz (o líder de adoração de um culto pode ser vocal ou músico em outro).
- Robô: /trocar, lembretes, cobrança e repertório de qualquer culto para quem tem "escala"; comunicado
  geral para "avisos"; pedidos de acesso para "acessos".
- **firestore.rules mudou: colar e publicar de novo no Firebase.**

## App 2.11.0 — 03/12/2026
- Gestão separada em duas partes: **Funções no culto** (o que a pessoa faz no louvor) e
  **Permissões no app** (Gestor do App / Integrante / Consulta, pedidos, adicionar pessoa, consulta aberta).
- Funções no culto: combo para escolher a função e lista de todos com caixinhas para marcar várias
  pessoas de uma vez; em Vocal, combo de naipe ao lado. Botão Salvar fica fixo na tela.
- Página da pessoa na Gestão com os blocos "Funções no culto" e "Permissões no app".

## App 2.10.3 — 03/12/2026
- Funções no ministério: só as definidas pelo gestor na Gestão (`config/nomes.funcoes`). Saiu o
  "(pela escala)" e o preenchimento automático pela escala; quem não tem função definida aparece
  como "função não definida". A contagem de vezes na escala continua como informação no editor.

## App 2.10.2 — 02/12/2026
- Planilhas modelo (`modelos/*.xlsx`) com nomes fictícios no lugar dos nomes reais da equipe.
- Histórico do repositório reescrito para tirar `dados-iniciais.*` e as versões antigas das planilhas
  com nomes reais. Todas as versões (commits) foram mantidas, com as mesmas datas e mensagens.

## App 2.10.1 + Robô 3.7.1 — 02/12/2026
- O perfil "Escalador" aparece como **"Gestor do App"** em todos os textos do app e do robô.
  O valor gravado no banco continua `papel:'escalador'` (as regras e versões antigas dependem dele).

## App 2.10.0 — 02/12/2026
- Gestão > pessoa: ao marcar Vocal aparece "Naipe vocal" (Soprano, Contralto, Tenor, Barítono ou não
  definido). Gravado em `config/nomes.naipes`. Membros e Gestão mostram "Vocal (Tenor)".

## App 2.9.1 — 02/12/2026
- O bloco "Administração" saiu de Minha conta: "Importar dados" e "Versão e manutenção" ficam no alto
  da aba Gestão (que passa a se chamar só "Gestão"). As telas de importação e manutenção voltam para Gestão.

## App 2.9.0 — 02/12/2026
- Aba **Gestão** (#gestao, só escalador), no lugar de "Membros e acessos" (#membros abre a mesma tela).
  Lista todas as pessoas (escala + cadastros) com funções e perfil; pedidos de acesso; adicionar pessoa;
  consulta aberta.
- Página #gestao-SLUG: **Funções no ministério** (Líder de adoração, Vocal, Teclado, Guitarra, Violão,
  Baixo, Bateria — gravadas em `config/nomes.funcoes`, valem também para quem não tem e-mail) e
  **Perfil no app** (Escalador / Integrante / Consulta, com e-mail e apelidos). Quem não tem acesso
  ganha acesso informando o e-mail. O escalador não consegue rebaixar o próprio perfil.
- Aba Membros usa as funções definidas na Gestão; se não houver, mostra as da escala.

## App 2.8.0 — 02/12/2026
- Membros > página da pessoa (só escalador): "Mesma pessoa com outro nome na escala?" junta dois
  nomes (ex.: "Zé" e "José Silva") sem e-mail e sem alterar a escala. Grava em `config/nomes`
  (`{mesmos:{slug-do-nome: 'Nome principal'}}`). "✕" separa de novo. As regras atuais já cobrem `config`.

## App 2.7.1 — 02/12/2026
- Repertório: o botão "Publicar/Editar repertório" aparece só para o escalador e para o líder de
  adoração daquele culto (pelo nome do cadastro ou apelido).
- firestore.rules: repertório só escalador ou líder de adoração do culto; confirmações só o escalador
  ou a própria pessoa (nome ou apelido, sem diferença de maiúsculas). **Colar e publicar no console.**

## App 2.7.0 — 02/12/2026
- Músicas: "+ Adicionar música" e "Importar planilha" sobem para o alto da tela (escalador).
- Botão "↑ Voltar ao início" no fim de qualquer tela comprida (mais de ~2 telas de altura):
  Músicas, Membros, Histórico, Líderes, página do líder, Membros e acessos etc. (`botaoTopo()` em app.js).

## App 2.6.1 — 02/12/2026
- Membros: a lista não mostra mais a data da próxima escala (a lista é das pessoas, não dos cultos).
- Escala do mês: saiu o quadro "Quantas vezes cada um foi escalado". A contagem agora fica na página
  de cada pessoa, em "Vezes escalado por mês" (conta cultos, não funções).

## App 2.6.0 — 02/12/2026
- Aba **Membros** (#equipe), para todos os perfis: lista todo mundo que aparece na escala (e os
  cadastrados, para o escalador), com foto, funções e a data da próxima escala. Busca por nome e
  filtros por função (Líderes, Vocal, Teclado, Guitarra, Violão, Baixo, Bateria).
- Página da pessoa (#pessoa-SLUG): funções com quantas vezes, cultos servidos, próximas escalas,
  últimos cultos e atalho para o histórico de líder de adoração. Apelidos juntam os nomes.
- "Membros e acessos" (#membros) continua sendo a área do escalador.

## App 2.5.0 + Robô 3.7 — 01/12/2026
- Menos leituras do Firestore: o app escuta só os últimos 60 dias de cultos, repertórios e confirmações.
  O histórico mais antigo é lido uma vez, quando se abre Histórico/Líderes/Mês etc., e fica guardado
  no aparelho por 7 dias. O acervo só é lido em Músicas (escalador continua escutando ao vivo),
  com botão "Atualizar lista". Abrir o app caiu de ~414 para ~36 leituras (integrante).
- Backup do app (Minha conta) lê tudo do servidor na hora, inclusive o histórico.
- Funciona sem internet: sw.js guarda os arquivos do app (rede primeiro, cópia se cair).
- Apelidos: membros/{email}.apelidos[] — outros nomes da pessoa na escala (ex.: "Zé Silva" e "José Silva").
  O app e o robô reconhecem todos. "Quem sou eu" manual some para quem tem cadastro.
- Minha conta em blocos ("Meu perfil", "Sobre o app"); aviso de nova versão não cobre mais o título.
- Fotos: só mostra imagem em data URL JPEG/PNG/WebP.
- Política de segurança de conteúdo (CSP) no index.html.
- Robô: "não posso"/"mudei de ideia" grava só o trecho do culto em privado/telegram (sem atropelar a
  rodada); a rodada preserva esses trechos ao salvar.
- Robô: toda segunda às 9h manda o backup completo (JSON, mesmo formato do app) para os escaladores
  ligados ao Telegram; comando /backup para pedir na hora.
- Robô: limpeza diária só de sobras técnicas (códigos de ligação com mais de 2 dias, pedidos de aviso
  já feitos há mais de 60 dias, rascunhos de repertório com mais de 1 dia). Histórico nunca é apagado.
- Testes no repositório (tests/, dados fictícios) rodando no GitHub Actions; o workflow antigo
  telegram.yml foi removido (o robô roda no Cloudflare).

## Robô — publicação automática (01/12/2026)
- robo/wrangler.toml: com o Worker conectado ao GitHub (Settings > Builds, pasta raiz `robo`),
  cada envio ao repositório publica o robô sozinho, com o agendamento de 5 minutos.

## App 2.4.0 + Robô 3.6 — 01/12/2026
- "Não posso" (app ou Telegram) tira o nome da escala: o robô deixa a função vaga e anota em
  cultos/{id}.ausencias {slug: {nome, funcoes[], em}}. O app mostra "vaga · Fulano não pode".
- "Mudei de ideia" (botão no app ou no Telegram) devolve a pessoa às funções que continuam vagas;
  se alguém já ocupou, o recibo avisa.
- Recibo vai também para o Telegram da pessoa ligado por outra conta com o mesmo nome.
- O robô atualiza o que já "viu" (privado/telegram) para a rodada não repetir esses avisos.

## App 2.3.2 — 01/12/2026
- Minha conta: o cartão "Sua foto" saiu; Trocar foto e Remover ficam no cartão do perfil, ao lado de Sair,
  e o avatar do perfil também abre a troca de foto.

## Robô 3.5 — 01/12/2026
- Recibo para quem registra ausência (app ou Telegram) e para quem confirma pelo app: dia, horário,
  função e quem foi avisado, com botão para mudar de ideia.

## App 2.3.1 — 01/12/2026
- Membros e acessos: seção "Na escala, sem cadastro" para o escalador colocar a foto de quem ainda não
  tem e-mail cadastrado. Página do líder de adoração: avatar com 📷 para o escalador.

## App 2.3.0 — 01/12/2026
- Foto de perfil: coleção "fotos" (id = slug do nome, campos nome, img em data URL JPEG 320×320, por, em).
  A pessoa troca a própria em Minha conta; o escalador troca a de qualquer membro tocando no avatar em
  Membros e acessos. av() mostra a foto em todo o app. Regras novas para "fotos" (limite de 300 KB).

## App 2.2.2 + Robô 3.4 — 01/12/2026
- Confirmar presença (app ou Telegram) avisa o líder de adoração e os escaladores; quem tinha dito
  "não posso" e confirma avisa também a banda ("agora vai poder"). App manda tipo "confirmou" com "antes".
- Avisos (horários, prazos, apoio, recomendações) editados no app ou importados do PDF viram comunicado
  para todos no Telegram, depois de ficarem iguais por duas rodadas (até ~10 min).

## App 2.2.1 + Robô 3.3 — 01/12/2026
- Confirmação passa a ter estado: status "sim" ou "nao" (documento sem status = sim, como antes).
- App: botão "Não posso" (toque duplo) no culto e na Agenda; o culto mostra "✗ não pode" ao lado do nome.
- "Não posso" (no app ou no Telegram) avisa pelo Telegram os escaladores, o líder de adoração e os
  demais escalados do culto. /pendentes mostra quem não pode; Cobrar não incomoda quem já avisou.

## Robô 3.2 — 01/12/2026
- Repertório publicado também vai para todos os escaladores e para quem é líder de adoração
  em algum culto futuro (além da banda do culto e do perfil Consulta). O autor não recebe.

## App 2.2.0 + Robô 3.1 — 01/12/2026
- App: no culto, para o escalador e para o líder daquele culto, cartão "Avisar pelo Telegram"
  com Escala, Repertório, Lembrete, Cobrar confirmação e Mensagem (toque duplo para enviar).
  Em Avisos, o escalador manda um comunicado para todos.
- O app grava o pedido em "notificacoes" e chama o robô (/notificar) para enviar na hora;
  se o robô não responder, o cron envia em até 5 minutos. Regras: coleção notificacoes.
- Robô: /aviso, /lembrar, /pendentes (botão Cobrar) para escalador e líder do culto;
  /aviso para todos e /trocar só para escalador. /configurar grava a URL do robô.

## Robô 3.0 — 01/12/2026 (Cloudflare Workers)
- O robô do Telegram passa a rodar no Cloudflare Workers (grátis): responde na hora (webhook)
  e verifica os avisos a cada 5 minutos (cron). O workflow do GitHub deve ficar desativado.
- Comandos: /proximos, /escala, /repertorio, /confirmar, /musica, /avisos, /ajuda, /parar,
  /teste e /rodar (escalador: roda os avisos na hora).
- Botões: ✅ Confirmo / ❌ Não posso nos avisos de escala e da véspera ("não posso" avisa os
  escaladores); 🎸 Integrante / 👀 Consulta / 🚫 Recusar no pedido de acesso.
- Líder publica o repertório mandando a lista no formato do WhatsApp; prévia + botão Publicar.
- Fila: se uma rodada tiver mais de 35 mensagens, o resto vai na rodada seguinte.

## 2.1.2 — 30/11/2026
- pdf.js (6.2.108, versão legacy) passa a ficar no próprio repositório, em libs/pdfjs/,
  em vez de vir do jsdelivr (3.11). O leitor da escala foi testado nessa versão.
- Robô do Telegram: comando /teste (exemplos de cada aviso com os próximos cultos) e opção
  "sem_espera" ao rodar à mão em Actions (avisa sem esperar os 10 minutos).

## 2.1.1 — 30/11/2026
- Importar escala em PDF: aceita cabeçalhos com "DE" ("QUARTA-FEIRA – 02 DE DEZEMBRO"),
  "XX" como função sem gente do ministério, "LÍDER –" vazio, linha de destaque logo abaixo
  do cabeçalho (ex.: "MUSICAL DE NATAL NV KIDS", "ESPECIAL – BANDA ...") e nomes desenhados
  um pouco acima do rótulo pelo Word. Seção "ENVIO DO REPERTÓRIO" e marcador ● nos avisos.

## 2.1.0 — 26/11/2026
- Avisos no Telegram por um robô que roda grátis no GitHub Actions a cada 15 minutos
  (pasta notificador/ e .github/workflows/telegram.yml).
- Avisa: quem entrou, mudou ou saiu da escala; repertório publicado ou atualizado
  (para quem está no culto e para o perfil Consulta); lembrete às 18h da véspera;
  pedidos de acesso para o escalador.
- Minha conta: botão "Conectar Telegram" / "Desconectar". Membros: quem está no Telegram.
- Regras do Firestore: coleções telegram e telegramCodigos.

## 2.0.1 e 2.0.2 — 26/11/2026
- Nova tela de entrada com a foto do ministério; texto "Ministério de Música".

## 2.0.0 — 26/11/2026
- Login com conta Google e três perfis: escalador, integrante e consulta.
- Tela "Membros e acessos": pedidos de acesso, perfis e opção de consulta aberta.
- Importar escala do PDF no formato atual ou da planilha modelo (com prévia).
- Importar acervo de músicas de planilha (colunas da relação da igreja, com "x" por líder).
- Carga inicial do histórico antigo: conversa exportada do WhatsApp ou planilha de repertórios.
- Backup completo em arquivo e restauração.
- Aviso automático de versão nova; controle de versão da estrutura dos dados.
- Botão de tema claro, escuro ou automático.
- Carga inicial automática (dados-iniciais.js): soma ao banco só o que ainda não existe, nunca sobrescreve.
- Carga inicial inclui 39 repertórios do grupo (jun–nov/2026) e 38 cultos desse período.

## 1.x — protótipo (claude.ai)
- Agenda, escala do mês, repertório com tons e transposição, histórico por líder,
  acervo de 316 músicas, avisos e visual em cartões.
