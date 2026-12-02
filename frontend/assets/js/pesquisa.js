/**
 * Lumina — Lógica da Página de Pesquisa e Catálogo de Artigos (pesquisa.html)
 * Consome GET /api/artigos e realiza filtragem e ordenação dinâmicas.
 */
const esc = LuminaAPI.escapar;
let todosArtigos = [];
let areaSelecionada = 'Todas';
let timerBusca;

const AVATAR_COLORS = [
  'linear-gradient(135deg,#C47B5A,#8B4A2F)',
  'linear-gradient(135deg,#6B8E6B,#3A5A3A)',
  'linear-gradient(135deg,#8B7BA0,#5A4A70)',
  'linear-gradient(135deg,#7A9E6A,#4A6E3A)',
  'linear-gradient(135deg,#A08060,#705030)',
  'linear-gradient(135deg,#C4A060,#8A6030)'
];

function obterClasseStatus(status) {
  const s = (status || '').toUpperCase();
  if (s.includes('CONCLU')) return { cls: 'status-concluida', label: 'Concluída' };
  if (s.includes('ENCERR')) return { cls: 'status-encerrada', label: 'Encerrada' };
  return { cls: 'status-andamento', label: 'Em andamento' };
}

function renderizarArtigos(lista) {
  const container = document.querySelector('.research-list');
  const countEl = document.querySelector('.result-count strong');
  if (countEl) countEl.textContent = lista.length;
  if (!container) return;

  if (lista.length === 0) {
    container.innerHTML = `
      <div style="background: var(--white); border: 1px solid var(--line); border-radius: 14px; padding: 48px 24px; text-align: center; color: var(--muted);">
        Nenhuma publicação encontrada para os filtros selecionados.
      </div>
    `;
    return;
  }
  container.innerHTML = lista.map((art, idx) => {
    const st = obterClasseStatus(art.status);
    const avBg = AVATAR_COLORS[idx % AVATAR_COLORS.length];
    const keywords = (art.palavrasChave || '')
      .split(',')
      .map(k => k.trim())
      .filter(Boolean)
      .map(k => `<span class="keyword-chip">${esc(k)}</span>`)
      .join('');

    const botaoApoio = st.cls === 'status-encerrada'
      ? `<button class="btn-support" style="background:var(--cream-dark);color:var(--muted);" onclick="window.location.href='artigo.html?id=${art.id}'; event.stopPropagation();">Ver artigo</button>`
      : `<button class="btn-support" onclick="window.location.href='artigo.html?id=${art.id}'; event.stopPropagation();">
           <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
             <line x1="12" y1="1" x2="12" y2="23" />
             <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
           </svg>
           Apoiar
         </button>`;

    return `
      <article class="research-item" onclick="window.location.href='artigo.html?id=${art.id}'">
        <div>
          <div class="item-meta-top">
            <span class="item-status ${st.cls}">${st.label}</span>
            <span class="item-area">${esc(art.areaAtuacao || 'Ciência')}</span>
            <span class="item-date">· ${esc(art.dataFormatada || '')}</span>
          </div>
          <h2 class="item-title">${esc(art.titulo)}</h2>
          <p class="item-abstract">${esc(art.resumo || art.descricao || '')}</p>
          <div class="item-keywords">${keywords}</div>
          <div class="item-author">
            <div class="item-author-avatar" style="background: ${avBg}; border-radius:50%; width:26px; height:26px; flex-shrink:0;"></div>
            <span class="item-author-name">${esc(art.autoraNome)}</span>
            <span class="item-author-sep">·</span>
            <span class="item-author-inst">${esc(art.autoraInstituicao)} — ${esc(art.areaAtuacao || '')}</span>
          </div>
        </div>
        <div class="item-aside">
          <div class="item-stats">
            <div class="item-stat">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              ${Number(art.visualizacoes || 0).toLocaleString('pt-BR')} views
            </div>
            <div class="item-stat">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              ${art.totalComentarios || 0} comentários
            </div>
          </div>
          ${art.metaAtiva ? `
            <div class="funding-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
              Meta ativa
            </div>` : ''}
          ${botaoApoio}
        </div>
      </article>
    `;
  }).join('');
}

