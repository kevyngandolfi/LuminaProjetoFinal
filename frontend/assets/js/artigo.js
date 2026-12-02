/**
 * Lumina - Artigo / Leitura de PDF, Metas, Comentários, Favoritos, Doação Pix e Denúncias (artigo.js)
 */

let currentArticleId = 1;
let currentArticle = null;
let reportTargetCommentId = null;
let deleteTargetCommentId = null;
let currentPixPayment = null;

function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toggleModal(id, show) {
  const modal = document.getElementById(id);
  if (!modal) return;
  if (show) modal.classList.add('active');
  else modal.classList.remove('active');
}

function showToast(text, isError = false) {
  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toastText');
  if (!toast || !toastText) return;
  toastText.textContent = text;
  toast.classList.toggle('is-error', Boolean(isError));
  toast.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.remove('show'), 3400);
}

function requireLogin(acao) {
  const user = LuminaAPI.getUser();
  if (!user || !user.id) {
    showToast(`Faça login como leitora ou pesquisadora para ${acao}.`, true);
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1100);
    return null;
  }
  return user;
}

async function copyToClipboard(text, successMsg) {
  if (!text) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const tmp = document.createElement('textarea');
      tmp.value = text;
      tmp.style.position = 'fixed';
      tmp.style.opacity = '0';
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      tmp.remove();
    }
    showToast(successMsg);
  } catch (err) {
    showToast('Não foi possível copiar o link. Copie manualmente.', true);
  }
}

/* ===================== Favoritar Artigo (UC09) ===================== */
function syncFavoriteButtons(active) {
  const favBtn = document.getElementById('favBtn');
  if (favBtn) {
    favBtn.classList.toggle('is-active', active);
    const svg = favBtn.querySelector('svg');
    if (svg) svg.setAttribute('fill', active ? 'currentColor' : 'none');
    const span = favBtn.querySelector('span');
    if (span) span.textContent = active ? 'Favoritado' : 'Favoritar';
  }
}

async function toggleFavorite() {
  const user = requireLogin('favoritar este artigo');
  if (!user) return;

  const res = await LuminaAPI.post(`/artigos/${currentArticleId}/favoritar`, {
    leitorId: user.id
  });

  if (!res.ok || !res.data) {
    showToast((res.data && res.data.mensagem) || 'Não foi possível atualizar os favoritos.', true);
    return;
  }

  const active = Boolean(res.data.dados && res.data.dados.favoritado);
  syncFavoriteButtons(active);
  showToast(res.data.mensagem || (active ? 'Artigo adicionado aos favoritos.' : 'Artigo removido dos favoritos.'));
}

/* ===================== Visualizador de PDF (UC08) ===================== */
function renderPdfViewer(art, showPdfToast = true) {
  const viewerBody = document.getElementById('pdfViewerBody');
  const fileNameEl = document.getElementById('pdfFileName');
  const openTabBtn = document.getElementById('pdfOpenTabBtn');
  const downloadBtn = document.getElementById('pdfDownloadBtn');

  if (!viewerBody) return;

  if (fileNameEl) {
    fileNameEl.textContent = (art && art.urlPdf) ? art.urlPdf : 'Documento PDF do Artigo';
  }

  if (art && art.possuiPdf) {
    const pdfUrl = `${LuminaAPI.API_BASE}/artigos/${art.id}/pdf`;
    viewerBody.classList.add('has-pdf');
    viewerBody.innerHTML = `<iframe class="pdf-iframe" src="${pdfUrl}" title="PDF do Artigo"></iframe>`;
    if (openTabBtn) {
      openTabBtn.href = pdfUrl;
      openTabBtn.style.display = 'inline-flex';
    }
    if (downloadBtn) {
      downloadBtn.href = pdfUrl;
      downloadBtn.setAttribute('download', art.urlPdf || `artigo-${art.id}.pdf`);
      downloadBtn.style.display = 'inline-flex';
    }
  } else {
    viewerBody.classList.remove('has-pdf');
    if (openTabBtn) openTabBtn.style.display = 'none';
    if (downloadBtn) downloadBtn.style.display = 'none';
    viewerBody.innerHTML = `
      <div class="pdf-error-box">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <p>Não foi possível carregar o documento do artigo. Tente novamente.</p>
        <button type="button" class="pdf-retry-btn" onclick="retryLoadPdf()">Tentar novamente</button>
      </div>
    `;
    if (showPdfToast) {
      showToast('Não foi possível carregar o documento do artigo. Tente novamente.', true);
    }
  }
}

