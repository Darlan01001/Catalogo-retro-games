import db from '../db/postgres.js';

// GET /saude — confirma que a API está no ar e que o banco responde.
export const verificar = async (req, res) => {
  try {
    const { rows } = await db.query('SELECT COUNT(*)::int AS total FROM jogos');
    res.status(200).json({ api: 'ok', banco: 'ok', jogos: rows[0].total });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ api: 'ok', banco: 'indisponível', erro: 'Não foi possível consultar o banco de dados' });
  }
};
