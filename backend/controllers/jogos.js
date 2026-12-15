import db from '../db/postgres.js';

// Campos devolvidos pela API (o firebase_uid do dono nunca sai do servidor).
const SELECT_JOGOS = `
  SELECT j.id, j.titulo, j.categoria, j.ano, j.plataformas, j.resumo, j.descricao,
         j.desenvolvedora, j.publicadora, j.imagem_url, j.fonte_url, j.galeria,
         j.usuario_id, u.nome AS dono_nome, u.email AS dono_email,
         j.criado_em, j.atualizado_em
  FROM jogos j
  JOIN usuarios u ON u.id = j.usuario_id`;

// Ordenação não aceita parâmetros ($1): usamos listas fechadas de valores permitidos.
const COLUNAS_ORDENACAO = { titulo: 'j.titulo', ano: 'j.ano', criado_em: 'j.criado_em' };

const ANO_MINIMO = 1950;
const ID_MAXIMO = 2147483647; // maior valor da coluna INTEGER do PostgreSQL
const GALERIA_MAXIMO = 6; // imagens extras por jogo, além da capa

// No banco as plataformas ficam em texto ("NES, SNES"); na API viram um vetor.
const formatar = (linha) => ({
  ...linha,
  plataformas: linha.plataformas.split(',').map((p) => p.trim()).filter(Boolean)
});

const lerId = (req) => {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 && id <= ID_MAXIMO ? id : null;
};

const textoOpcional = (valor) => (typeof valor === 'string' && valor.trim() ? valor.trim() : null);

const urlValida = (valor) => {
  try {
    return ['http:', 'https:'].includes(new URL(valor).protocol);
  } catch {
    return false;
  }
};

// Valida o corpo de POST/PUT. Devolve { erros } ou { dados } prontos para o SQL.
const validarJogo = (corpo = {}) => {
  const erros = [];
  const titulo = textoOpcional(corpo.titulo);
  const categoria = textoOpcional(corpo.categoria);
  const resumo = textoOpcional(corpo.resumo);
  const ano = Number(corpo.ano);
  const listaPlataformas = Array.isArray(corpo.plataformas)
    ? corpo.plataformas
    : String(corpo.plataformas ?? '').split(',');
  const plataformas = listaPlataformas.map((p) => String(p).trim()).filter(Boolean);
  // Galeria: vetor de URLs (ou texto com uma URL por linha). É opcional.
  const listaGaleria = Array.isArray(corpo.galeria) ? corpo.galeria : String(corpo.galeria ?? '').split('\n');
  const galeria = listaGaleria.map((url) => String(url).trim()).filter(Boolean);
  const anoMaximo = new Date().getFullYear();

  if (!titulo) erros.push('titulo é obrigatório');
  else if (titulo.length > 150) erros.push('titulo deve ter no máximo 150 caracteres');

  if (!categoria) erros.push('categoria é obrigatória');
  else if (categoria.length > 60) erros.push('categoria deve ter no máximo 60 caracteres');

  if (!Number.isInteger(ano) || ano < ANO_MINIMO || ano > anoMaximo) {
    erros.push(`ano deve ser um número inteiro entre ${ANO_MINIMO} e ${anoMaximo}`);
  }

  if (!plataformas.length) erros.push('informe ao menos uma plataforma');
  else if (plataformas.join(', ').length > 255) erros.push('lista de plataformas muito longa');

  if (!resumo) erros.push('resumo é obrigatório');
  else if (resumo.length > 500) erros.push('resumo deve ter no máximo 500 caracteres');

  const dados = {
    titulo,
    categoria,
    ano,
    plataformas: plataformas.join(', '),
    resumo,
    descricao: textoOpcional(corpo.descricao),
    desenvolvedora: textoOpcional(corpo.desenvolvedora),
    publicadora: textoOpcional(corpo.publicadora),
    imagem_url: textoOpcional(corpo.imagem_url),
    fonte_url: textoOpcional(corpo.fonte_url),
    galeria
  };

  if (dados.desenvolvedora?.length > 100) erros.push('desenvolvedora deve ter no máximo 100 caracteres');
  if (dados.publicadora?.length > 100) erros.push('publicadora deve ter no máximo 100 caracteres');
  if (dados.imagem_url && !urlValida(dados.imagem_url)) erros.push('imagem_url deve ser um endereço http(s) válido');
  if (dados.fonte_url && !urlValida(dados.fonte_url)) erros.push('fonte_url deve ser um endereço http(s) válido');
  if (galeria.length > GALERIA_MAXIMO) erros.push(`galeria aceita no máximo ${GALERIA_MAXIMO} imagens`);
  if (galeria.some((url) => url.length > 500 || !urlValida(url))) {
    erros.push('cada imagem da galeria deve ser um endereço http(s) válido de até 500 caracteres');
  }

  return erros.length ? { erros } : { dados };
};

