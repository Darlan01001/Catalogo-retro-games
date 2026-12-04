import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import db from '../db/mysql.js';

// Inicializa o Firebase Admin com a chave da conta de serviço (arquivo fora do Git).
const iniciarFirebase = () => {
  const caminho = process.env.FIREBASE_CREDENCIAIS;
  try {
    const credenciais = JSON.parse(readFileSync(caminho, 'utf-8'));
    initializeApp({ credential: cert(credenciais) });
    return getAuth();
  } catch (erro) {
    console.warn(`⚠️  Firebase não configurado (FIREBASE_CREDENCIAIS="${caminho ?? ''}"): ${erro.message}`);
    console.warn('   As rotas protegidas responderão 500 até que a chave seja configurada.');
    return null;
  }
};

const auth = iniciarFirebase();

// Garante que o usuário do Google exista na tabela usuarios e devolve o id interno.
const sincronizarUsuario = async ({ uid, email, name, picture }) => {
  await db.query(
    `INSERT INTO usuarios (firebase_uid, email, nome, foto_url) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE email = VALUES(email), nome = VALUES(nome), foto_url = VALUES(foto_url)`,
    [uid, email, name ?? null, picture ?? null]
  );
  const [[usuario]] = await db.query(
    'SELECT id, firebase_uid AS uid, email, nome, foto_url FROM usuarios WHERE firebase_uid = ?',
    [uid]
  );
  return usuario;
};

// Middleware: exige "Authorization: Bearer <ID token do Google>".
export const exigirLogin = async (req, res, next) => {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Token não informado. Faça login para continuar.' });
  }
  if (!auth) {
    return res.status(500).json({ erro: 'Autenticação não configurada no servidor' });
  }

  let dadosToken;
  try {
    // verifyIdToken lança exceção se o token for inválido, adulterado ou expirado.
    dadosToken = await auth.verifyIdToken(token);
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado. Faça login novamente.' });
  }

  if (!dadosToken.email) {
    return res.status(401).json({ erro: 'A conta Google precisa ter um e-mail' });
  }

  try {
    req.usuario = await sincronizarUsuario(dadosToken); // { id, uid, email, nome, foto_url }
    next();
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro ao registrar o usuário' });
  }
};
