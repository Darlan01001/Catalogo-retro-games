import db from '../db/mysql.js';

// GET /saude — confirma que a API está no ar e que o banco responde.
export const verificar = async (req, res) => {
  try {
    const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM jogos');
    res.status(200).json({ api: 'ok', banco: 'ok', jogos: total });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ api: 'ok', banco: 'indisponível', erro: 'Não foi possível consultar o banco de dados' });
  }
};
