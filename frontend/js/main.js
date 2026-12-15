import { api } from './api.js';
import { entrar, sair, observarUsuario } from './auth.js';

const ANO_MINIMO = 1950;
const GALERIA_MAXIMO = 6; // imagens extras por jogo (o mesmo limite da API)
// Paletas visuais dos cards sem capa (definidas em css/arcade.css).
const PALETAS = ['pacman', 'invaders', 'asteroids', 'donkey', 'frogger', 'galaga',
  'tetris', 'mario', 'zelda', 'sonic', 'streetfighter', 'mortal'];

const state = {
  jogos: [],
  usuario: null,
  busca: '',
  categoria: '',
  plataforma: '',
  ordem: 'titulo:asc',
  categoriasConhecidas: new Set(),
  carregado: false,
  requisicaoLista: 0,
  requisicaoDetalhe: 0,
  jogoParaExcluir: null
};

const $ = (seletor) => document.querySelector(seletor);

const el = {
  grid: $('#gameGrid'),
  status: $('#catalogStatus'),
  retryLoad: $('#retryLoad'),
  emptyState: $('#emptyState'),
  resultCount: $('#resultCount'),
  gameTotal: $('#gameTotal'),
  search: $('#searchInput'),
  clearSearch: $('#clearSearch'),
  category: $('#categoryFilter'),
  platform: $('#platformFilter'),
  sort: $('#sortFilter'),
  themeToggle: $('#themeToggle'),
  btnLogin: $('#btnLogin'),
  userArea: $('#userArea'),
  userPhoto: $('#userPhoto'),
  userInitial: $('#userInitial'),
  userName: $('#userName'),
  userEmail: $('#userEmail'),
  btnLogout: $('#btnLogout'),
  telaLogin: $('#telaLogin'),
  btnLoginTela: $('#btnLoginTela'),
  btnLoginTelaTexto: $('#btnLoginTelaTexto'),
  btnVisitante: $('#btnVisitante'),
  loginAviso: $('#loginAviso'),
  // Partes da página bloqueadas (inert) enquanto a tela de entrada está aberta
  paginaPorTras: [$('.skip-link'), $('.site-header'), $('main'), $('.site-footer')],
  btnNovoJogo: $('#btnNovoJogo'),
  detailModal: $('#gameModal'),
  detailTitle: $('#gameModalTitle'),
  detailBody: $('#detailBody'),
  detailFooter: $('#detailFooter'),
  formModal: $('#formModal'),
  form: $('#gameForm'),
  formTitle: $('#formModalTitle'),
  formKicker: $('#formModalKicker'),
  formAlert: $('#formAlert'),
  btnSalvar: $('#btnSalvar'),
  listaCategorias: $('#listaCategorias'),
  deleteModal: $('#deleteModal'),
  deleteText: $('#deleteModalText'),
  btnConfirmarExclusao: $('#btnConfirmarExclusao'),
  galleryModal: $('#galleryModal'),
  galleryTitle: $('#galleryModalTitle'),
  galleryCarousel: $('#galleryCarousel'),
  gallerySlides: $('#gallerySlides'),
  galleryIndicators: $('#galleryIndicators'),
  galleryCounter: $('#galleryCounter'),
  toastArea: $('#toastArea')
};

const modal = (elemento) => bootstrap.Modal.getOrCreateInstance(elemento);

// ---------- Utilitários ----------

const escapeHtml = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);

const ordenarTextos = (lista) => [...lista].sort((a, b) => a.localeCompare(b, 'pt-BR'));

const souDono = (jogo) => Boolean(state.usuario) && jogo.dono_email === state.usuario.email;

const setStatus = (mensagem, tipo = '') => {
  el.status.className = `catalog-status${tipo ? ` is-${tipo}` : ''}`;
  el.status.textContent = mensagem;
};

const setCarregando = (botao, carregando) => {
  botao.disabled = carregando;
  botao.querySelector('.spinner-border').hidden = !carregando;
};

