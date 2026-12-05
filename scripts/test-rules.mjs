// npm run test:rules — перевіряє firestore.rules в локальному емуляторі (справжня база не чіпається).
// Запускає емулятори Auth + Firestore, проганяє набір дозволених і заборонених записів, зупиняє емулятори.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('..', import.meta.url));
const PROJECT = 'demo-nanny';

// ---------- 1. Поза емулятором: знаходимо Java і перезапускаємо себе всередині emulators:exec ----------
if (!process.env.FIRESTORE_EMULATOR_HOST) {
  const exe = process.platform === 'win32' ? 'java.exe' : 'java';
  const homes = [process.env.JAVA_HOME, ...['C:\\Program Files\\Java', 'C:\\Program Files\\Eclipse Adoptium',
    'C:\\Program Files\\Microsoft', 'C:\\Program Files\\Zulu', join(process.env.USERPROFILE ?? '', '.jdks')]
    .filter(existsSync).flatMap((r) => readdirSync(r).map((d) => join(r, d)))].filter(Boolean);
  const java = homes.find((h) => {
    const r = spawnSync(join(h, 'bin', exe), ['-version'], { encoding: 'utf8' });
    const m = `${r.stderr}${r.stdout}`.match(/version "(\d+)/);
    return r.status === 0 && m && Number(m[1]) >= 21;
  });
  if (!java) { console.error('✖ Не знайдено Java 21+ (потрібна емулятору Firestore)'); process.exit(1); }
  const env = { ...process.env, JAVA_HOME: java, PATH: `${join(java, 'bin')}${delimiter}${process.env.PATH}` };
  // Окремі порти, щоб тест не конфліктував із запущеним `npm run local`
  const config = join(tmpdir(), 'nanny-tracker-rules-test.json');
  writeFileSync(config, JSON.stringify({
    firestore: { rules: join(cwd, 'firestore.rules') },
    emulators: {
      auth: { host: '127.0.0.1', port: 19099 },
      firestore: { host: '127.0.0.1', port: 18181 },
      hub: { port: 14400 },
      logging: { port: 14500 },
      ui: { enabled: false },
      singleProjectMode: true,
    },
  }));
  const r = spawnSync(
    `npx firebase emulators:exec --config "${config}" --only auth,firestore --project ${PROJECT} "node scripts/test-rules.mjs"`,
    { cwd, env, shell: true, stdio: 'inherit' },
  );
  process.exit(r.status ?? 1);
}

// ---------- 2. Всередині емулятора: самі перевірки ----------
const { initializeApp } = await import('firebase/app');
const { connectAuthEmulator, getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } = await import('firebase/auth');
const { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc, updateDoc, deleteDoc, writeBatch } = await import('firebase/firestore');

const rules = readFileSync(join(cwd, 'firestore.rules'), 'utf8');
const list = rules.match(/email\s+in\s+\[([^\]]+)\]/);
const emails = list ? [...list[1].matchAll(/'([^']+)'|"([^"]+)"/g)].map((m) => m[1] ?? m[2]) : [];
if (!emails.length) { console.error('✖ У firestore.rules не знайдено список email'); process.exit(1); }

const [fsHost, fsPort] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
const app = initializeApp({ projectId: PROJECT, apiKey: 'demo-key' });
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
const db = getFirestore(app);
connectFirestoreEmulator(db, fsHost, Number(fsPort));

const PASSWORD = 'rules-test-123';
async function login(email) {
  await signOut(auth).catch(() => {});
  try { await createUserWithEmailAndPassword(auth, email, PASSWORD); } catch { await signInWithEmailAndPassword(auth, email, PASSWORD); }
}

// Запис «в обхід правил» — як старі дані, що вже лежать у базі
async function seedLegacy(path, fields) {
  const url = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) throw new Error(`seed ${path}: ${res.status}`);
}

let failed = 0;
async function expectOk(name, fn) {
  try { await fn(); console.log(`  ✓ дозволено: ${name}`); }
  catch (e) { failed++; console.log(`  ✗ МАЛО БУТИ ДОЗВОЛЕНО: ${name} — ${e.code ?? e.message}`); }
}
async function expectDenied(name, fn) {
  try { await fn(); failed++; console.log(`  ✗ МАЛО БУТИ ЗАБОРОНЕНО: ${name}`); }
  catch (e) {
    if (e.code === 'permission-denied') console.log(`  ✓ заборонено: ${name}`);
    else { failed++; console.log(`  ✗ ${name}: неочікувана помилка ${e.code ?? e.message}`); }
  }
}

