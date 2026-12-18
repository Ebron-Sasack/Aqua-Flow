
import { initializeApp, getApp, getApps } from "firebase/app";

import {
  getAuth,
  connectAuthEmulator,
} from "firebase/auth";

import {
  getFirestore,
} from "firebase/firestore";

import {
  getFunctions,
  connectFunctionsEmulator,
} from "firebase/functions";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApp();

const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app);

const USE_FIREBASE_EMULATOR =
  import.meta.env.VITE_USE_FIREBASE_EMULATOR === "true";

if (USE_FIREBASE_EMULATOR) {
  const EMULATOR_HOST = "127.0.0.1";

  connectAuthEmulator(
    auth,
    `http://${EMULATOR_HOST}:9099`,
    { disableWarnings: true }
  );

  connectFunctionsEmulator(
    functions,
    EMULATOR_HOST,
    5001
  );

  console.log("Admin connected to Firebase Emulators");
}

export { app, auth, db, functions };