const mostrarToast = (mensagem, tipo = 'success') => {
  const icone = tipo === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill';
  const toast = document.createElement('div');
  toast.className = `toast arcade-toast is-${tipo}`;
  toast.setAttribute('role', tipo === 'success' ? 'status' : 'alert');
  toast.innerHTML = `<div class="toast-body">
      <i class="bi ${icone}" aria-hidden="true"></i>
      <span>${escapeHtml(mensagem)}</span>
      <button type="button" class="btn-close ms-auto" data-bs-dismiss="toast" aria-label="Fechar aviso"></button>
    </div>`;
  el.toastArea.appendChild(toast);
  toast.addEventListener('hidden.bs.toast', () => toast.remove());
  bootstrap.Toast.getOrCreateInstance(toast, { delay: tipo === 'success' ? 4000 : 7000 }).show();
};

// Trata erros vindos da API. 401 encerra a sessão e leva de volta ao login.
const tratarErro = async (erro) => {
  console.error(erro);
  if (erro.status !== 401) {
    mostrarToast(erro.message, 'error');
    return;
  }
  // 401: a sessão acabou. Fecha os modais, encerra o login e volta para a tela de entrada.
  bootstrap.Modal.getInstance(el.formModal)?.hide();
  bootstrap.Modal.getInstance(el.deleteModal)?.hide();
  sessionStorage.removeItem(CHAVE_VISITANTE);
  await sair().catch(() => {});
  mostrarTelaLogin('Sua sessão expirou. Entre novamente com o Google ou continue sem login.');
};

// ---------- Tema ----------

const aplicarTema = (tema) => {
  const escuro = tema === 'dark';
  document.body.dataset.theme = escuro ? 'dark' : 'light';
  localStorage.setItem('arcade-theme', escuro ? 'dark' : 'light');
  el.themeToggle.setAttribute('aria-pressed', String(escuro));
  el.themeToggle.innerHTML = escuro
    ? '<i class="bi bi-sun-fill" aria-hidden="true"></i><span>Modo claro</span>'
    : '<i class="bi bi-moon-stars-fill" aria-hidden="true"></i><span>Modo escuro</span>';
};

// ---------- Sessão ----------

const CHAVE_VISITANTE = 'arcade-visitante'; // "Continuar sem login" vale até fechar a aba

const mostrarTelaLogin = (aviso = '') => {
  el.loginAviso.textContent = aviso;
  el.loginAviso.hidden = !aviso;
  el.telaLogin.hidden = false;
  el.paginaPorTras.forEach((parte) => { parte.inert = true; });
  document.body.classList.add('com-tela-login');
  if (!el.btnLoginTela.disabled) el.btnLoginTela.focus();
};

const fecharTelaLogin = () => {
  if (el.telaLogin.hidden) return;
  el.telaLogin.hidden = true;
  el.paginaPorTras.forEach((parte) => { parte.inert = false; });
  document.body.classList.remove('com-tela-login');
  $('#heroTitle').focus(); // leva o foco para o início da página
};

const entrarComGoogle = async (botao) => {
  const naTela = botao === el.btnLoginTela;
  if (naTela) setCarregando(botao, true);
  try {
    await entrar(); // o observarUsuario fecha a tela quando o login termina
  } catch (erro) {
    if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(erro.code)) return;
    console.error(erro);
    const mensagem = erro.code === 'auth/popup-blocked'
      ? 'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente de novo.'
      : 'Não foi possível entrar com o Google. Tente novamente.';
    if (naTela) {
      el.loginAviso.textContent = mensagem;
      el.loginAviso.hidden = false;
    } else {
      mostrarToast(mensagem, 'error');
    }
  } finally {
    if (naTela) setCarregando(botao, false);
  }
};