const buscarJogo = async (id) => {
  const { rows } = await db.query(`${SELECT_JOGOS} WHERE j.id = $1`, [id]);
  return rows[0] ? formatar(rows[0]) : null;
};

// GET /jogos?busca=&categoria=&ordenar=titulo|ano|criado_em&ordem=asc|desc
// Busca (ILIKE) e ordenação (ORDER BY) feitas no SQL.
export const listar = async (req, res) => {
  try {
    // Escapa \, % e _ para que sejam buscados como texto, e não como curingas do ILIKE.
    const termo = String(req.query.busca ?? '').replace(/[\\%_]/g, '\\$&');
    const busca = `%${termo}%`;
    const coluna = COLUNAS_ORDENACAO[req.query.ordenar] ?? COLUNAS_ORDENACAO.titulo;
    const ordem = req.query.ordem === 'desc' ? 'DESC' : 'ASC';
    // ILIKE: LIKE sem diferenciar maiúsculas de minúsculas ($1 é reaproveitado nas três colunas).
    const filtros = ['(j.titulo ILIKE $1 OR j.resumo ILIKE $1 OR j.plataformas ILIKE $1)'];
    const valores = [busca];

    if (req.query.categoria) {
      valores.push(req.query.categoria);
      filtros.push(`j.categoria = $${valores.length}`);
    }

    const { rows } = await db.query(
      `${SELECT_JOGOS} WHERE ${filtros.join(' AND ')} ORDER BY ${coluna} ${ordem}, j.id ${ordem}`,
      valores
    );
    res.status(200).json(rows.map(formatar));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao listar os jogos' });
  }
};

// GET /jogos/:id
export const buscarPorId = async (req, res) => {
  try {
    const id = lerId(req);
    if (!id) return res.status(400).json({ erro: 'id inválido' });

    const jogo = await buscarJogo(id);
    if (!jogo) return res.status(404).json({ erro: 'Jogo não encontrado' });

    res.status(200).json(jogo);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao buscar o jogo' });
  }
};

// POST /jogos (exige login). O dono vem do token (req.usuario), nunca do corpo.
export const criar = async (req, res) => {
  try {
    const { erros, dados } = validarJogo(req.body);
    if (erros) return res.status(400).json({ erro: erros.join('; '), detalhes: erros });

    const { rows } = await db.query(
      `INSERT INTO jogos (titulo, categoria, ano, plataformas, resumo, descricao,
                          desenvolvedora, publicadora, imagem_url, fonte_url, galeria, usuario_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING id`,
      [dados.titulo, dados.categoria, dados.ano, dados.plataformas, dados.resumo, dados.descricao,
        dados.desenvolvedora, dados.publicadora, dados.imagem_url, dados.fonte_url, dados.galeria, req.usuario.id]
    );

    res.status(201).json(await buscarJogo(rows[0].id));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao cadastrar o jogo' });
  }
};

// Confere se o jogo existe e se pertence ao usuário logado (404 / 403).
const conferirDono = async (req, res) => {
  const id = lerId(req);
  if (!id) {
    res.status(400).json({ erro: 'id inválido' });
    return null;
  }
  const jogo = await buscarJogo(id);
  if (!jogo) {
    res.status(404).json({ erro: 'Jogo não encontrado' });
    return null;
  }
  if (jogo.usuario_id !== req.usuario.id) {
    res.status(403).json({ erro: 'Apenas quem cadastrou este jogo pode alterá-lo' });
    return null;
  }
  return jogo;
};

// PUT /jogos/:id (exige login)
export const atualizar = async (req, res) => {
  try {
    const jogo = await conferirDono(req, res);
    if (!jogo) return;

    const { erros, dados } = validarJogo(req.body);
    if (erros) return res.status(400).json({ erro: erros.join('; '), detalhes: erros });

    await db.query(
      `UPDATE jogos SET titulo = $1, categoria = $2, ano = $3, plataformas = $4, resumo = $5,
                        descricao = $6, desenvolvedora = $7, publicadora = $8, imagem_url = $9,
                        fonte_url = $10, galeria = $11, atualizado_em = NOW()
       WHERE id = $12`,
      [dados.titulo, dados.categoria, dados.ano, dados.plataformas, dados.resumo, dados.descricao,
        dados.desenvolvedora, dados.publicadora, dados.imagem_url, dados.fonte_url, dados.galeria, jogo.id]
    );

    res.status(200).json(await buscarJogo(jogo.id));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao atualizar o jogo' });
  }
};

// DELETE /jogos/:id (exige login)
export const remover = async (req, res) => {
  try {
    const jogo = await conferirDono(req, res);
    if (!jogo) return;

    await db.query('DELETE FROM jogos WHERE id = $1', [jogo.id]);
    res.status(204).end();
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao excluir o jogo' });
  }
};
