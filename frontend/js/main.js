const state = {
  games: [],
  query: '',
  category: 'all',
  platform: 'all',
  detailRequest: 0,
};

const elements = {
  grid: document.querySelector('#gameGrid'),
  status: document.querySelector('#catalogStatus'),
  retryLoad: document.querySelector('#retryLoad'),
  emptyState: document.querySelector('#emptyState'),
  resultCount: document.querySelector('#resultCount'),
  gameTotal: document.querySelector('#gameTotal'),
  search: document.querySelector('#searchInput'),
  clearSearch: document.querySelector('#clearSearch'),
  category: document.querySelector('#categoryFilter'),
  platform: document.querySelector('#platformFilter'),
  modal: document.querySelector('#gameModal'),
  modalTitle: document.querySelector('#gameModalTitle'),
  detailBody: document.querySelector('#detailBody'),
  detailFooter: document.querySelector('#detailFooter'),
  themeToggle: document.querySelector('#themeToggle'),
};

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.body.dataset.theme = isDark ? 'dark' : 'light';
  localStorage.setItem('arcade-theme', isDark ? 'dark' : 'light');
  elements.themeToggle.setAttribute('aria-pressed', String(isDark));
  elements.themeToggle.innerHTML = isDark
    ? '<i class="bi bi-sun-fill" aria-hidden="true"></i><span>Modo claro</span>'
    : '<i class="bi bi-moon-stars-fill" aria-hidden="true"></i><span>Modo escuro</span>';
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function setStatus(message, kind = '') {
  elements.status.className = `catalog-status${kind ? ` is-${kind}` : ''}`;
  elements.status.textContent = message;
}

function populateFilters() {
  const categories = [...new Set(state.games.map((game) => game.category))].sort((first, second) => first.localeCompare(second, 'pt-BR'));
  const platforms = [...new Set(state.games.flatMap((game) => game.platforms))].sort((first, second) => first.localeCompare(second, 'pt-BR'));

  elements.category.innerHTML = '<option value="all">Todos os gêneros</option>';
  elements.platform.innerHTML = '<option value="all">Todas as plataformas</option>';
  categories.forEach((category) => elements.category.add(new Option(category, category)));
  platforms.forEach((platform) => elements.platform.add(new Option(platform, platform)));
}

function getFilteredGames() {
  const query = state.query.trim().toLocaleLowerCase('pt-BR');
  return state.games.filter((game) => {
    const searchable = [game.title, game.category, game.summary, ...game.platforms, String(game.year)].join(' ').toLocaleLowerCase('pt-BR');
    const matchesQuery = !query || searchable.includes(query);
    const matchesCategory = state.category === 'all' || game.category === state.category;
    const matchesPlatform = state.platform === 'all' || game.platforms.includes(state.platform);
    return matchesQuery && matchesCategory && matchesPlatform;
  });
}

function gameCard(game, index) {
  const decade = `${Math.floor(Number(game.year) / 10) * 10}s`;
  const platformChips = game.platforms.slice(0, 2)
    .map((platform) => `<span class="platform-chip"><i class="bi bi-controller" aria-hidden="true"></i>${escapeHtml(platform)}</span>`)
    .join('');
  const extraPlatforms = game.platforms.length > 2
    ? `<span class="platform-chip platform-chip-more" aria-label="Mais ${game.platforms.length - 2} plataformas">+${game.platforms.length - 2}</span>`
    : '';
  const imageMarkup = game.image
    ? `<img class="game-image" src="${escapeHtml(game.image)}" alt="Capa de ${escapeHtml(game.title)}" loading="lazy" decoding="async">`
    : '';
  return `<div class="col">
    <article class="card game-card h-100">
      <div class="game-art art-${escapeHtml(game.art)}${game.image ? ' has-image' : ''}>
        <div class="art-top" aria-hidden="true"><span>THE ARCADE ARCHIVE</span><span>${String(index + 1).padStart(2, '0')}</span></div>
        ${imageMarkup}
        <div class="art-bottom" aria-hidden="true"><span>CLASSIC GAME</span><strong>${escapeHtml(game.title)}</strong></div>
      </div>
      <div class="card-body game-card-body">
        <div class="game-card-heading"><span class="genre-tag">${escapeHtml(game.category)}</span><span class="game-year">${Number(game.year)}</span></div>
        <p class="game-era">ARQUIVO ${decade}</p>
        <h3 class="card-title">${escapeHtml(game.title)}</h3>
        <div class="game-platforms" aria-label="Plataformas: ${escapeHtml(game.platforms.join(', '))}">${platformChips}${extraPlatforms}</div>
        <p class="card-text game-summary">${escapeHtml(game.summary)}</p>
        <button class="btn-game-details" type="button" data-game-id="${escapeHtml(game.id)}" data-bs-toggle="modal" data-bs-target="#gameModal">Ver detalhes <i class="bi bi-arrow-up-right" aria-hidden="true"></i></button>
      </div>
    </article>
  </div>`;
}

elements.grid.addEventListener('error', (event) => {
  if (!event.target.matches('.game-image')) return;
  event.target.hidden = true;
  event.target.closest('.game-art')?.classList.remove('has-image');
}, true);