const renderSessao = () => {
  const { usuario } = state;
  el.btnLogin.hidden = Boolean(usuario);
  el.userArea.hidden = !usuario;
  el.btnNovoJogo.hidden = !usuario;
  if (!usuario) return;

  const nome = usuario.displayName || usuario.email;
  el.userName.textContent = nome;
  el.userEmail.textContent = usuario.email;
  el.userArea.title = `${nome} (${usuario.email})`; // no celular o nome fica oculto: aparece ao passar o dedo/mouse
  el.userPhoto.hidden = !usuario.photoURL;
  el.userInitial.hidden = Boolean(usuario.photoURL);
  if (usuario.photoURL) {
    el.userPhoto.src = usuario.photoURL;
    el.userPhoto.alt = `Foto de ${nome}`;
  } else {
    el.userInitial.textContent = nome.charAt(0).toUpperCase();
  }
};

// ---------- Listagem ----------

// Grupos do filtro de plataforma (a primeira regra que combinar vence; o resto vai para "Outras").
const GRUPOS_PLATAFORMA = [
  ['Arcade', /arcade|playchoice|neo ?geo/i],
  ['Nintendo', /nintendo|^n?es$|snes|famicom|game ?boy|wii|switch|virtual boy|game & watch/i],
  ['Sega', /sega|master system|mega drive|genesis|game gear|saturn|dreamcast|sg-1000/i],
  ['Atari', /atari|lynx|jaguar/i],
  ['Outros consoles', /coleco|pc engine|turbografx|intellivision|playstation|xbox|vectrex|odyssey/i],
  ['Computadores', /commodore|amiga|msx|zx|spectrum|apple|amstrad|windows|dos|pc$|linux|mac|electronika/i],
];

const agruparPlataformas = (plataformas) => {
  const grupos = new Map([...GRUPOS_PLATAFORMA.map(([nome]) => [nome, []]), ['Outras', []]]);
  plataformas.forEach((plataforma) => {
    const grupo = GRUPOS_PLATAFORMA.find(([, regra]) => regra.test(plataforma))?.[0] ?? 'Outras';
    grupos.get(grupo).push(plataforma);
  });
  return [...grupos].filter(([, itens]) => itens.length > 0).map(([nome, itens]) => {
    const optgroup = document.createElement('optgroup');
    optgroup.label = nome;
    optgroup.append(...itens.map((p) => new Option(p, p, false, p === state.plataforma)));
    return optgroup;
  });
};

const atualizarFiltros = () => {
  state.jogos.forEach((jogo) => state.categoriasConhecidas.add(jogo.categoria));
  const categorias = ordenarTextos(state.categoriasConhecidas);
  const plataformas = ordenarTextos(new Set(state.jogos.flatMap((jogo) => jogo.plataformas)));

  el.category.replaceChildren(new Option('Todos os gêneros', ''),
    ...categorias.map((c) => new Option(c, c, false, c === state.categoria)));
  if (state.plataforma && !plataformas.includes(state.plataforma)) plataformas.push(state.plataforma);
  el.platform.replaceChildren(new Option('Todas as plataformas', ''), ...agruparPlataformas(plataformas));
  el.listaCategorias.replaceChildren(...categorias.map((c) => new Option(c)));
};

// A plataforma é filtrada no vetor recebido (filter); busca, gênero e ordem vão na query string.
const jogosVisiveis = () => (state.plataforma
  ? state.jogos.filter((jogo) => jogo.plataformas.includes(state.plataforma))
  : state.jogos);

// Capa + imagens extras, na ordem em que aparecem no carrossel.
const imagensDoJogo = (jogo) => [jogo.imagem_url, ...(jogo.galeria ?? [])].filter(Boolean);

