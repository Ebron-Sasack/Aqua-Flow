
import { initializeApp, getApp, getApps } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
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

if (!firebaseConfig.projectId) {
  throw new Error("Firebase project ID is missing.");
}

const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app, "us-central1");

const USE_FIREBASE_EMULATOR =
  import.meta.env.VITE_USE_FIREBASE_EMULATOR === "true";

if (USE_FIREBASE_EMULATOR) {
  const host = "127.0.0.1";

  connectAuthEmulator(
    auth,
    `http://${host}:9099`,
    { disableWarnings: true }
  );

  connectFirestoreEmulator(db, host, 8080);
  connectFunctionsEmulator(functions, host, 5001);

  console.info("Aqua Flow Admin connected to Firebase Emulators");
} else {
  console.info(
    `Aqua Flow Admin connected to Firebase project: ${firebaseConfig.projectId}`
  );
}

export { app, auth, db, functions };
