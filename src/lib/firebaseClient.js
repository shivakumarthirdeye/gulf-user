"use client";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const hasFirebaseConfig = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.messagingSenderId &&
    firebaseConfig.appId
);

export const loadFirebaseClientMessaging = async () => {
  if (typeof window === "undefined" || !hasFirebaseConfig) {
    return null;
  }

  const { getMessaging, getToken, onMessage, isSupported } = await import("firebase/messaging");
  const isMessagingSupported = await isSupported();

  if (!isMessagingSupported) {
    return null;
  }

  const { initializeApp, getApps } = await import("firebase/app");
  const app = getApps()[0] || initializeApp(firebaseConfig);
  return { messaging: getMessaging(app), getToken, onMessage };
};

export const isFirebaseClientConfigured = hasFirebaseConfig;