const cardJogo = (jogo) => {
  const decada = `${Math.floor(jogo.ano / 10) * 10}s`;
  const chips = jogo.plataformas.slice(0, 2)
    .map((p) => `<span class="platform-chip"><i class="bi bi-controller" aria-hidden="true"></i>${escapeHtml(p)}</span>`)
    .join('');
  const extras = jogo.plataformas.length > 2
    ? `<span class="platform-chip platform-chip-more" aria-label="Mais ${jogo.plataformas.length - 2} plataformas">+${jogo.plataformas.length - 2}</span>`
    : '';
  const imagem = jogo.imagem_url
    ? `<img class="game-image" src="${escapeHtml(jogo.imagem_url)}" alt="Capa de ${escapeHtml(jogo.titulo)}" loading="lazy" decoding="async">`
    : '';
  const totalImagens = imagensDoJogo(jogo).length;
  const abrirGaleria = totalImagens
    ? `<button class="game-art-open" type="button" data-acao="galeria" data-id="${jogo.id}">
        <span class="gallery-badge"><i class="bi bi-images" aria-hidden="true"></i> ${totalImagens}</span>
        <span class="visually-hidden">Ver ${totalImagens} ${totalImagens === 1 ? 'imagem' : 'imagens'} de ${escapeHtml(jogo.titulo)}</span>
      </button>`
    : '';
  const acoesDono = souDono(jogo)
    ? `<div class="owner-actions">
        <button class="btn-owner" type="button" data-acao="editar" data-id="${jogo.id}"><i class="bi bi-pencil-square" aria-hidden="true"></i> Editar<span class="visually-hidden"> ${escapeHtml(jogo.titulo)}</span></button>
        <button class="btn-owner is-danger" type="button" data-acao="excluir" data-id="${jogo.id}"><i class="bi bi-trash3" aria-hidden="true"></i> Excluir<span class="visually-hidden"> ${escapeHtml(jogo.titulo)}</span></button>
      </div>`
    : '';

  return `<div class="col">
    <article class="card game-card h-100${souDono(jogo) ? ' is-mine' : ''}">
      <div class="game-art art-${PALETAS[jogo.id % PALETAS.length]}${jogo.imagem_url ? ' has-image' : ''}">
        <div class="art-top" aria-hidden="true"><span>THE ARCADE ARCHIVE</span><span>${String(jogo.id).padStart(2, '0')}</span></div>
        ${imagem}
        ${abrirGaleria}
        <div class="art-bottom" aria-hidden="true"><span>CLASSIC GAME</span><strong>${escapeHtml(jogo.titulo)}</strong></div>
      </div>
      <div class="card-body game-card-body">
        <div class="game-card-heading"><span class="genre-tag">${escapeHtml(jogo.categoria)}</span><span class="game-year">${jogo.ano}</span></div>
        <p class="game-era">ARQUIVO ${decada}</p>
        <h3 class="card-title">${escapeHtml(jogo.titulo)}</h3>
        <div class="game-platforms" aria-label="Plataformas: ${escapeHtml(jogo.plataformas.join(', '))}">${chips}${extras}</div>
        <p class="card-text game-summary">${escapeHtml(jogo.resumo)}</p>
        <p class="game-owner"><i class="bi bi-person" aria-hidden="true"></i> ${souDono(jogo) ? 'Cadastrado por você' : `por ${escapeHtml(jogo.dono_nome || jogo.dono_email)}`}</p>
        <button class="btn-game-details" type="button" data-acao="detalhes" data-id="${jogo.id}">Ver detalhes<span class="visually-hidden"> de ${escapeHtml(jogo.titulo)}</span> <i class="bi bi-arrow-up-right" aria-hidden="true"></i></button>
        ${acoesDono}
      </div>
    </article>
  </div>`;
};

const renderJogos = () => {
  const jogos = jogosVisiveis();
  el.grid.innerHTML = jogos.map(cardJogo).join('');
  el.emptyState.hidden = jogos.length > 0;
  el.clearSearch.hidden = state.busca.length === 0;
  el.resultCount.textContent = `${jogos.length} ${jogos.length === 1 ? 'jogo encontrado' : 'jogos encontrados'}`;
};