async function retryLoadPdf() {
  await loadArticle({ showPdfToast: true });
}

/* ===================== Metas ===================== */
function syncDonationVisibility(metas) {
  const hasMetas = Array.isArray(metas) && metas.length > 0;
  const donateBtnTop = document.getElementById('donateBtnTop');
  if (donateBtnTop) {
    donateBtnTop.style.display = hasMetas ? '' : 'none';
  }
}

function renderMetas(metas) {
  syncDonationVisibility(metas);

  const goalsBox = document.querySelector('.goals-box');
  if (!goalsBox) return;

  goalsBox.querySelectorAll('.goal-item').forEach(el => el.remove());

  if (!metas || metas.length === 0) {
    goalsBox.style.display = 'none';
    return;
  }

  goalsBox.style.display = '';

  const somaMetas = metas.reduce((acc, m) => acc + Number(m.valor ?? m.valorMeta ?? 0), 0);
  const totalMetaEl = document.getElementById('totalMetaAmount');
  if (totalMetaEl) {
    totalMetaEl.textContent = `R$ ${LuminaAPI.formatarMoeda(somaMetas)}`;
  }

  metas.forEach(m => {
    const valMeta = Number(m.valor ?? m.valorMeta ?? 0);
    const valAtual = Number(m.valorAtual || 0);
    const pct = valMeta > 0 ? Math.min(100, Math.round((valAtual / valMeta) * 100)) : 0;
    const item = document.createElement('div');
    item.className = 'goal-item';
    item.innerHTML = `
      <div class="goal-header">
        <span class="goal-title">${escapeHtml(m.titulo || 'Meta de financiamento')}</span>
        <span class="goal-value">${pct}% (R$ ${valAtual.toLocaleString('pt-BR')} / R$ ${valMeta.toLocaleString('pt-BR')})</span>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width: ${pct}%;"></div></div>
    `;
    goalsBox.appendChild(item);
  });
}

/* ===================== Comentários (UC11, UC12, UC13, UC14) ===================== */
function renderComments(comentarios, autoraId) {
  const listEl = document.getElementById('commentsList');
  if (!listEl) return;

  listEl.innerHTML = '';

  if (!comentarios || comentarios.length === 0) {
    listEl.innerHTML = '<p class="comments-empty">Nenhum comentário ainda. Seja a primeira pessoa a comentar!</p>';
    return;
  }

  const loggedUser = LuminaAPI.getUser();

  comentarios.forEach(c => {
    const isAuthor = Boolean(c.autoraArtigo) || (autoraId && c.leitorId && Number(c.leitorId) === Number(autoraId));
    const isOwner = Boolean(loggedUser && c.leitorId && Number(loggedUser.id) === Number(c.leitorId));
    const authorName = c.autorNome || 'Usuário Anônimo';
    const initials = c.autorIniciais || LuminaAPI.getInitials(authorName);
    const dateLabel = c.dataFormatada || LuminaAPI.formatDate(c.dataComentario);

    const actionsHtml = isOwner
      ? `
        <button type="button" class="comment-icon-btn" title="Editar comentário" onclick="startEditComment(${c.id})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button type="button" class="comment-icon-btn delete" title="Excluir comentário" onclick="openDeleteCommentModal(${c.id})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
        </button>
      `
      : `
        <button type="button" class="comment-icon-btn report" title="Denunciar comentário" onclick="openReportModal(${c.id}, ${c.leitorId != null ? c.leitorId : 'null'})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
        </button>
      `;

    const div = document.createElement('div');
    div.className = 'comment-item' + (isAuthor ? ' reply' : '');
    div.dataset.commentId = String(c.id);
    div.innerHTML = `
      <div class="comment-avatar ${isAuthor ? 'author' : ''}">${escapeHtml(initials)}</div>
      <div class="comment-content">
        <div class="comment-top-row">
          <div class="comment-meta-left">
            <span class="comment-author-name">${escapeHtml(authorName)}${isAuthor ? ' (Autora)' : ''}</span>
            ${dateLabel ? `<span class="comment-date">${escapeHtml(dateLabel)}</span>` : ''}
          </div>
          <div class="comment-actions">${actionsHtml}</div>
        </div>
        <p class="comment-text">${escapeHtml(c.descricao || '')}</p>
      </div>
    `;
    listEl.appendChild(div);
  });
}

