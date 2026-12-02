/**
 * Lumina — Lógica da Página Inicial (index.html)
 * Carrega pesquisas em destaque do backend e gerencia busca e carrossel.
 */
const esc = LuminaAPI.escapar;
const CARD_GRADIENTS = [
  { thumb: 'linear-gradient(135deg,#3B2F2A,#5A3E35)', avatar: 'linear-gradient(135deg,#C47B5A,#8B4A2F)' },
  { thumb: 'linear-gradient(135deg,#1E2A35,#2C4050)', avatar: 'linear-gradient(135deg,#6B8E6B,#3A5A3A)' },
  { thumb: 'linear-gradient(135deg,#2A2835,#3A3650)', avatar: 'linear-gradient(135deg,#8B7BA0,#5A4A70)' },
  { thumb: 'linear-gradient(135deg,#352A1E,#50401C)', avatar: 'linear-gradient(135deg,#7A9E6A,#4A6E3A)' },
  { thumb: 'linear-gradient(135deg,#2A2A35,#1A3530)', avatar: 'linear-gradient(135deg,#A08060,#705030)' },
  { thumb: 'linear-gradient(135deg,#35201A,#502018)', avatar: 'linear-gradient(135deg,#C4A060,#8A6030)' }
];

function renderizarDestaques(artigos) {
  const track = document.getElementById('carouselTrack');
  if (!track || !Array.isArray(artigos) || artigos.length === 0) return;

  track.innerHTML = artigos.map((art, idx) => {
    const grad = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
    const tagPrincipal = (art.palavrasChave && art.palavrasChave.split(',')[0]) || art.areaAtuacao || 'Pesquisa';
    return `
      <article class="research-card" onclick="window.location.href='artigo.html?id=${art.id}'">
        <div class="card-thumb">
          <div class="card-thumb-img" style="background: ${grad.thumb};"></div>
          <div class="card-area"><span class="tag">${esc(tagPrincipal)}</span></div>
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(art.titulo)}</h3>
          <p class="card-abstract">${esc(art.descricao || art.resumo || '')}</p>
          <div class="card-author">
            <div class="author-avatar" style="background: ${grad.avatar};"></div>
            <div class="author-info">
              <div class="author-name">${esc(art.autoraNome)}</div>
              <div class="author-field">${esc(art.areaAtuacao)} · ${esc(art.autoraInstituicao)}</div>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

document.addEventListener('DOMContentLoaded', async () => {
  // Header scroll behavior
  const header = document.getElementById('siteHeader');
  if (header) {
    window.addEventListener('scroll', () => {
      header.classList.toggle('scrolled', window.scrollY > 60);
    }, { passive: true });
  }

  // Hero search bar
  const searchInput = document.querySelector('.search-input');
  const searchBtn = document.querySelector('.search-btn');
  if (searchBtn && searchInput) {
    const dispararBusca = () => {
      const q = searchInput.value.trim();
      window.location.href = q ? `pesquisa.html?busca=${encodeURIComponent(q)}` : 'pesquisa.html';
    };
    searchBtn.onclick = dispararBusca;
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') dispararBusca();
    });
  }

  // Carousel drag-to-scroll
  const track = document.getElementById('carouselTrack');
  if (track) {
    let isDown = false, startX, scrollLeft;
    track.addEventListener('mousedown', e => {
      isDown = true;
      track.style.cursor = 'grabbing';
      startX = e.pageX - track.offsetLeft;
      scrollLeft = track.scrollLeft;
    });
    track.addEventListener('mouseleave', () => { isDown = false; track.style.cursor = 'grab'; });
    track.addEventListener('mouseup', () => { isDown = false; track.style.cursor = 'grab'; });
    track.addEventListener('mousemove', e => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - track.offsetLeft;
      track.scrollLeft = scrollLeft - (x - startX) * 1.4;
    });
  }

  // Carrega destaques do backend
  const res = await LuminaAPI.get('/artigos?destaque=true');
  if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
    renderizarDestaques(res.data);
  }
});
