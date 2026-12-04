import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import db from '../db/postgres.js';

// Para validar ID tokens basta o ID do projeto: o firebase-admin baixa as chaves
// públicas do Google e confere assinatura, validade e projeto do token.
// Nenhuma chave secreta (conta de serviço) é necessária.
const iniciarFirebase = () => {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    console.warn('⚠️  FIREBASE_PROJECT_ID não definido no .env.');
    console.warn('   As rotas protegidas responderão 500 até que ele seja configurado.');
    return null;
  }
  initializeApp({ projectId });
  return getAuth();
};

const auth = iniciarFirebase();

// Garante que o usuário do Google exista na tabela usuarios e devolve o id interno.
const sincronizarUsuario = async ({ uid, email, name, picture }) => {
  const { rows } = await db.query(
    `INSERT INTO usuarios (firebase_uid, email, nome, foto_url) VALUES ($1, $2, $3, $4)
     ON CONFLICT (firebase_uid)
     DO UPDATE SET email = EXCLUDED.email, nome = EXCLUDED.nome, foto_url = EXCLUDED.foto_url
     RETURNING id, firebase_uid AS uid, email, nome, foto_url`,
    [uid, email, name ?? null, picture ?? null]
  );
  return rows[0];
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
