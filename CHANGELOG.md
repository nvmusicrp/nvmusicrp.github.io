# Histórico de versões

## 2.1.2 — 30/11/2026
- pdf.js (6.2.108, versão legacy) passa a ficar no próprio repositório, em libs/pdfjs/,
  em vez de vir do jsdelivr (3.11). O leitor da escala foi testado nessa versão.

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