function startEditComment(commentId) {
  const user = requireLogin('editar um comentário');
  if (!user) return;

  const commentObj = currentArticle && currentArticle.comentarios
    ? currentArticle.comentarios.find(item => Number(item.id) === Number(commentId))
    : null;
  const itemEl = document.querySelector(`.comment-item[data-comment-id="${commentId}"]`);
  if (!commentObj || !itemEl) return;

  const contentEl = itemEl.querySelector('.comment-content');
  if (!contentEl) return;

  // Evita abrir múltiplas caixas de edição ao mesmo tempo
  if (contentEl.querySelector('.comment-edit-box')) return;

  const textEl = contentEl.querySelector('.comment-text');
  if (textEl) textEl.style.display = 'none';

  const editBox = document.createElement('div');
  editBox.className = 'comment-edit-box';

  const textarea = document.createElement('textarea');
  textarea.className = 'comment-edit-input';
  textarea.value = commentObj.descricao || '';

  const actions = document.createElement('div');
  actions.className = 'comment-edit-actions';

  const discardBtn = document.createElement('button');
  discardBtn.type = 'button';
  discardBtn.className = 'btn-comment-discard';
  discardBtn.textContent = 'Descartar';
  discardBtn.addEventListener('click', () => {
    editBox.remove();
    if (textEl) textEl.style.display = '';
  });

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'btn-comment-save';
  saveBtn.textContent = 'Salvar';
  saveBtn.addEventListener('click', async () => {
    const novoTexto = textarea.value.trim();
    if (!novoTexto) {
      showToast('O campo de comentário não pode estar vazio.', true);
      return;
    }
    if (novoTexto.length > 500) {
      showToast('Texto excede 500 caracteres.', true);
      return;
    }

    saveBtn.disabled = true;
    const res = await LuminaAPI.put(`/artigos/comentarios/${commentId}`, {
      descricao: novoTexto,
      leitorId: user.id
    });
    saveBtn.disabled = false;

    if (!res.ok) {
      showToast((res.data && res.data.mensagem) || 'Erro ao atualizar comentário.', true);
      return;
    }

    showToast('Comentário atualizado com sucesso!');
    await loadArticle({ showPdfToast: false });
  });

  actions.appendChild(discardBtn);
  actions.appendChild(saveBtn);
  editBox.appendChild(textarea);
  editBox.appendChild(actions);
  contentEl.appendChild(editBox);
  textarea.focus();
}

function openDeleteCommentModal(commentId) {
  const user = requireLogin('excluir um comentário');
  if (!user) return;
  deleteTargetCommentId = commentId;
  toggleModal('deleteCommentModal', true);
}

function openReportModal(commentId, authorId) {
  const user = requireLogin('denunciar um comentário');
  if (!user) return;
  if (authorId !== null && authorId !== undefined && Number(user.id) === Number(authorId)) {
    showToast('Você não pode denunciar seu próprio comentário.', true);
    return;
  }
  reportTargetCommentId = commentId;
  const radioDefault = document.getElementById('motivoPlagio');
  if (radioDefault) radioDefault.checked = true;
  const desc = document.getElementById('reportDescription');
  if (desc) desc.value = '';
  toggleModal('reportModal', true);
}

