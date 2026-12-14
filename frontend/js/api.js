// Camada de acesso à API: todas as requisições passam por aqui.
import { API_URL } from './config.js';
import { obterToken } from './auth.js';

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem);
    this.status = status;
  }
}

const MENSAGENS_PADRAO = {
  400: 'Confira os dados informados.',
  401: 'Sua sessão expirou. Entre novamente com o Google.',
  403: 'Você não tem permissão para alterar este jogo.',
  404: 'Jogo não encontrado. Ele pode ter sido excluído.',
  500: 'O servidor encontrou um erro. Tente novamente em instantes.'
};

const requisitar = async (caminho, { method = 'GET', corpo, autenticado = false } = {}) => {
  const cabecalhos = {};
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';
  if (autenticado) {
    const token = await obterToken();
    if (!token) throw new ErroApi(MENSAGENS_PADRAO[401], 401);
    cabecalhos.Authorization = `Bearer ${token}`;
  }

  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo)
    });
  } catch {
    throw new ErroApi('Não foi possível conectar à API. Verifique se o servidor está rodando.', 0);
  }

  if (resposta.status === 204) return null;
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const mensagem = resposta.status === 401
      ? MENSAGENS_PADRAO[401]
      : dados?.erro ?? MENSAGENS_PADRAO[resposta.status] ?? `Erro inesperado (HTTP ${resposta.status}).`;
    throw new ErroApi(mensagem, resposta.status);
  }
  return dados;
};

export const api = {
  listar: (filtros = {}) => {
    const parametros = new URLSearchParams(Object.entries(filtros).filter(([, valor]) => valor));
    return requisitar(`/jogos?${parametros}`);
  },
  buscar: (id) => requisitar(`/jogos/${id}`),
  criar: (jogo) => requisitar('/jogos', { method: 'POST', corpo: jogo, autenticado: true }),
  atualizar: (id, jogo) => requisitar(`/jogos/${id}`, { method: 'PUT', corpo: jogo, autenticado: true }),
  remover: (id) => requisitar(`/jogos/${id}`, { method: 'DELETE', autenticado: true })
};
