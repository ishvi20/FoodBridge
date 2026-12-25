import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyAl29MXcL64yH4R9cM6tu0GMJ976ygWFOc",
  authDomain: "foodbridge-96117.firebaseapp.com",
  projectId: "foodbridge-96117",
  storageBucket: "foodbridge-96117.firebasestorage.app",
  messagingSenderId: "920483928869",
  appId: "1:920483928869:web:814dbecbb0253812d158cc",
  measurementId: "G-Y9ELE5XJHY"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
