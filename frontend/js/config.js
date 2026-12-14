// Endereço da API (backend Express). Ajuste se mudar a PORTA no backend/.env.
export const API_URL = 'http://localhost:3000';

// Configuração do app Web no Firebase (Console → Configurações do projeto → Seus apps).
// Estes valores são públicos por natureza: identificam o app, não dão acesso à API.
// Quem protege as rotas é o backend, validando o token com verifyIdToken.
export const firebaseConfig = {
  apiKey: 'AIzaSyAmD-lJyJpRYX4zOj0FSbqUBmSZblyjUC4',
  authDomain: 'arcade-archive.firebaseapp.com',
  projectId: 'arcade-archive',
  storageBucket: 'arcade-archive.firebasestorage.app',
  messagingSenderId: '694029123421',
  appId: '1:694029123421:web:da2b72b851c71c9a58f2b4'
};
