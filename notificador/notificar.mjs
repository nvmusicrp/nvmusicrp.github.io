// =====================================================================
// notificar.mjs — ponto de entrada do robô (roda no GitHub Actions)
// Segredos (GitHub > Settings > Secrets and variables > Actions):
//   TELEGRAM_TOKEN            -> token do robô, dado pelo @BotFather
//   FIREBASE_SERVICE_ACCOUNT  -> conteúdo do arquivo .json da conta de serviço do Firebase
// Nunca coloque esses valores em arquivos do repositório.
// =====================================================================
import admin from 'firebase-admin';
import { executar } from './executar.mjs';

const token = process.env.TELEGRAM_TOKEN;
const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!token || !sa) { console.error('Faltam os segredos TELEGRAM_TOKEN e/ou FIREBASE_SERVICE_ACCOUNT no GitHub.'); process.exit(1); }

admin.initializeApp({ credential: admin.credential.cert(JSON.parse(sa)) });
const db = admin.firestore();

async function tg(metodo, corpo) {
  try {
    const r = await fetch('https://api.telegram.org/bot' + token + '/' + metodo, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo)
    });
    const j = await r.json().catch(() => ({}));
    return { status: r.status, ...j };
  } catch (e) { return { ok: false, description: String(e && e.message || e) }; }
}

executar({ db, tg, app: process.env.APP_URL || 'https://nvmusicrp.github.io', semEspera: process.env.SEM_ESPERA === 'true' })
  .then(() => process.exit(0))
  .catch(e => { console.error(e); process.exit(1); });
