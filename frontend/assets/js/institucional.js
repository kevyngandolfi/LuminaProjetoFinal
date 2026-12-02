/**
 * Lumina — Lógica das Páginas Institucionais (contato.html, quem-somos.html, doacao-sucesso.html)
 */

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener('DOMContentLoaded', async () => {
  // 1. Formulário de Contato (contato.html)
  const contactForm = document.getElementById('contactForm') || document.querySelector('main form');
  if (contactForm && window.location.pathname.includes('contato')) {
    contactForm.removeAttribute('onsubmit');
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const inputs = contactForm.querySelectorAll('input');
      const textarea = contactForm.querySelector('textarea');
      const nome = inputs[0]?.value.trim() || '';
      const email = inputs[1]?.value.trim() || '';
      const mensagem = textarea?.value.trim() || '';

      const res = await LuminaAPI.post('/contato', { nome, email, mensagem });
      alert(res.data?.mensagem || 'Mensagem enviada com sucesso! Nossa equipe responderá em breve.');
      contactForm.reset();
    });
  }

  // 2. Página de Confirmação de Doação (doacao-sucesso.html)
  if (window.location.pathname.includes('doacao-sucesso')) {
    const params = new URLSearchParams(window.location.search);
    const artigoId = params.get('artigoId') || '1';
    const valor = params.get('valor') || '0';
    const autora = params.get('autora') || 'Pesquisadora';
    const txid = params.get('txid') || ('LUMINA' + Date.now());
    const crc = params.get('crc') || 'BACEN';
    const cpf = params.get('cpf') || '***.456.789-**';

    const valorNum = Number(valor || 0);
    const valorFormatado = valorNum.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const descEl = document.getElementById('receiptSubtitle') || document.querySelector('.success-container p');
    if (descEl) {
      descEl.innerHTML = `Obrigado! O seu apoio financeiro de <strong>R$ ${escapeHtml(valorFormatado)}</strong> vai ajudar diretamente <strong>${escapeHtml(autora)}</strong> a bater a meta da pesquisa.`;
    }

    const recValor = document.getElementById('recValor');
    const recAutora = document.getElementById('recAutora');
    const recArtigo = document.getElementById('recArtigo');
    const recCpf = document.getElementById('recCpf');
    const recTxid = document.getElementById('recTxid');
    const recCrc = document.getElementById('recCrc');
    const recData = document.getElementById('recData');

    if (recValor) recValor.textContent = `R$ ${valorFormatado}`;
    if (recAutora) recAutora.textContent = autora;
    if (recCpf) recCpf.textContent = cpf;
    if (recTxid) recTxid.textContent = txid;
    if (recCrc) recCrc.textContent = `EMV BRCode · CRC16-CCITT #${crc}`;
    if (recData) {
      recData.textContent = new Date().toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }

    const backLink = document.getElementById('backToArticleBtn') || document.querySelector('.success-container a.btn-submit');
    if (backLink && artigoId) {
      backLink.href = `artigo.html?id=${artigoId}`;
    }

    // Busca dados atualizados do artigo e da meta no backend
    try {
      const res = await LuminaAPI.get(`/artigos/${artigoId}`);
      if (res.ok && res.data) {
        const art = res.data.dados || res.data;
        if (recArtigo && art.titulo) {
          recArtigo.textContent = art.titulo;
        }
        if (recAutora && (art.autoraNome || art.autorasNomes)) {
          recAutora.textContent = art.autoraNome || art.autorasNomes;
        }
        if (Array.isArray(art.metas) && art.metas.length > 0) {
          const metaAtiva = art.metas.find(m => m.situacao === 'A') || art.metas[art.metas.length - 1];
          const valMeta = Number(metaAtiva.valor ?? metaAtiva.valorMeta ?? 0);
          const valAtual = Number(metaAtiva.valorAtual || 0);
          const pct = valMeta > 0 ? Math.min(100, Math.round((valAtual / valMeta) * 100)) : 0;

          const metaBox = document.getElementById('recMetaBox');
          const metaTit = document.getElementById('recMetaTitulo');
          const metaVal = document.getElementById('recMetaValores');
          const metaFill = document.getElementById('recMetaFill');

          if (metaTit) metaTit.textContent = metaAtiva.titulo || 'Meta da pesquisa';
          if (metaVal) metaVal.textContent = `${pct}% (R$ ${valAtual.toLocaleString('pt-BR')} / R$ ${valMeta.toLocaleString('pt-BR')})`;
          if (metaFill) metaFill.style.width = `${pct}%`;
          if (metaBox) metaBox.style.display = 'block';
        }
      }
    } catch (err) {
      if (recArtigo) recArtigo.textContent = `Artigo #${artigoId}`;
    }
  }
});
