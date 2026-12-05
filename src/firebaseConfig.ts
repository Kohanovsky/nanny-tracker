import type { FirebaseOptions } from 'firebase/app';

// Режими запуску:
//   npm run dev       — справжня база (обережно!)
//   npm run local     — локальні емулятори Firebase (окремий проєкт demo-nanny, справжня база недосяжна)
//   npm run dev:demo  — без Firebase взагалі, дані в localStorage

/** Додаток працює з локальними емуляторами (127.0.0.1) */
export const isEmulator = !!import.meta.env.VITE_EMULATOR;

// Конфіг справжнього Firebase-проєкту береться з .env.local (не йде в git; шаблон — .env.local.example).
// Це не секрет: доступ до даних захищають правила у firestore.rules.
const env = import.meta.env;
const production: FirebaseOptions = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

if (!env.VITE_DEMO && !env.VITE_EMULATOR && !production.projectId) {
  throw new Error('Немає конфігу Firebase: скопіюйте .env.local.example у .env.local і заповніть його');
}

// Проєкти з префіксом demo- Firebase ніколи не пускає в хмару — лише в емулятори
const emulator: FirebaseOptions = {
  apiKey: 'demo-key',
  authDomain: 'demo-nanny.firebaseapp.com',
  projectId: 'demo-nanny',
};

export const firebaseConfig: FirebaseOptions | null = import.meta.env.VITE_DEMO
  ? null
  : isEmulator ? emulator : production;