// Busca no servidor já com o texto e a área escolhidos
async function carregarArtigos() {
  const params = new URLSearchParams();
  const termo = (document.querySelector('.search-bar-input')?.value || '').trim();

  if (termo) params.set('busca', termo);
  if (areaSelecionada !== 'Todas') params.set('area', areaSelecionada);

  const meta = document.querySelector('input[name="financ"]:checked')?.dataset.meta;
  if (meta) params.set('comMeta', meta);

  const query = params.toString();
  const res = await LuminaAPI.get('/artigos' + (query ? '?' + query : ''));

  if (!res.ok || !Array.isArray(res.data)) return;

  todosArtigos = res.data;
  aplicarFiltrosLocais();
}

function passaFiltrosSidebar(art) {
  const marcados = (attr) =>
    [...document.querySelectorAll(`.sidebar input[${attr}]:checked`)].map(i => i.getAttribute(attr));

  // Status (obterClasseStatus já normaliza o texto do banco)
  const status = marcados('data-status');
  if (status.length && !status.includes(obterClasseStatus(art.status).cls)) return false;

  // Instituição
  const insts = marcados('data-inst').map(s => s.toLowerCase());
  if (insts.length && !insts.some(i => (art.autoraInstituicao || '').toLowerCase().includes(i))) return false;

  // Data de publicação (marcados = OU entre si)
  const periodos = marcados('data-periodo');
  if (periodos.length) {
    const data = new Date(String(art.dataPublicacao).slice(0, 10) + 'T00:00:00');
    const dias = (Date.now() - data) / 86400000;
    const ok = periodos.some(p =>
      (p === 'mes' && dias <= 30) ||
      (p === '6meses' && dias <= 183) ||
      (p === 'ano' && dias <= 365) ||
      (p === 'antigo' && dias > 365));
    if (!ok) return false;
  }

  // Visualizações mínimas
  const minViews = Number(document.querySelector('.range-views')?.value || 0);
  if ((art.visualizacoes || 0) < minViews) return false;

  // Intervalo de datas da busca avançada (yyyy-mm-dd compara certo como texto)
  const de = document.getElementById('advDe')?.value;
  const ate = document.getElementById('advAte')?.value;
  const dataArt = String(art.dataPublicacao).slice(0, 10);
  if (de && dataArt < de) return false;
  if (ate && dataArt > ate) return false;

  return true;
}

const NOMES_STATUS = {
  'status-andamento': 'Em andamento',
  'status-concluida': 'Concluída',
  'status-encerrada': 'Encerrada'
};
const NOMES_PERIODO = {
  mes: 'Último mês',
  '6meses': 'Últimos 6 meses',
  ano: 'Último ano',
  antigo: 'Mais de 1 ano'
};

