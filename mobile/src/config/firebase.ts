import { initializeApp, getApp, getApps } from "firebase/app";

import {
  initializeAuth,
  getAuth,
  connectAuthEmulator,
  type Auth,
} from "firebase/auth";

// React Native Firebase persistence.
 // @ts-expect-error React Native conditional export
import { getReactNativePersistence } from "firebase/auth";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  getFirestore,
  connectFirestoreEmulator,
} from "firebase/firestore";

import {
  getFunctions,
  connectFunctionsEmulator,
} from "firebase/functions";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApp();

let auth: Auth;

try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  auth = getAuth(app);
}

const db = getFirestore(app);
const functions = getFunctions(app);

const USE_FIREBASE_EMULATOR =
  process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATOR === "true";

if (USE_FIREBASE_EMULATOR) {
  const EMULATOR_HOST =
    process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST ||
    "192.168.0.101";

  connectAuthEmulator(
    auth,
    `http://${EMULATOR_HOST}:9099`,
    { disableWarnings: true }
  );

  connectFirestoreEmulator(
    db,
    EMULATOR_HOST,
    8080
  );

  connectFunctionsEmulator(
    functions,
    EMULATOR_HOST,
    5001
  );

  console.log(
    `Connected to Firebase Local Emulators: ${EMULATOR_HOST}`
  );
}

export { app, auth, db, functions };