function renderGames() {
  const games = getFilteredGames();
  elements.grid.innerHTML = games.map(gameCard).join('');
  elements.emptyState.hidden = games.length > 0;
  elements.clearSearch.hidden = state.query.length === 0;
  elements.gameTotal.textContent = String(state.games.length).padStart(2, '0');
  elements.resultCount.textContent = `${games.length} ${games.length === 1 ? 'jogo encontrado' : 'jogos encontrados'}`;
}

async function loadGames() {
  elements.retryLoad.hidden = true;
  elements.emptyState.hidden = true;
  elements.grid.innerHTML = '';
  elements.gameTotal.textContent = '--';
  elements.resultCount.textContent = 'Carregando catálogo';
  setStatus('Carregando jogos do catálogo...', 'loading');

  try {
    const response = await fetch(`data/games.json?request=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Falha HTTP ${response.status}`);
    const games = await response.json();
    if (!Array.isArray(games) || games.length < 8) throw new Error('O catálogo não contém os oito itens mínimos da atividade.');
    state.games = games;
    populateFilters();
    renderGames();
    setStatus(`${games.length} jogos carregados por requisição AJAX.`, 'success');
  } catch (error) {
    elements.resultCount.textContent = 'Catálogo indisponível';
    setStatus('Não foi possível carregar os jogos. Confira o servidor e tente novamente.', 'error');
    elements.retryLoad.hidden = false;
    console.error('Falha ao carregar data/games.json:', error);
  }
}

function showDetailLoading() {
  elements.modalTitle.textContent = 'Carregando detalhes';
  elements.detailBody.innerHTML = '<div class="detail-loading"><span class="spinner-border" aria-hidden="true"></span><p>Buscando informações do jogo...</p></div>';
  elements.detailFooter.innerHTML = '';
}

function renderDetails(game, details) {
  elements.modalTitle.textContent = game.title;
  const platforms = (details.platforms || game.platforms).map(escapeHtml).join(', ');
  elements.detailBody.innerHTML = `<div class="detail-heading-row">
      <span class="genre-tag">${escapeHtml(game.category)}</span>
      <span class="detail-year">${Number(details.year || game.year)}</span>
    </div>
    <p class="detail-description">${escapeHtml(details.description)}</p>
    <dl class="detail-facts">
      <div><dt>Plataformas</dt><dd>${platforms}</dd></div>
      <div><dt>Desenvolvedora</dt><dd>${escapeHtml(details.developer)}</dd></div>
      <div><dt>Publicadora</dt><dd>${escapeHtml(details.publisher)}</dd></div>
      <div><dt>Gênero</dt><dd>${escapeHtml(game.category)}</dd></div>
    </dl>`;
  elements.detailFooter.innerHTML = `<a class="source-link" href="${escapeHtml(details.source)}" target="_blank" rel="noopener noreferrer">Fonte histórica <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i></a>`;
}

function showDetailError(game, requestId) {
  if (requestId !== state.detailRequest) return;
  elements.modalTitle.textContent = 'Detalhes indisponíveis';
  elements.detailBody.innerHTML = '<div class="detail-error"><p>Não foi possível carregar os detalhes deste jogo.</p><button class="btn-retry-details" id="retryDetails" type="button">Tentar novamente</button></div>';
  elements.detailFooter.innerHTML = '';
  document.querySelector('#retryDetails').addEventListener('click', () => loadDetails(game));
}

async function loadDetails(game) {
  const requestId = ++state.detailRequest;
  showDetailLoading();
  try {
    const response = await fetch(`data/details.json?game=${encodeURIComponent(game.id)}&request=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Falha HTTP ${response.status}`);
    const details = await response.json();
    const selectedDetails = details.find((item) => item.id === game.id);
    if (!selectedDetails) throw new Error('Detalhes do jogo não encontrados.');
    if (requestId === state.detailRequest) renderDetails(game, selectedDetails);
  } catch (error) {
    showDetailError(game, requestId);
    console.error(`Falha ao carregar detalhes de ${game.title}:`, error);
  }
}

document.querySelector('#filterForm').addEventListener('submit', (event) => event.preventDefault());
elements.search.addEventListener('input', () => {
  state.query = elements.search.value;
  renderGames();
});
elements.category.addEventListener('change', () => {
  state.category = elements.category.value;
  renderGames();
});
elements.platform.addEventListener('change', () => {
  state.platform = elements.platform.value;
  renderGames();
});
elements.clearSearch.addEventListener('click', () => {
  elements.search.value = '';
  state.query = '';
  renderGames();
  elements.search.focus();
});
elements.themeToggle.addEventListener('click', () => {
  applyTheme(document.body.dataset.theme === 'dark' ? 'light' : 'dark');
});
elements.retryLoad.addEventListener('click', loadGames);
elements.grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-game-id]');
  if (!button) return;
  const game = state.games.find((item) => item.id === button.dataset.gameId);
  if (game) loadDetails(game);
});
elements.modal.addEventListener('hidden.bs.modal', () => {
  state.detailRequest += 1;
});

applyTheme(localStorage.getItem('arcade-theme') || 'dark');
loadGames();