// Cartões "esqueleto" exibidos no primeiro carregamento, enquanto a API responde.
const CARTAO_ESQUELETO = `
  <div class="col" aria-hidden="true">
    <div class="game-card skeleton-card">
      <div class="skeleton-art placeholder-glow"><span class="placeholder w-100 h-100"></span></div>
      <div class="game-card-body placeholder-glow">
        <span class="placeholder col-4 mb-2"></span>
        <span class="placeholder placeholder-lg col-9 mb-2"></span>
        <span class="placeholder col-6 mb-3"></span>
        <span class="placeholder col-12"></span>
        <span class="placeholder col-10 mb-3"></span>
        <span class="placeholder col-5"></span>
      </div>
    </div>
  </div>`;

const carregarJogos = async () => {
  const requisicao = ++state.requisicaoLista;
  const [ordenar, ordem] = state.ordem.split(':');
  el.retryLoad.hidden = true;
  el.emptyState.hidden = true;
  el.grid.setAttribute('aria-busy', 'true');
  // Primeira carga: mostra cartões esqueleto. Nas seguintes (busca, filtros),
  // a lista atual fica esmaecida até chegar a resposta (ver CSS de aria-busy).
  if (!state.carregado) el.grid.innerHTML = CARTAO_ESQUELETO.repeat(8);
  el.resultCount.textContent = 'Carregando catálogo';
  setStatus('Carregando jogos do catálogo...', 'loading');

  try {
    const jogos = await api.listar({ busca: state.busca.trim(), categoria: state.categoria, ordenar, ordem });
    if (requisicao !== state.requisicaoLista) return; // uma busca mais nova já foi disparada
    state.jogos = jogos;
    state.carregado = true;
    if (!state.busca.trim() && !state.categoria) el.gameTotal.textContent = String(jogos.length).padStart(2, '0');
    atualizarFiltros();
    renderJogos();
    setStatus('');
  } catch (erro) {
    if (requisicao !== state.requisicaoLista) return;
    state.jogos = [];
    el.grid.innerHTML = '';
    el.resultCount.textContent = 'Catálogo indisponível';
    setStatus(erro.message, 'error');
    el.retryLoad.hidden = false;
    console.error(erro);
  } finally {
    if (requisicao === state.requisicaoLista) el.grid.removeAttribute('aria-busy');
  }
};

// ---------- Detalhes ----------

const renderDetalhes = (jogo) => {
  el.detailTitle.textContent = jogo.titulo;
  const fato = (rotulo, valor) => `<div><dt>${rotulo}</dt><dd>${escapeHtml(valor || 'Não informado')}</dd></div>`;
  el.detailBody.innerHTML = `<div class="detail-heading-row">
      <span class="genre-tag">${escapeHtml(jogo.categoria)}</span>
      <span class="detail-year">${jogo.ano}</span>
    </div>
    <p class="detail-description">${escapeHtml(jogo.descricao || jogo.resumo)}</p>
    <dl class="detail-facts">
      ${fato('Plataformas', jogo.plataformas.join(', '))}
      ${fato('Desenvolvedora', jogo.desenvolvedora)}
      ${fato('Publicadora', jogo.publicadora)}
      ${fato('Cadastrado por', jogo.dono_nome || jogo.dono_email)}
    </dl>`;
  el.detailFooter.innerHTML = jogo.fonte_url
    ? `<a class="source-link" href="${escapeHtml(jogo.fonte_url)}" target="_blank" rel="noopener noreferrer">Fonte histórica <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i><span class="visually-hidden"> (abre em nova aba)</span></a>`
    : '';
};

const carregarDetalhes = async (id) => {
  const requisicao = ++state.requisicaoDetalhe;
  el.detailTitle.textContent = 'Carregando detalhes';
  el.detailBody.innerHTML = '<div class="detail-loading"><span class="spinner-border" aria-hidden="true"></span><p>Buscando informações do jogo...</p></div>';
  el.detailFooter.innerHTML = '';
  modal(el.detailModal).show();

  try {
    const jogo = await api.buscar(id);
    if (requisicao === state.requisicaoDetalhe) renderDetalhes(jogo);
  } catch (erro) {
    if (requisicao !== state.requisicaoDetalhe) return;
    console.error(erro);
    el.detailTitle.textContent = 'Detalhes indisponíveis';
    el.detailBody.innerHTML = `<div class="detail-error"><p>${escapeHtml(erro.message)}</p>${erro.status === 404 ? '' : '<button class="btn-retry-details" id="retryDetails" type="button">Tentar novamente</button>'}</div>`;
    $('#retryDetails')?.addEventListener('click', () => carregarDetalhes(id));
    if (erro.status === 404) carregarJogos();
  }
};

