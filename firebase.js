// firebase.js - inicialización
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-analytics.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";

// Pega aquí tu config (la que enviaste)
const firebaseConfig = {
  apiKey: "AIzaSyC_CWcbLqcCc-1gFqrQ7pnFCDFg5AwJ9do",
  authDomain: "snapshare-12e55.firebaseapp.com",
  databaseURL: "https://snapshare-12e55-default-rtdb.firebaseio.com",
  projectId: "snapshare-12e55",
  storageBucket: "snapshare-12e55.firebasestorage.app",
  messagingSenderId: "586012490975",
  appId: "1:586012490975:web:84a11d8c21b47640877d6a",
  measurementId: "G-7VEWEN7MKM"
};

export const app = initializeApp(firebaseConfig);
export const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const db = getDatabase(app);

//nuevo
import { getStorage } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-storage.js";

export const storage = getStorage(app);
