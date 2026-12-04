// Rota não encontrada
export const naoEncontrado = (req, res) => {
  res.status(404).json({ erro: `Rota ${req.method} ${req.originalUrl} não encontrada` });
};

// Erros não tratados (inclui JSON mal formado no corpo da requisição)
export const tratarErros = (erro, req, res, next) => {
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' });
  }
  console.error(erro);
  res.status(500).json({ erro: 'Erro interno do servidor' });
};
