import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';

const firebaseConfig = {
  apiKey: "AIzaSyCoEBMXEQjBiIxsb_J1dHzoTNXM1a7bodE",
  authDomain: "janahid-market.firebaseapp.com",
  projectId: "janahid-market",
  storageBucket: "janahid-market.firebasestorage.app",
  messagingSenderId: "600602208935",
  appId: "1:600602208935:web:bc633bb3e6ce32681f8982",
  measurementId: "G-9HGLP1DVN9"
};

export const getFirebaseApp = (): FirebaseApp => {
  if (getApps().length > 0) {
    return getApps()[0];
  }
  return initializeApp(firebaseConfig);
};