const p = (...s) => doc(db, 'families', 'main', ...s);
const T = new Date(2026, 11, 1, 9).getTime();
const H = 3600_000;

console.log('\nПеревірка firestore.rules\n');
await login(emails[0]);

console.log('Зміни');
await expectOk('нова зміна (триває)', () => setDoc(p('shifts', 's1'), { start: T, end: null, rate: 250, note: '', createdBy: 'Тест', paymentId: null }));
await expectOk('завершити зміну', () => updateDoc(p('shifts', 's1'), { end: T + 3 * H, rate: 250 }));
await expectOk('позначити оплаченою', () => updateDoc(p('shifts', 's1'), { paymentId: 'pay1' }));
await expectDenied('кінець раніше за початок', () => updateDoc(p('shifts', 's1'), { end: T - H }));
await expectDenied('від’ємна ставка', () => setDoc(p('shifts', 's2'), { start: T, end: null, rate: -5, note: '', createdBy: '', paymentId: null }));
await expectDenied('ставка текстом', () => setDoc(p('shifts', 's3'), { start: T, end: null, rate: '250', note: '', createdBy: '', paymentId: null }));
await expectDenied('без початку', () => setDoc(p('shifts', 's4'), { end: null, rate: 250 }));
await expectOk('видалити зміну', () => deleteDoc(p('shifts', 's1')));

console.log('Старі записи (інший формат)');
await seedLegacy('families/main/shifts/legacy', { start: { integerValue: String(T) }, end: { integerValue: String(T + H) }, rate: { stringValue: '200' } });
await expectOk('розрахунок старої зміни зі ставкою-текстом', async () => {
  const b = writeBatch(db);
  b.set(p('payments', 'pay2'), { date: T, minutes: 60, workAmount: 200, expensesAmount: 0, total: 200, shiftCount: 1, expenseCount: 0, createdBy: 'Тест' });
  b.update(p('shifts', 'legacy'), { paymentId: 'pay2' });
  await b.commit();
});
await expectOk('скасувати виплату', async () => {
  const b = writeBatch(db);
  b.update(p('shifts', 'legacy'), { paymentId: null });
  b.delete(p('payments', 'pay2'));
  await b.commit();
});

console.log('Витрати');
await expectOk('нова витрата', () => setDoc(p('expenses', 'e1'), { description: 'Печиво', amount: 85, date: T, createdBy: 'Тест', paymentId: null }));
await expectOk('змінити суму', () => updateDoc(p('expenses', 'e1'), { amount: 90.5 }));
await expectDenied('від’ємна сума', () => updateDoc(p('expenses', 'e1'), { amount: -1 }));
await expectDenied('дуже довгий опис', () => updateDoc(p('expenses', 'e1'), { description: 'x'.repeat(500) }));
await expectDenied('сума текстом', () => setDoc(p('expenses', 'e2'), { description: 'Сік', amount: '40', date: T, createdBy: '', paymentId: null }));

console.log('Виплати');
await expectDenied('від’ємна сума виплати', () => setDoc(p('payments', 'bad'), { date: T, minutes: 0, workAmount: -100, expensesAmount: 0, total: -100, shiftCount: 0, expenseCount: 0, createdBy: '' }));

console.log('Налаштування');
await expectOk('ставка, ім’я, робочі дні', () => setDoc(p('settings', 'main'), { rate: 250, nannyName: 'Няня', workDays: [1, 2, 3, 4, 5] }, { merge: true }));
await expectDenied('ставка текстом', () => setDoc(p('settings', 'main'), { rate: 'багато' }, { merge: true }));
await expectDenied('забагато робочих днів', () => setDoc(p('settings', 'main'), { workDays: [0, 1, 2, 3, 4, 5, 6, 7] }, { merge: true }));

console.log('Доступ');
await expectDenied('запис у невідому колекцію', () => setDoc(p('other', 'x'), { a: 1 }));
await expectOk('читання налаштувань', () => getDoc(p('settings', 'main')));
await login('stranger@example.com');
await expectDenied('чужий акаунт читає дані', () => getDoc(p('settings', 'main')));
await signOut(auth);
await expectDenied('без входу читає дані', () => getDoc(p('settings', 'main')));

console.log(failed ? `\n✖ Помилок: ${failed}\n` : '\n✔ Усі перевірки пройдено\n');
process.exit(failed ? 1 : 0);