function cancelReportModal() {
  reportTargetCommentId = null;
  const desc = document.getElementById('reportDescription');
  if (desc) desc.value = '';
  toggleModal('reportModal', false);
}

/* ===================== Doação via Pix Simulada (UC10) ===================== */
function updateCheckoutTotalDisplay(val) {
  const totalEl = document.getElementById('checkoutTotalDisplay');
  if (!totalEl) return;
  const num = parseFloat(String(val || '0').replace(',', '.'));
  const formatado = (!Number.isNaN(num) && num > 0)
    ? num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0,00';
  totalEl.textContent = `R$ ${formatado}`;
}

function setGatewayStep(stepNum) {
  const ind1 = document.getElementById('gatewayStepIndicator1');
  const ind2 = document.getElementById('gatewayStepIndicator2');
  if (ind1) ind1.classList.toggle('active', stepNum === 1);
  if (ind2) ind2.classList.toggle('active', stepNum === 2);
}

function populateGatewaySummary() {
  if (!currentArticle) return;
  const artTitleEl = document.getElementById('checkoutArtigoTitulo');
  const authorInfoEl = document.getElementById('checkoutAutoraInfo');
  const metaNomeEl = document.getElementById('checkoutMetaNome');

  if (artTitleEl) {
    artTitleEl.textContent = currentArticle.titulo || 'Pesquisa Científica';
  }
  if (authorInfoEl) {
    const autora = currentArticle.autoraNome || currentArticle.autorasNomes || 'Pesquisadora';
    const inst = currentArticle.autoraInstituicao || 'USP';
    authorInfoEl.textContent = `${autora} · ${inst}`;
  }
  if (metaNomeEl && Array.isArray(currentArticle.metas) && currentArticle.metas.length > 0) {
    const metaAtiva = currentArticle.metas.find(m => m.situacao === 'A') || currentArticle.metas[0];
    metaNomeEl.textContent = metaAtiva.titulo || 'Meta de desenvolvimento';
  }
}

function resetDonationModal() {
  currentPixPayment = null;
  const step1 = document.getElementById('donationStep1');
  const step2 = document.getElementById('donationStep2');
  if (step1) step1.style.display = 'block';
  if (step2) step2.style.display = 'none';
  setGatewayStep(1);

  const amountInp = document.getElementById('customAmount');
  const cpfInp = document.getElementById('donorCpf');
  const msgInp = document.getElementById('donorMessage');
  if (amountInp) amountInp.value = '';
  if (cpfInp) cpfInp.value = '';
  if (msgInp) msgInp.value = '';

  updateCheckoutTotalDisplay(0);
  populateGatewaySummary();
  document.querySelectorAll('#donationModal .amount-btn').forEach(b => b.classList.remove('selected'));
}

function openDonationModal() {
  if (!currentArticle || !Array.isArray(currentArticle.metas) || currentArticle.metas.length === 0) {
    return;
  }
  const user = requireLogin('realizar uma doação');
  if (!user) return;
  resetDonationModal();
  toggleModal('donationModal', true);
}

function cancelDonationModal() {
  resetDonationModal();
  toggleModal('donationModal', false);
}

function selectPresetAmount(val, btn) {
  const amountInp = document.getElementById('customAmount');
  if (amountInp) amountInp.value = String(val);
  updateCheckoutTotalDisplay(val);
  document.querySelectorAll('#donationModal .amount-btn').forEach(b => b.classList.remove('selected'));
  if (btn) btn.classList.add('selected');
}

function fillTestCpf() {
  const cpfInp = document.getElementById('donorCpf');
  if (cpfInp) {
    cpfInp.value = '123.456.789-09';
    showToast('CPF fictício de teste preenchido.');
  }
}

