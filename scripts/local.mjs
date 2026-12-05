// npm run local — повністю локальний запуск:
//   1) емулятори Firebase (Auth + Firestore + веб-інтерфейс бази) у проєкті demo-nanny;
//   2) тестові акаунти для входу;
//   3) додаток (Vite) у режимі emulator.
// Дані зберігаються в папці emulator-data між запусками. Ctrl+C — зупинити все.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import net from 'node:net';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('..', import.meta.url));
const PROJECT = 'demo-nanny';
const DATA_DIR = 'emulator-data';
const AUTH_PORT = 9099;
const FIRESTORE_PORT = 8181;
const APP_PORT = 5180;

// Тестовий пароль — ЛИШЕ для локальних емуляторів, до справжніх акаунтів стосунку не має
const TEST_PASSWORD = 'local-test-123';

// Email беремо з firestore.rules, щоб локальні правила доступу пропускали тестові акаунти
function allowedEmails() {
  if (!existsSync(join(cwd, 'firestore.rules'))) {
    console.error('\n✖ Немає firestore.rules: скопіюйте firestore.rules.example у firestore.rules і впишіть email.\n');
    process.exit(1);
  }
  const rules = readFileSync(join(cwd, 'firestore.rules'), 'utf8');
  const list = rules.match(/email\s+in\s+\[([^\]]+)\]/);
  return list ? [...list[1].matchAll(/'([^']+)'|"([^"]+)"/g)].map((m) => m[1] ?? m[2]) : [];
}

// ---------- Java (потрібна емулятору Firestore, версія 21+) ----------
function javaVersion(javaExe) {
  const r = spawnSync(javaExe, ['-version'], { encoding: 'utf8' });
  const m = `${r.stderr}${r.stdout}`.match(/version "(\d+)/);
  return r.status === 0 && m ? Number(m[1]) : 0;
}

function findJava() {
  const exe = process.platform === 'win32' ? 'java.exe' : 'java';
  const homes = [];
  if (process.env.JAVA_HOME) homes.push(process.env.JAVA_HOME);
  const roots = [
    'C:\\Program Files\\Java', 'C:\\Program Files\\Eclipse Adoptium', 'C:\\Program Files\\Microsoft',
    'C:\\Program Files\\Zulu', join(process.env.USERPROFILE ?? process.env.HOME ?? '', '.jdks'),
  ];
  for (const root of roots) {
    if (!existsSync(root)) continue;
    for (const d of readdirSync(root)) homes.push(join(root, d));
  }
  let best = null;
  for (const home of homes) {
    const bin = join(home, 'bin');
    if (!existsSync(join(bin, exe))) continue;
    const v = javaVersion(join(bin, exe));
    if (v >= 21 && (!best || v > best.v)) best = { home, bin, v };
  }
  return best;
}

// ---------- Допоміжне ----------
function waitForPort(port, timeoutMs = 90_000) {
  const until = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const sock = net.connect(port, '127.0.0.1');
      sock.once('connect', () => { sock.destroy(); resolve(); });
      sock.once('error', () => {
        sock.destroy();
        if (Date.now() > until) reject(new Error(`порт ${port} так і не відкрився`));
        else setTimeout(attempt, 500);
      });
    };
    attempt();
  });
}

async function ensureUser(email) {
  const url = `http://127.0.0.1:${AUTH_PORT}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: TEST_PASSWORD, returnSecureToken: false }),
  });
  if (res.ok) return 'створено';
  const body = await res.json().catch(() => ({}));
  if (body?.error?.message === 'EMAIL_EXISTS') return 'вже є';
  throw new Error(`не вдалося створити ${email}: ${JSON.stringify(body)}`);
}

// ---------- Запуск ----------
allowedEmails(); // рано перевіряємо, що firestore.rules є, ще до старту емуляторів
const java = findJava();
if (!java) {
  console.error('\n✖ Не знайдено Java 21+. Емулятору Firestore вона потрібна.');
  console.error('  Встановіть, наприклад: winget install Microsoft.OpenJDK.21\n');
  process.exit(1);
}
console.log(`☕ Java ${java.v}: ${java.home}`);

const env = { ...process.env, JAVA_HOME: java.home, PATH: `${java.bin}${delimiter}${process.env.PATH}` };
const run = (cmd) => spawn(cmd, { cwd, env, shell: true, stdio: 'inherit' });

const importArg = existsSync(join(cwd, DATA_DIR)) ? `--import=${DATA_DIR}` : '';
const emulators = run(`npx firebase emulators:start --only auth,firestore --project ${PROJECT} ${importArg} --export-on-exit=${DATA_DIR}`);
let vite = null;

emulators.on('exit', (code) => {
  vite?.kill();
  process.exit(code ?? 0);
});
// Ctrl+C отримують усі процеси консолі; ми лише чекаємо, поки емулятори збережуть дані й вийдуть
process.on('SIGINT', () => {});

try {
  await Promise.all([waitForPort(AUTH_PORT), waitForPort(FIRESTORE_PORT)]);
  const emails = allowedEmails();
  for (const email of emails) console.log(`👤 ${email}: ${await ensureUser(email)}`);

  vite = run(`npx vite --mode emulator --port ${APP_PORT} --strictPort`);

  console.log(`
────────────────────────────────────────────────────────
  Додаток:          http://localhost:${APP_PORT}
  База (перегляд):  http://127.0.0.1:4000/firestore
  Акаунти:          http://127.0.0.1:4000/auth
  Вхід:             ${emails.join(' або ')}
  Пароль:           ${TEST_PASSWORD}   (лише для локальних емуляторів)
  Зупинити:         Ctrl+C (дані збережуться в ${DATA_DIR}/)
────────────────────────────────────────────────────────
`);
} catch (e) {
  console.error('✖', e.message);
  emulators.kill();
}
