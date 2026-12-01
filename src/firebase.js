import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { getDatabase } from "firebase/database";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const requiredConfig = Object.values(config);
export const isFirebaseConfigured = requiredConfig.every(
  (value) => typeof value === "string" && value.length > 0 && !value.startsWith("replace-") && !value.startsWith("your-"),
);

let auth = null;
let database = null;

if (isFirebaseConfigured) {
  const app = getApps().length ? getApp() : initializeApp(config);
  auth = getAuth(app);
  database = getDatabase(app);
}

export { auth, database };

let userPromise;

async function loadOrCreateAnonymousUser() {
  if (!auth) {
    throw new Error("Firebase is not configured. Copy .env.example to .env.local and add your Firebase web app settings.");
  }

  const currentUser = auth.currentUser ?? (await new Promise((resolve, reject) => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        unsubscribe();
        resolve(user);
      },
      (error) => {
        unsubscribe();
        reject(error);
      },
    );
  }));

  if (currentUser) return currentUser;
  return (await signInAnonymously(auth)).user;
}

export function getOrCreateAnonymousUser() {
  if (!userPromise) {
    userPromise = loadOrCreateAnonymousUser().catch((error) => {
      userPromise = null;
      throw error;
    });
  }
  return userPromise;
}
