import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDI04tZMjm3cp8GidvbnNRQsJ9b3kfxyzo",
  authDomain: "wastemazon.firebaseapp.com",
  databaseURL: "https://wastemazon-default-rtdb.firebaseio.com",
  projectId: "wastemazon",
  storageBucket: "wastemazon.firebasestorage.app",
  messagingSenderId: "372745447360",
  appId: "1:372745447360:web:f7a05181ce9a4b9749ca25",
  measurementId: "G-8J6T7MGY9E"
};

const app = initializeApp(firebaseConfig);

export const db = getDatabase(app);
export const auth = getAuth(app);