// ---------- Galeria (carrossel) ----------

const atualizarContadorGaleria = (indice, total) => {
  el.galleryCounter.textContent = `Imagem ${indice + 1} de ${total}`;
};

const abrirGaleria = (jogo) => {
  const imagens = imagensDoJogo(jogo);
  if (!imagens.length) return;
  const titulo = escapeHtml(jogo.titulo);

  bootstrap.Carousel.getInstance(el.galleryCarousel)?.dispose();
  el.galleryTitle.textContent = jogo.titulo;
  el.gallerySlides.innerHTML = imagens.map((url, i) => {
    const descricao = i === 0 && jogo.imagem_url ? `Capa de ${titulo}` : `Imagem ${i + 1} de ${titulo}`;
    return `<div class="carousel-item${i === 0 ? ' active' : ''}" role="group" aria-roledescription="slide" aria-label="${i + 1} de ${imagens.length}">
        <img class="gallery-image" src="${escapeHtml(url)}" alt="${descricao}" decoding="async">
        <p class="gallery-error" hidden>Não foi possível carregar esta imagem.</p>
      </div>`;
  }).join('');
  el.galleryIndicators.innerHTML = imagens.map((_, i) =>
    `<button type="button" data-bs-target="#galleryCarousel" data-bs-slide-to="${i}"${i === 0 ? ' class="active" aria-current="true"' : ''} aria-label="Ir para a imagem ${i + 1}"></button>`
  ).join('');

  // Com uma imagem só, setas e indicadores não fazem sentido.
  const varias = imagens.length > 1;
  el.galleryCarousel.querySelectorAll('.carousel-control-prev, .carousel-control-next, .carousel-indicators')
    .forEach((controle) => { controle.hidden = !varias; });

  bootstrap.Carousel.getOrCreateInstance(el.galleryCarousel, { interval: false, ride: false, touch: true });
  atualizarContadorGaleria(0, imagens.length);
  modal(el.galleryModal).show();
};

// ---------- Formulário (criar e editar) ----------

const CAMPOS = ['titulo', 'ano', 'categoria', 'plataformas', 'resumo', 'descricao',
  'desenvolvedora', 'publicadora', 'imagem_url', 'fonte_url'];

const campo = (nome) => el.form.elements[nome];

const urlValida = (valor) => {
  try {
    return ['http:', 'https:'].includes(new URL(valor).protocol);
  } catch {
    return false;
  }
};

const limparValidacao = () => {
  el.formAlert.hidden = true;
  el.form.querySelectorAll('.is-invalid').forEach((input) => input.classList.remove('is-invalid'));
};

const abrirFormulario = (jogo = null) => {
  el.form.reset();
  limparValidacao();
  campo('ano').max = new Date().getFullYear();
  campo('id').value = jogo?.id ?? '';
  if (jogo) {
    CAMPOS.forEach((nome) => { campo(nome).value = jogo[nome] ?? ''; });
    campo('plataformas').value = jogo.plataformas.join(', ');
    campo('galeria').value = (jogo.galeria ?? []).join('\n');
  }
  el.formKicker.textContent = jogo ? 'EDITANDO REGISTRO' : 'NOVO REGISTRO';
  el.formTitle.textContent = jogo ? `Editar ${jogo.titulo}` : 'Adicionar jogo';
  el.btnSalvar.querySelector('.btn-label').textContent = jogo ? 'Salvar alterações' : 'Adicionar jogo';
  modal(el.formModal).show();
};

