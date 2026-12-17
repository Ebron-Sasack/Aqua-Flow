
import {getApp, getApps, initializeApp} from "firebase-admin/app";
import {getAuth} from "firebase-admin/auth";
import {getFirestore} from "firebase-admin/firestore";

// Initialize Firebase Admin only once.
const firebaseApp = getApps().length > 0
  ? getApp()
  : initializeApp();

// Firebase Authentication Admin instance.
export const adminAuth = getAuth(firebaseApp);

// Cloud Firestore Admin instance.
export const adminDb = getFirestore(firebaseApp);
