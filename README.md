# Escala e Repertório — NV Music Jacarepaguá

App para celular e computador que substitui o grupo de WhatsApp: escala do mês, repertório
de cada culto com os tons, histórico por líder, acervo de músicas e avisos do ministério.
Custo: **R$ 0** (GitHub Pages + plano gratuito do Firebase).

---

## 1. Instalação (uma vez, cerca de 20 minutos)

Você vai precisar de uma conta Google (a de quem monta a escala).

### A. Firebase (login e banco de dados)
1. Entre em **console.firebase.google.com** com a conta do ministério e clique em **Criar projeto** com o nome `nvmusicrp`.
   Pode desligar o Google Analytics.
2. Menu **Criação > Authentication > Vamos começar > Google > Ativar**, escolha o e-mail de suporte e salve.
3. Menu **Criação > Firestore Database > Criar banco de dados**:
   modo **produção**, local **southamerica-east1 (São Paulo)**.
4. Na aba **Regras** do Firestore, apague o conteúdo, cole o arquivo `firestore.rules` inteiro,
   troque `seu-email@gmail.com` pelo seu e-mail e clique em **Publicar**.
5. Engrenagem **Configurações do projeto > Seus apps > ícone `</>` (Web)**: dê um apelido,
   **não** marque Hosting e clique em Registrar. Copie o bloco `firebaseConfig`.
6. Abra `config.js` num editor de texto, cole os valores dentro de `firebase: { ... }`
   e preencha `donoEmail` com o mesmo e-mail do passo 4.

### B. GitHub Pages (o endereço do app)
1. Crie a conta **nvmusicrp** em **github.com** (com o e-mail do ministério) e clique em **New repository**:
   nome **`nvmusicrp.github.io`** (exatamente assim), **Public**, Create.
2. Clique em **uploading an existing file**, arraste **todo o conteúdo** desta pasta
   (inclusive as pastas `modelos` e `icones`) e clique em **Commit changes**.
3. **Settings > Pages > Branch: main / (root) > Save**. Em 1–2 minutos o app fica em
   **`https://nvmusicrp.github.io`**.

### C. Liberar o endereço no login
No Firebase: **Authentication > Configurações > Domínios autorizados > Adicionar domínio**:
`nvmusicrp.github.io`.

### D. Primeiro acesso e dados iniciais
1. Abra o endereço do app e toque em **Entrar com Google** com o e-mail do dono.
   Você entra como **Escalador**.
2. **Minha conta (ícone no topo) > Importar dados > Backup > Escolher arquivo** e selecione
   `dados-iniciais.json` (escala de novembro/2026, 316 músicas, repertório de 29/11 e avisos).
   Confira a prévia e toque em **Restaurar**.
3. **Minha conta > Membros e acessos**: cadastre o e-mail Google de cada pessoa, o nome como
   aparece na escala e o perfil. Quem entrar sem cadastro aparece em "Pedidos de acesso"
   para você aprovar com um toque.

> Antes de configurar, dá para testar: abra `index.html` por um servidor local ou suba no
> GitHub sem preencher o `config.js`. O app abre em **modo demonstração** (dados só no
> navegador) e, em Minha conta, deixa simular os três perfis.

---

## 2. Quem faz o quê

| Perfil | Quem | No app |
|---|---|---|
| **Escalador** | Quem monta a escala | Cria e altera cultos e escala, importa arquivos, cuida das músicas, dos avisos e dos acessos |
| **Integrante** | Músicos, vocais e líderes | Vê os próprios cultos em destaque, confirma presença e, quando é líder, publica o repertório |
| **Consulta** | Som, projeção, LIBRAS, ficha técnica, pastores | Vê escala, repertórios, histórico, músicas e avisos |

Se preferir não aprovar a equipe de apoio um a um, ligue **Consulta aberta** em Membros e acessos:
qualquer conta Google passa a ver (sem alterar nada).

**Instalar no celular:**
- Android (Chrome): menu ⋮ > **Instalar app**.
- iPhone (Safari): botão Compartilhar > **Adicionar à Tela de Início**.

---

## 3. Como alimentar o app

### Rotina
| O quê | Quem | Como |
|---|---|---|
| Escala do mês | Escalador | **Escala > Importar PDF ou planilha**: o mesmo PDF de hoje ("ESCALA NOVEMBRO 2026…") ou `modelos/modelo_escala.xlsx`. Ou **Criar domingos e quartas do mês** e preencher direto. Os horários e avisos do PDF também podem ser aplicados. |
| Ajustes e trocas | Escalador | Abrir o culto > **Editar escala** |
| Repertório | Líder do culto | Abrir o culto > **Publicar repertório**: busca no acervo, tom sugerido pelo que ele já usou. Prazo: terça (quarta) e quarta (domingo). |
| Confirmação de presença | Cada integrante | Agenda > **Confirmar** |
| Músicas novas | Escalador | **Músicas > + Adicionar música** ou **Importar planilha** (`modelo_musicas.xlsx`, mesmas colunas da relação da igreja) |
| Avisos | Escalador | Sino > **Editar avisos** |
| Backup | Escalador | Uma vez por mês: Minha conta > Importar dados > **Backup > Baixar backup** |

### Carga inicial (uma vez só)
Para trazer o histórico de repertórios que hoje está no WhatsApp:
1. No grupo: Android ⋮ > Mais > **Exportar conversa > Sem mídia**;
   iPhone: nome do grupo > **Exportar conversa > Sem mídia**.
2. No app: Minha conta > Importar dados > **Carga inicial** > escolha o `.txt` (ou o `.zip` do iPhone).
3. Confira a prévia: cada mensagem "Repertório…" vira o repertório do culto certo e entra no
   histórico do líder. Repertórios de planilha também servem (`modelo_repertorios.xlsx`).

Depois disso, o WhatsApp deixa de ser usado para escala e repertório.

---

## 4. Atualizações com o Claude

O app foi organizado para receber versões novas sem perder dados:
- `CLAUDE.md` explica ao Claude como o app é feito e as regras de atualização.
- `config.js` (suas chaves) nunca é trocado.
- Cada versão tem número (`version.json`). Quando uma versão nova é publicada, quem está com o
  app aberto vê **"Nova versão disponível — Atualizar"**.
- Se a mudança mexer na estrutura dos dados, aparece em **Minha conta > Versão e manutenção** o
  botão **Atualizar dados agora** (só para o escalador). Faça um backup antes.

**Jeito mais simples (recomendado):** conecte o repositório do GitHub ao Claude e peça a mudança.
O Claude altera os arquivos e publica direto; em 1–2 minutos todos recebem o aviso.

**Sem conectar o GitHub:** envie ao Claude os arquivos do app (pode ser o .zip do repositório,
botão Code > Download ZIP), peça a mudança e suba os arquivos devolvidos em
**Add file > Upload files > Commit changes**. Não suba o `config.js` por cima do seu.

Modelo de pedido:
> Este é o app Escala e Repertório (leia o CLAUDE.md). Quero: [descreva a mudança].
> Mantenha os dados e o config.js, suba a versão e me diga o que mudou.

---

## 5. Limites do plano gratuito
O plano Spark do Firebase inclui, por dia, 50 mil leituras e 20 mil gravações no banco,
1 GiB de dados e login Google sem custo; não pede cartão. Um ministério usa uma fração
pequena disso. Se um dia o limite for atingido, o app avisa e volta a funcionar no dia seguinte.
