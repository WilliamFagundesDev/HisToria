// Importando as funções dos SDKs via CDN (ES Modules)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

// Substitua estas chaves pelas chaves do seu console do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyCi8u37mrUD8gE1pRJvjgRUFv7Xz6_oaLY",
  authDomain: "historia-42817.firebaseapp.com",
  databaseURL: "https://historia-42817-default-rtdb.firebaseio.com",
  projectId: "historia-42817",
  storageBucket: "historia-42817.firebasestorage.app",
  messagingSenderId: "868975941634",
  appId: "1:868975941634:web:aa790e2de0eb7c6994af1b"
};

// Inicializando Firebase
const app = initializeApp(firebaseConfig);

// Exportando instâncias de Autenticação e Banco de Dados para uso no crud.js
export const auth = getAuth(app);
export const db = getDatabase(app);