// Lê o estado atual dos filtros e desenha um chip para cada um que estiver ligado.
// "servidor: true" significa que, ao remover, precisa buscar de novo na API.
function renderizarFiltrosAtivos() {
  const box = document.getElementById('activeFilters');
  if (!box) return;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const itens = [];

  // Texto digitado na busca
  const termo = ($('.search-bar-input')?.value || '').trim();
  if (termo) {
    itens.push({
      texto: '"' + termo + '"', servidor: true,
      remover: () => { $('.search-bar-input').value = ''; }
    });
  }

  // Área
  if (areaSelecionada !== 'Todas') {
    itens.push({
      texto: areaSelecionada, servidor: true, remover: () => {
        areaSelecionada = 'Todas';
        $$('.area-chip').forEach((c, i) => c.classList.toggle('active', i === 0));
        const sel = document.getElementById('advArea');
        if (sel) sel.value = 'Todas';
      }
    });
  }

  // Status: só vira chip quando nem todos estão marcados (todos marcados = sem filtro)
  const stBoxes = $$('.sidebar input[data-status]');
  const stMarcados = stBoxes.filter(c => c.checked);
  if (stMarcados.length && stMarcados.length < stBoxes.length) {
    stMarcados.forEach(cb => itens.push({
      texto: NOMES_STATUS[cb.dataset.status], servidor: false,
      remover: () => {
        cb.checked = false;
        // se não sobrou nenhum, volta ao estado padrão (todos marcados)
        if (!stBoxes.some(c => c.checked)) stBoxes.forEach(c => c.checked = true);
        const sel = document.getElementById('advStatus');
        if (sel) sel.value = '';
      }
    }));
  }

  // Período
  $$('.sidebar input[data-periodo]:checked').forEach(cb => itens.push({
    texto: NOMES_PERIODO[cb.dataset.periodo], servidor: false,
    remover: () => { cb.checked = false; }
  }));

  // Instituição
  $$('.sidebar input[data-inst]:checked').forEach(cb => itens.push({
    texto: cb.dataset.inst, servidor: false,
    remover: () => { cb.checked = false; }
  }));

  // Suporte financeiro
  const meta = $('input[name="financ"]:checked')?.dataset.meta;
  if (meta) {
    itens.push({
      texto: meta === 'true' ? 'Com meta de financiamento' : 'Sem financiamento',
      servidor: true,
      remover: () => { $('input[name="financ"][data-meta=""]').checked = true; }
    });
  }

  // Visualizações mínimas
  const range = $('.range-views');
  if (range && Number(range.value) > 0) {
    itens.push({
      texto: Number(range.value).toLocaleString('pt-BR') + '+ visualizações', servidor: false,
      remover: () => {
        range.value = 0;
        const v = $('.range-valor');
        if (v) v.textContent = 'Qualquer';
      }
    });
  }

  // Datas da busca avançada
  const fmt = (iso) => iso.split('-').reverse().join('/');
  const de = document.getElementById('advDe');
  const ate = document.getElementById('advAte');
  if (de?.value) itens.push({ texto: 'Desde ' + fmt(de.value), servidor: false, remover: () => { de.value = ''; } });
  if (ate?.value) itens.push({ texto: 'Até ' + fmt(ate.value), servidor: false, remover: () => { ate.value = ''; } });

  // Desenho (createElement e textContent, porque o termo de busca vem do usuário)
  box.innerHTML = '';
  if (!itens.length) return;

  const rotulo = document.createElement('span');
  rotulo.style.cssText = 'font-size:12px;color:var(--muted);';
  rotulo.textContent = 'Filtros ativos:';
  box.appendChild(rotulo);

  itens.forEach(it => {
    const chip = document.createElement('div');
    chip.className = 'active-filter-chip';
    chip.append(it.texto + ' ');

    const btn = document.createElement('button');
    btn.textContent = '×';
    btn.setAttribute('aria-label', 'Remover filtro ' + it.texto);
    btn.addEventListener('click', () => {
      it.remover();
      if (it.servidor) carregarArtigos(); else aplicarFiltrosLocais();
    });

    chip.appendChild(btn);
    box.appendChild(chip);
  });
}