// Valida antes de enviar; marca os campos inválidos e devolve os dados limpos (ou null).
const lerFormulario = () => {
  limparValidacao();
  const valor = (nome) => campo(nome).value.trim();
  const ano = Number(valor('ano'));
  const anoMaximo = new Date().getFullYear();
  const invalidos = [];

  if (!valor('titulo')) invalidos.push('titulo');
  if (!Number.isInteger(ano) || ano < ANO_MINIMO || ano > anoMaximo) invalidos.push('ano');
  if (!valor('categoria')) invalidos.push('categoria');
  if (!valor('plataformas').split(',').some((p) => p.trim())) invalidos.push('plataformas');
  if (!valor('resumo')) invalidos.push('resumo');
  ['imagem_url', 'fonte_url'].forEach((nome) => {
    if (valor(nome) && !urlValida(valor(nome))) invalidos.push(nome);
  });
  const galeria = valor('galeria').split('\n').map((url) => url.trim()).filter(Boolean);
  if (galeria.length > GALERIA_MAXIMO || !galeria.every(urlValida)) invalidos.push('galeria');

  campo('ano').nextElementSibling.textContent = `Informe um ano entre ${ANO_MINIMO} e ${anoMaximo}.`;
  invalidos.forEach((nome) => campo(nome).classList.add('is-invalid'));
  if (invalidos.length) {
    campo(invalidos[0]).focus();
    return null;
  }

  return {
    titulo: valor('titulo'),
    ano,
    categoria: valor('categoria'),
    plataformas: valor('plataformas').split(',').map((p) => p.trim()).filter(Boolean),
    resumo: valor('resumo'),
    descricao: valor('descricao'),
    desenvolvedora: valor('desenvolvedora'),
    publicadora: valor('publicadora'),
    imagem_url: valor('imagem_url'),
    fonte_url: valor('fonte_url'),
    galeria
  };
};

const salvarJogo = async (evento) => {
  evento.preventDefault();
  const dados = lerFormulario();
  if (!dados) return;

  const id = campo('id').value;
  setCarregando(el.btnSalvar, true);
  try {
    const jogo = id ? await api.atualizar(id, dados) : await api.criar(dados);
    modal(el.formModal).hide();
    mostrarToast(id ? `"${jogo.titulo}" foi atualizado.` : `"${jogo.titulo}" foi adicionado ao arquivo.`);
    await carregarJogos();
  } catch (erro) {
    if (erro.status === 400) {
      el.formAlert.textContent = erro.message;
      el.formAlert.hidden = false;
      el.formAlert.focus();
    } else {
      await tratarErro(erro);
      if (erro.status === 404 || erro.status === 403) {
        modal(el.formModal).hide();
        await carregarJogos();
      }
    }
  } finally {
    setCarregando(el.btnSalvar, false);
  }
};

// ---------- Exclusão ----------

const pedirExclusao = (jogo) => {
  state.jogoParaExcluir = jogo;
  el.deleteText.textContent = `"${jogo.titulo}" será removido do arquivo. Esta ação não pode ser desfeita.`;
  modal(el.deleteModal).show();
};

const confirmarExclusao = async () => {
  const jogo = state.jogoParaExcluir;
  if (!jogo) return;
  setCarregando(el.btnConfirmarExclusao, true);
  try {
    await api.remover(jogo.id);
    modal(el.deleteModal).hide();
    mostrarToast(`"${jogo.titulo}" foi excluído.`);
    await carregarJogos();
  } catch (erro) {
    modal(el.deleteModal).hide();
    await tratarErro(erro);
    if (erro.status === 404) await carregarJogos();
  } finally {
    setCarregando(el.btnConfirmarExclusao, false);
  }
};

// ---------- Eventos ----------

