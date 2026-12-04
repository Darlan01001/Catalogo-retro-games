// Login com Google via Firebase Authentication (SDK modular pela CDN).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { firebaseConfig } from './config.js';

const auth = getAuth(initializeApp(firebaseConfig));
const provedor = new GoogleAuthProvider();
provedor.setCustomParameters({ prompt: 'select_account' });

export const entrar = () => signInWithPopup(auth, provedor);

export const sair = () => signOut(auth);

// Chama o callback com o usuário (ou null) sempre que o login mudar.
export const observarUsuario = (callback) => onAuthStateChanged(auth, callback);

// O ID token dura 1 hora; getIdToken() devolve um token válido e renova quando expira.
export const obterToken = async () => (auth.currentUser ? auth.currentUser.getIdToken() : null);