function aplicarFiltrosLocais() {

  renderizarFiltrosAtivos();

  const sortVal = document.querySelector('.sort-select')?.value || '';

  let filtrados = todosArtigos.filter(passaFiltrosSidebar);

  switch (sortVal) {
    case 'recentes':
      // yyyy-mm-dd ordena certo como texto
      filtrados.sort((a, b) => String(b.dataPublicacao).localeCompare(String(a.dataPublicacao)));
      break;

    case 'visualizados':
      filtrados.sort((a, b) => (b.visualizacoes || 0) - (a.visualizacoes || 0));
      break;

    case 'apoiados':
      filtrados.sort((a, b) => Number(b.totalArrecadado || 0) - Number(a.totalArrecadado || 0));
      break;

    case 'relevancia': {
      // Só faz sentido quando há texto buscado: título pesa mais que palavra-chave, que pesa mais que resumo
      const termo = (document.querySelector('.search-bar-input')?.value || '').trim().toLowerCase();
      if (termo) {
        const pontos = (a) =>
          ((a.titulo || '').toLowerCase().includes(termo) ? 3 : 0) +
          ((a.palavrasChave || '').toLowerCase().includes(termo) ? 2 : 0) +
          ((a.resumo || '').toLowerCase().includes(termo) ? 1 : 0);
        filtrados.sort((a, b) => pontos(b) - pontos(a));
      }
      break;
    }
  }

  renderizarArtigos(filtrados);
}

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const buscaInicial = params.get('busca') || '';
  const searchInput = document.querySelector('.search-bar-input');
  if (searchInput && buscaInicial) {
    searchInput.value = buscaInicial;
  }

  // Painel de busca avançada: o select de área nasce dos chips que já existem
  const advArea = document.getElementById('advArea');
  document.querySelectorAll('.area-chip').forEach(chip => {
    const c = chip.cloneNode(true);
    c.querySelectorAll('.area-chip-count').forEach(s => s.remove());
    const nome = c.textContent.trim();
    advArea.add(new Option(nome, nome));
  });

  document.querySelector('.search-bar-adv').addEventListener('click', () =>
    document.getElementById('advPanel').classList.toggle('open'));

  // Escolher a área aqui equivale a clicar no chip
  advArea.addEventListener('change', () => {
    [...document.querySelectorAll('.area-chip')]
      .find(c => c.textContent.trim().startsWith(advArea.value))?.click();
  });

  // Escolher o status aqui marca os checkboxes da sidebar
  document.getElementById('advStatus').addEventListener('change', e => {
    document.querySelectorAll('.sidebar input[data-status]').forEach(cb => {
      cb.checked = !e.target.value || cb.dataset.status === e.target.value;
    });
    aplicarFiltrosLocais();
  });

  ['advDe', 'advAte'].forEach(id =>
    document.getElementById(id).addEventListener('change', aplicarFiltrosLocais));

  // Eventos dos chips de área
  document.querySelectorAll('.area-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.area-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      const clone = chip.cloneNode(true);
      clone.querySelectorAll('.area-chip-count').forEach(s => s.remove());
      areaSelecionada = clone.textContent.trim();
      advArea.value = areaSelecionada;
      carregarArtigos();
    });
  });

  // Busca por texto e botão
  const searchBtn = document.querySelector('.search-bar-btn');
  if (searchBtn) searchBtn.addEventListener('click', carregarArtigos);
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(timerBusca);
      timerBusca = setTimeout(carregarArtigos, 300);
    });
    searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') carregarArtigos(); });
  }

  // Ordenação
  const sortSelect = document.querySelector('.sort-select');
  if (sortSelect) sortSelect.addEventListener('change', aplicarFiltrosLocais);

  // Botão limpar filtros
  const clearBtn = document.querySelector('.filter-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      areaSelecionada = 'Todas';
      document.querySelectorAll('.area-chip').forEach((c, i) => c.classList.toggle('active', i === 0));
      document.querySelectorAll('.sidebar input[data-status]').forEach(c => c.checked = true);
      document.querySelectorAll('.sidebar input[data-periodo], .sidebar input[data-inst]').forEach(c => c.checked = false);
      document.querySelector('input[name="financ"][data-meta=""]').checked = true;
      if (range) { range.value = 0; if (rangeValor) rangeValor.textContent = 'Qualquer'; }
      carregarArtigos();
    });
  }

  // Status, data e instituição: só refiltra no cliente
  document.querySelectorAll('.sidebar input[type="checkbox"]').forEach(cb =>
    cb.addEventListener('change', aplicarFiltrosLocais));

  // Suporte financeiro: precisa do servidor
  document.querySelectorAll('input[name="financ"]').forEach(r =>
    r.addEventListener('change', carregarArtigos));

  // Visualizações
  const range = document.querySelector('.range-views');
  const rangeValor = document.querySelector('.range-valor');
  if (range) {
    range.addEventListener('input', () => {
      if (rangeValor) rangeValor.textContent = range.value > 0
        ? Number(range.value).toLocaleString('pt-BR') + '+' : 'Qualquer';
      aplicarFiltrosLocais();
    });
  }

  advArea.value = 'Todas';
  document.getElementById('advStatus').value = '';
  document.getElementById('advDe').value = '';
  document.getElementById('advAte').value = '';

  // Se a sidebar for maior que a tela, o "top" vira negativo: ela rola junto
  // com a página e só gruda quando o final dela encosta na base da tela.
  // Se couber inteira, continua colada no topo como antes.
  const sidebar = document.querySelector('.sidebar');
  function ajustarSidebar() {
    if (!sidebar) return;
    const topoPadrao = 80;
    const folgaInferior = 24;
    const sobra = window.innerHeight - sidebar.offsetHeight - folgaInferior;
    sidebar.style.top = Math.min(topoPadrao, sobra) + 'px';
  }
  ajustarSidebar();
  window.addEventListener('resize', ajustarSidebar);
  if (sidebar && window.ResizeObserver) new ResizeObserver(ajustarSidebar).observe(sidebar);

  carregarArtigos();
});
