import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";


const firebaseConfig = {
  apiKey: "AIzaSyBw_gaIAxuP9uhIQQFzrHor4g_bIAQc9NY",
  authDomain: "face-track-1.firebaseapp.com",
  projectId: "face-track-1",
  storageBucket: "face-track-1.firebasestorage.app",
  messagingSenderId: "167556552546",
  appId: "1:167556552546:web:a5543dd2cf9fcc6420be3b"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);