function formatCpfMask(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

/* ===================== Renderização do Artigo (UC08) ===================== */
function renderArticle(art, opts = {}) {
  currentArticle = art;
  const showPdfToast = opts.showPdfToast !== false;

  const areaEl = document.querySelector('.badge-area');
  if (areaEl) areaEl.textContent = art.areaAtuacao || 'Ciências';

  const titleEl = document.querySelector('.article-title');
  if (titleEl && art.titulo) {
    titleEl.textContent = art.titulo;
    document.title = `Lumina — ${art.titulo}`;
  }

  const authorName = art.autoraNome || art.autorasNomes || 'Pesquisadora';
  const avEl = document.querySelector('.author-avatar');
  if (avEl) avEl.textContent = art.autoraIniciais || LuminaAPI.getInitials(authorName);

  const authorLink = document.querySelector('.author-info a');
  if (authorLink) {
    authorLink.textContent = authorName;
    authorLink.href = art.autorId ? `perfil.html?id=${art.autorId}` : 'perfil.html';
  }

  const authorSpan = document.querySelector('.author-info span');
  if (authorSpan) {
    authorSpan.textContent = art.autoraInstituicao || 'Instituição de Pesquisa';
  }

  const dateEl = document.querySelector('.article-date');
  if (dateEl) {
    const dataTexto = art.dataFormatada || LuminaAPI.formatDate(art.dataPublicacao);
    dateEl.textContent = dataTexto ? `Publicado em ${dataTexto}` : '';
  }

  const textEl = document.querySelector('.article-text');
  if (textEl) {
    const resumo = art.resumo || art.descricao || 'Sem resumo disponível.';
    const paragrafos = String(resumo).split(/\n+/).map(p => p.trim()).filter(Boolean);
    textEl.innerHTML = paragrafos.map(p => `<p>${escapeHtml(p)}</p>`).join('');
  }

  renderPdfViewer(art, showPdfToast);

  // Sidebar stats
  const collectedEl = document.querySelector('.collected-amount');
  if (collectedEl) {
    collectedEl.textContent = `R$ ${LuminaAPI.formatarMoeda(art.totalArrecadado || 0)}`;
  }

  const backersEl = document.querySelector('.backers-count');
  if (backersEl) {
    const apoiadores = art.totalApoiadores || 0;
    backersEl.innerHTML = `Contribuição de <strong>${apoiadores}</strong> ${apoiadores === 1 ? 'apoiador' : 'apoiadores'}`;
  }

  const statsMeta = document.querySelector('.article-stats-meta');
  if (statsMeta) {
    const views = (art.visualizacoes || 0).toLocaleString('pt-BR');
    const numComs = art.comentarios ? art.comentarios.length : (art.totalComentarios || 0);
    statsMeta.innerHTML = `<strong>${views}</strong> visualizações · <strong>${numComs}</strong> comentários`;
  }

  const copyInput = document.getElementById('shareCopyInput');
  if (copyInput) {
    copyInput.value = `${window.location.origin}${window.location.pathname}?id=${art.id}`;
  }

  syncFavoriteButtons(Boolean(art.favoritado));
  renderMetas(art.metas || []);
  renderComments(art.comentarios || [], art.autorId || null);
}

async function loadArticle(opts = {}) {
  const params = new URLSearchParams(window.location.search);
  currentArticleId = parseInt(params.get('id') || '1', 10) || 1;
  const user = LuminaAPI.getUser();
  const qs = user && user.id ? `?leitorId=${user.id}` : '';

  const res = await LuminaAPI.get(`/artigos/${currentArticleId}${qs}`);
  if (res.ok && res.data) {
    const art = res.data.dados || res.data;
    if (art && art.id) {
      renderArticle(art, opts);
      return;
    }
  }

  showToast((res.data && res.data.mensagem) || 'Não foi possível carregar os dados do artigo.', true);
  renderPdfViewer(null, false);
  renderMetas([]);
  renderComments([], null);
}

/* ===================== Inicialização e Listeners ===================== */
document.addEventListener('DOMContentLoaded', () => {
  loadArticle({ showPdfToast: true });

  // Fechar modais ao clicar no backdrop
  document.querySelectorAll('.modal').forEach(m => {
    m.addEventListener('click', e => {
      if (e.target !== m) return;
      if (m.id === 'donationModal') cancelDonationModal();
      else if (m.id === 'reportModal') cancelReportModal();
      else m.classList.remove('active');
    });
  });

  // Envio de comentário (UC11)
  const commentForm = document.getElementById('commentForm');
  if (commentForm) {
    commentForm.addEventListener('submit', async e => {
      e.preventDefault();
      const user = requireLogin('enviar um comentário');
      if (!user) return;

      const inp = document.getElementById('commentInput');
      const conteudo = inp ? inp.value.trim() : '';

      if (!conteudo) {
        showToast('O campo de comentário não pode estar vazio.', true);
        return;
      }
      if (conteudo.length > 500) {
        showToast('Texto excede o limite de caracteres permitido.', true);
        return;
      }

      const submitBtn = commentForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      const res = await LuminaAPI.post(`/artigos/${currentArticleId}/comentarios`, {
        descricao: conteudo,
        leitorId: user.id
      });

      if (submitBtn) submitBtn.disabled = false;

      if (!res.ok) {
        showToast((res.data && res.data.mensagem) || 'Erro ao enviar comentário.', true);
        return;
      }

      if (inp) inp.value = '';
      showToast('Comentário publicado com sucesso!');
      await loadArticle({ showPdfToast: false });
    });
  }

  // Confirmação de exclusão de comentário (UC13)
  const confirmDeleteBtn = document.getElementById('confirmDeleteCommentBtn');
  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', async () => {
      const user = requireLogin('excluir um comentário');
      if (!user || !deleteTargetCommentId) return;

      confirmDeleteBtn.disabled = true;
      const res = await LuminaAPI.del(`/artigos/comentarios/${deleteTargetCommentId}?leitorId=${user.id}`);
      confirmDeleteBtn.disabled = false;

      toggleModal('deleteCommentModal', false);
      deleteTargetCommentId = null;

      if (!res.ok) {
        showToast((res.data && res.data.mensagem) || 'Não foi possível excluir o comentário no momento.', true);
        return;
      }

      showToast('Comentário excluído com sucesso.');
      await loadArticle({ showPdfToast: false });
    });
  }

  // Denúncia de comentário (UC12)
  const reportForm = document.getElementById('reportForm');
  if (reportForm) {
    reportForm.addEventListener('submit', async e => {
      e.preventDefault();
      const user = requireLogin('denunciar um comentário');
      if (!user) return;

      const checkedRadio = reportForm.querySelector('input[name="motivo"]:checked');
      const categoria = checkedRadio ? checkedRadio.value : '';
      const descEl = document.getElementById('reportDescription');
      const descricao = descEl ? descEl.value.trim() : '';

      if (!categoria || !reportTargetCommentId) {
        showToast('Preencha todos os campos obrigatórios.', true);
        return;
      }
      if (descricao.length > 300) {
        showToast('Motivo da denúncia excede o limite de 300 caracteres.', true);
        return;
      }

      const submitBtn = reportForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      const res = await LuminaAPI.post('/admin/denuncias', {
        comentarioId: reportTargetCommentId,
        denuncianteId: user.id,
        categoria,
        descricao
      });

      if (submitBtn) submitBtn.disabled = false;

      if (!res.ok) {
        showToast((res.data && res.data.mensagem) || 'Não foi possível registrar a denúncia.', true);
        return;
      }

      cancelReportModal();
      showToast('Denúncia enviada com sucesso para a moderação.');
    });
  }

  // Máscara de CPF no modal de doação
  const cpfInput = document.getElementById('donorCpf');
  if (cpfInput) {
    cpfInput.addEventListener('input', () => {
      cpfInput.value = formatCpfMask(cpfInput.value);
    });
  }

  // Limpa destaque dos botões rápidos ao digitar outro valor
  const customAmount = document.getElementById('customAmount');
  if (customAmount) {
    customAmount.addEventListener('input', () => {
      document.querySelectorAll('#donationModal .amount-btn').forEach(b => b.classList.remove('selected'));
      updateCheckoutTotalDisplay(customAmount.value);
    });
  }

  // Etapa 1 da Doação: gerar cobrança Pix simulada via API (UC10)
  const donationForm = document.getElementById('donationForm');
  if (donationForm) {
    donationForm.addEventListener('submit', async e => {
      e.preventDefault();
      const user = requireLogin('realizar uma doação');
      if (!user) return;

      const amountRaw = customAmount ? customAmount.value.trim() : '';
      const cpfRaw = cpfInput ? cpfInput.value.trim() : '';
      const msgEl = document.getElementById('donorMessage');
      const mensagem = msgEl ? msgEl.value.trim() : '';

      if (!amountRaw || !cpfRaw) {
        showToast('Preencha todos os campos obrigatórios.', true);
        return;
      }

      const valor = parseFloat(amountRaw.replace(',', '.'));
      const cpfDigitos = cpfRaw.replace(/\D/g, '');
      if (Number.isNaN(valor) || valor < 5 || cpfDigitos.length !== 11) {
        showToast('Dados de pagamento incorretos.', true);
        return;
      }

      const genBtn = document.getElementById('generatePixBtn');
      if (genBtn) genBtn.disabled = true;

      const res = await LuminaAPI.post('/doacoes/gerar-pix', {
        artigoId: currentArticleId,
        valor,
        cpf: cpfRaw,
        mensagem
      });

      if (genBtn) genBtn.disabled = false;

      if (!res.ok || !res.data || !res.data.dados) {
        showToast((res.data && res.data.mensagem) || 'Dados de pagamento incorretos.', true);
        return;
      }

      const pixData = res.data.dados;
      currentPixPayment = {
        valor,
        cpf: cpfRaw,
        cpfMascarado: pixData.cpfMascarado || '***.456.789-**',
        mensagem,
        txid: pixData.txid,
        crc16: pixData.crc16 || '----',
        participanteSpi: pixData.participanteSpi || 'BRCode BACEN verificado',
        pixCopiaECola: pixData.pixCopiaECola,
        qrCodeUrl: pixData.qrCodeUrl
      };

      const amountSummary = document.getElementById('pixAmountSummary');
      const txidText = document.getElementById('pixTxidText');
      const crcText = document.getElementById('pixCrcText');
      const bacenStatus = document.getElementById('pixBacenStatus');
      const pixCopyInput = document.getElementById('pixCopyInput');
      const qrImg = document.getElementById('pixQrImage');
      const qrFallback = document.getElementById('pixQrFallback');

      if (amountSummary) amountSummary.textContent = `R$ ${valor.toFixed(2).replace('.', ',')}`;
      if (txidText) txidText.textContent = currentPixPayment.txid;
      if (crcText) crcText.textContent = `CRC16-CCITT #${currentPixPayment.crc16}`;
      if (bacenStatus) bacenStatus.textContent = currentPixPayment.participanteSpi;
      if (pixCopyInput) pixCopyInput.value = currentPixPayment.pixCopiaECola;

      if (qrImg && qrFallback) {
        qrImg.style.display = 'block';
        qrFallback.style.display = 'none';
        qrImg.onerror = () => {
          qrImg.style.display = 'none';
          qrFallback.style.display = 'flex';
        };
        qrImg.src = currentPixPayment.qrCodeUrl;
      }

      const step1 = document.getElementById('donationStep1');
      const step2 = document.getElementById('donationStep2');
      if (step1) step1.style.display = 'none';
      if (step2) step2.style.display = 'flex';
      setGatewayStep(2);
    });
  }

  // Copiar código Pix
  const copyPixBtn = document.getElementById('copyPixBtn');
  if (copyPixBtn) {
    copyPixBtn.addEventListener('click', () => {
      const pixCopyInput = document.getElementById('pixCopyInput');
      copyToClipboard(pixCopyInput ? pixCopyInput.value : '', 'Código Pix copiado para a área de transferência.');
    });
  }

  // Etapa 2 da Doação: confirmar pagamento simulado e registrar no banco (UC10)
  const confirmPixBtn = document.getElementById('confirmPixPaidBtn');
  if (confirmPixBtn) {
    confirmPixBtn.addEventListener('click', async () => {
      const user = requireLogin('confirmar a doação');
      if (!user || !currentPixPayment) return;

      confirmPixBtn.disabled = true;
      const res = await LuminaAPI.post('/doacoes', {
        artigoId: currentArticleId,
        leitorId: user.id,
        valor: currentPixPayment.valor,
        metodo: 'Pix',
        mensagem: currentPixPayment.mensagem
      });
      confirmPixBtn.disabled = false;

      if (!res.ok) {
        showToast((res.data && res.data.mensagem) || 'Erro ao registrar doação.', true);
        return;
      }

      const valorFinal = Number(currentPixPayment.valor).toFixed(2);
      const txidFinal = currentPixPayment.txid || '';
      const crcFinal = currentPixPayment.crc16 || '';
      const cpfFinal = currentPixPayment.cpfMascarado || '';
      const autoraNome = (currentArticle && (currentArticle.autoraNome || currentArticle.autorasNomes)) || 'Pesquisadora';

      cancelDonationModal();
      showToast('Doação simulada registrada com sucesso! Redirecionando...');
      setTimeout(() => {
        window.location.href = `doacao-sucesso.html?artigoId=${currentArticleId}&valor=${valorFinal}&autora=${encodeURIComponent(autoraNome)}&txid=${encodeURIComponent(txidFinal)}&crc=${encodeURIComponent(crcFinal)}&cpf=${encodeURIComponent(cpfFinal)}`;
      }, 900);
    });
  }

  // Compartilhar Artigo (UC34)
  const getShareUrl = () => {
    const input = document.getElementById('shareCopyInput');
    return (input && input.value) ? input.value : window.location.href;
  };
  const getShareTitle = () => (currentArticle && currentArticle.titulo) ? currentArticle.titulo : 'Artigo científico no Lumina';

  const shareWhatsAppBtn = document.getElementById('shareWhatsAppBtn');
  if (shareWhatsAppBtn) {
    shareWhatsAppBtn.addEventListener('click', () => {
      const url = `https://wa.me/?text=${encodeURIComponent(`${getShareTitle()} — ${getShareUrl()}`)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      toggleModal('shareModal', false);
    });
  }

  const shareLinkedInBtn = document.getElementById('shareLinkedInBtn');
  if (shareLinkedInBtn) {
    shareLinkedInBtn.addEventListener('click', () => {
      const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(getShareUrl())}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      toggleModal('shareModal', false);
    });
  }

  const shareTwitterBtn = document.getElementById('shareTwitterBtn');
  if (shareTwitterBtn) {
    shareTwitterBtn.addEventListener('click', () => {
      const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(getShareTitle())}&url=${encodeURIComponent(getShareUrl())}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      toggleModal('shareModal', false);
    });
  }

  const shareEmailBtn = document.getElementById('shareEmailBtn');
  if (shareEmailBtn) {
    shareEmailBtn.addEventListener('click', () => {
      const subject = encodeURIComponent(`Lumina — ${getShareTitle()}`);
      const body = encodeURIComponent(`Confira este artigo científico no Lumina:\n\n${getShareTitle()}\n${getShareUrl()}`);
      window.location.href = `mailto:?subject=${subject}&body=${body}`;
      toggleModal('shareModal', false);
    });
  }

  const shareCopyBtn = document.getElementById('shareCopyBtn');
  if (shareCopyBtn) {
    shareCopyBtn.addEventListener('click', () => {
      copyToClipboard(getShareUrl(), 'Link copiado para a área de transferência.');
    });
  }
});