let temporizadorBusca;
el.search.addEventListener('input', () => {
  state.busca = el.search.value;
  el.clearSearch.hidden = state.busca.length === 0;
  clearTimeout(temporizadorBusca);
  temporizadorBusca = setTimeout(carregarJogos, 300); // espera a pessoa parar de digitar
});
$('#filterForm').addEventListener('submit', (evento) => {
  evento.preventDefault();
  clearTimeout(temporizadorBusca);
  carregarJogos();
});
el.clearSearch.addEventListener('click', () => {
  el.search.value = '';
  state.busca = '';
  carregarJogos();
  el.search.focus();
});
el.category.addEventListener('change', () => {
  state.categoria = el.category.value;
  carregarJogos();
});
el.platform.addEventListener('change', () => {
  state.plataforma = el.platform.value;
  renderJogos();
});
el.sort.addEventListener('change', () => {
  state.ordem = el.sort.value;
  carregarJogos();
});
el.retryLoad.addEventListener('click', carregarJogos);
el.themeToggle.addEventListener('click', () => {
  aplicarTema(document.body.dataset.theme === 'dark' ? 'light' : 'dark');
});

el.grid.addEventListener('click', (evento) => {
  const botao = evento.target.closest('[data-acao]');
  if (!botao) return;
  const jogo = state.jogos.find((item) => item.id === Number(botao.dataset.id));
  if (!jogo) return;
  const acoes = {
    detalhes: () => carregarDetalhes(jogo.id),
    galeria: () => abrirGaleria(jogo),
    editar: () => abrirFormulario(jogo),
    excluir: () => pedirExclusao(jogo)
  };
  acoes[botao.dataset.acao]?.();
});
el.grid.addEventListener('error', (evento) => {
  if (!evento.target.matches('.game-image')) return;
  evento.target.hidden = true;
  evento.target.closest('.game-art')?.classList.remove('has-image');
}, true);

el.galleryCarousel.addEventListener('slid.bs.carousel', (evento) => {
  atualizarContadorGaleria(evento.to, el.gallerySlides.children.length);
});
el.gallerySlides.addEventListener('error', (evento) => {
  if (!evento.target.matches('.gallery-image')) return;
  evento.target.hidden = true;
  evento.target.nextElementSibling.hidden = false;
}, true);

el.detailModal.addEventListener('hidden.bs.modal', () => { state.requisicaoDetalhe += 1; });
el.btnNovoJogo.addEventListener('click', () => abrirFormulario());
el.form.addEventListener('submit', salvarJogo);
el.form.addEventListener('input', (evento) => evento.target.classList.remove('is-invalid'));
el.btnConfirmarExclusao.addEventListener('click', confirmarExclusao);
el.deleteModal.addEventListener('hidden.bs.modal', () => { state.jogoParaExcluir = null; });

el.btnLogin.addEventListener('click', () => entrarComGoogle(el.btnLogin));
el.btnLoginTela.addEventListener('click', () => entrarComGoogle(el.btnLoginTela));
el.btnVisitante.addEventListener('click', () => {
  sessionStorage.setItem(CHAVE_VISITANTE, '1');
  fecharTelaLogin();
});
el.btnLogout.addEventListener('click', async () => {
  sessionStorage.removeItem(CHAVE_VISITANTE);
  await sair();
  mostrarTelaLogin('Você saiu da sua conta.');
});

observarUsuario((usuario) => {
  const mudouUsuario = state.usuario?.uid !== usuario?.uid;
  state.usuario = usuario;
  el.btnLogin.disabled = false;
  el.btnLoginTela.disabled = false;
  el.btnLoginTelaTexto.textContent = 'Entrar com Google';
  renderSessao();
  if (usuario || sessionStorage.getItem(CHAVE_VISITANTE)) fecharTelaLogin();
  else mostrarTelaLogin(el.loginAviso.hidden ? '' : el.loginAviso.textContent);
  if (mudouUsuario && state.carregado) renderJogos(); // mostra/oculta os botões de dono
});

// ---------- Início ----------

aplicarTema(localStorage.getItem('arcade-theme') || 'dark');
if (!el.telaLogin.hidden) mostrarTelaLogin(); // bloqueia a página até a escolha
carregarJogos();
