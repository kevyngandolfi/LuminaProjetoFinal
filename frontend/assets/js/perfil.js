
/** Escapa texto vindo do servidor antes de colocá-lo em innerHTML (evita script injetado em perfil público). */
function escHtml(valor) {
  return String(valor == null ? '' : valor).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
/**
 * Lumina - Perfil da Pesquisadora / Leitora, Projetos, Favoritos, Arquivados, Financeiro e Notificações (perfil.js)
 */

let currentProfileId = 1;
let profileData = null;
let profileTags = ['Doutorado', 'USP', 'Mestrado', 'São Paulo'];
let unreadNotifs = 4;
let targetId = null;
let targetRealArtigoId = null;
let archiveId = null;
let archiveRealArtigoId = null;
let archiveTitle = null;
let pendingPhotoDataUrl = null;

const tagIcons = {
  'doutorado': 'ti-school',
  'mestrado': 'ti-certificate',
  'pós-doutorado': 'ti-certificate',
  'graduação': 'ti-school',
  'usp': 'ti-building',
  'unicamp': 'ti-building',
  'fiocruz': 'ti-building',
  'ufrj': 'ti-building',
  'ufmg': 'ti-building',
  'são paulo': 'ti-map-pin'
};

function getTagIcon(label) {
  const key = (label || '').toLowerCase();
  for (const k in tagIcons) {
    if (key.includes(k)) return tagIcons[k];
  }
  return 'ti-tag';
}

/* ===================== Navegação ===================== */
function goToIndex() {
  window.location.href = 'index.html';
}

function goToProfile() {
  const user = LuminaAPI.getUser();
  if (user && user.id) {
    window.location.href = `perfil.html?id=${user.id}`;
  } else {
    window.location.href = 'perfil.html';
  }
}

/* ===================== Abas ===================== */
function switchTab(name, btn) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const tabEl = document.getElementById('tab-' + name);
  if (tabEl) tabEl.classList.add('active');
  closeMenus();
}

/* ===================== Menus de projeto ===================== */
function toggleMenu(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const isOpen = el.classList.contains('open');
  closeMenus();
  if (!isOpen) el.classList.add('open');
}

function closeMenus() {
  document.querySelectorAll('.dropdown').forEach(d => d.classList.remove('open'));
}

document.addEventListener('click', e => {
  if (!e.target.closest('.proj-menu')) closeMenus();
  if (!e.target.closest('.notif-wrap')) closeNotifDropdown();
});

/* ===================== Modais genéricos ===================== */
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

/* ===================== Renderização do Perfil via API ===================== */
function getBadgeClass(status) {
  const s = (status || '').toUpperCase();
  if (s === 'CONCLUIDA' || s === 'CONCLUÍDA') return { cls: 'badge-green', label: 'Concluída' };
  if (s === 'ENCERRADA') return { cls: 'badge-gray', label: 'Encerrada' };
  return { cls: 'badge-amber', label: 'Em andamento' };
}

function renderProjects(artigos) {
  const projGrid = document.getElementById('projGrid');
  if (!projGrid) return;

  if (!artigos || artigos.length === 0) {
    projGrid.innerHTML = '<div class="empty-state"><i class="ti ti-file-text" aria-hidden="true"></i><p>Nenhum artigo publicado ainda.</p></div>';
    updateProjCount();
    return;
  }

  projGrid.innerHTML = artigos.map(a => {
    const b = getBadgeClass(a.status || a.statusArtigo);
    const dt = a.dataFormatada || LuminaAPI.formatDate(a.dataPublicacao);
    const views = (a.visualizacoes || 0).toLocaleString('pt-BR');
    const safeTitle = (a.titulo || '').replace(/'/g, "\\'");
    const totalArr = Number(a.totalArrecadado || 0);
    const totalMeta = Number(a.valorMetaTotal || 0);
    const pctMeta = totalMeta > 0 ? Math.min(100, Math.round((totalArr / totalMeta) * 100)) : 0;
    const progressHtml = totalMeta > 0 ? `
      <div class="progress-wrap">
        <div class="progress-label"><span>Meta de financiamento</span><span>R$ ${totalArr.toLocaleString('pt-BR')} / R$ ${totalMeta.toLocaleString('pt-BR')}</span></div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${pctMeta}%"></div>
        </div>
      </div>
    ` : '';
    return `
      <div class="project-card" id="proj-${a.id}" data-artigo-id="${a.id}">
        <div class="proj-top">
          <p class="proj-title"><a href="artigo.html?id=${a.id}" style="color:inherit;text-decoration:none;">${a.titulo}</a></p>
          <div class="proj-right">
            <span class="proj-badge ${b.cls}">${b.label}</span>
            <div class="proj-menu">
              <button class="btn-menu" onclick="toggleMenu('menu-${a.id}')" aria-label="opções">
                <span class="material-symbols-outlined">more_vert</span>
              </button>
              <div class="dropdown" id="menu-${a.id}">
                <button class="dd-item" onclick="window.location.href='artigo.html?id=${a.id}'"><i class="ti ti-eye" style="color:#c8522a;" aria-hidden="true"></i> Visualizar</button>
                <button class="dd-item" onclick="openEditArticle(${a.id})"><i class="ti ti-edit" style="color:#c8522a;" aria-hidden="true"></i> Editar / Metas</button>
                <div class="dd-sep"></div>
                <button class="dd-item" onclick="openArchive('proj-${a.id}', '${safeTitle}', ${a.id})"><i class="ti ti-archive" style="color:#5f5e5a;" aria-hidden="true"></i> Arquivar</button>
                <button class="dd-item danger" onclick="openDelete('proj-${a.id}', '${safeTitle}', ${a.id})"><i class="ti ti-trash" aria-hidden="true"></i> Excluir</button>
              </div>
            </div>
          </div>
        </div>
        <div class="proj-meta">
          <span><i class="ti ti-calendar" aria-hidden="true"></i> ${dt}</span>
          <span><i class="ti ti-eye" aria-hidden="true"></i> ${views} views</span>
          ${totalArr > 0 ? `<span><i class="ti ti-currency-dollar" aria-hidden="true"></i> R$ ${totalArr.toLocaleString('pt-BR')} arrecadados</span>` : ''}
        </div>
        <p class="proj-desc">${a.resumo || ''}</p>
        ${progressHtml}
      </div>
    `;
  }).join('');

  updateProjCount();
}

function renderArchived(arquivados) {
  const arcGrid = document.getElementById('arcGrid');
  if (!arcGrid) return;

  if (!arquivados || arquivados.length === 0) {
    arcGrid.innerHTML = `<div class="empty-state" id="arcEmpty"><i class="ti ti-archive" aria-hidden="true"></i><p>Nenhum artigo arquivado ainda.</p></div>`;
    updateArcCount();
    return;
  }

  arcGrid.innerHTML = arquivados.map(a => `
    <div class="archived-card" id="arc-proj-${a.id}" data-artigo-id="${a.id}">
      <div class="proj-top">
        <p class="proj-title" style="color:#5f5e5a;">${a.titulo}</p>
        <button class="btn-edit" style="flex-shrink:0;" onclick="unarchive('arc-proj-${a.id}', ${a.id})">
          <i class="ti ti-archive-off" style="font-size:14px;" aria-hidden="true"></i> Desarquivar
        </button>
      </div>
      <div class="proj-meta"><span><i class="ti ti-archive" aria-hidden="true"></i> Arquivado</span></div>
      <p class="proj-desc" style="color:#888780;">${a.resumo || 'Este artigo está oculto do seu perfil público.'}</p>
    </div>
  `).join('');

  updateArcCount();
}

function renderFavorites(favoritos) {
  const favsList = document.getElementById('favsList');
  if (!favsList) return;

  if (!favoritos || favoritos.length === 0) {
    favsList.innerHTML = '<div class="empty-state"><i class="ti ti-star" aria-hidden="true"></i><p>Nenhum artigo favorito ainda.</p></div>';
    document.getElementById('tabFavCount').textContent = '0';
    return;
  }

  favsList.innerHTML = favoritos.map(f => {
    const b = getBadgeClass(f.status || f.statusArtigo);
    const year = f.dataPublicacao ? String(f.dataPublicacao).substring(0, 4) : '2026';
    const autoraNome = f.autoraNome || (f.autora ? f.autora.nome : 'Pesquisadora');
    return `
      <div class="fav-card" id="fav-${f.id}" data-artigo-id="${f.id}">
        <div class="fav-icon"><i class="ti ti-file-text" aria-hidden="true"></i></div>
        <div class="fav-body">
          <p class="fav-title"><a href="artigo.html?id=${f.id}" style="color:inherit;text-decoration:none;">${f.titulo}</a></p>
          <p class="fav-author">${autoraNome} · ${f.areaAtuacao || 'Pesquisa'}</p>
          <div class="fav-tags">
            <span class="fav-tag">${b.label}</span>
            ${Number(f.totalArrecadado || 0) > 0 ? '<span class="fav-tag">Financiado</span>' : ''}
            <span class="fav-tag">${year}</span>
          </div>
        </div>
        <button class="btn-unfav" onclick="removeFav('fav-${f.id}', ${f.id})" title="Remover favorito"><i class="ti ti-star" aria-hidden="true"></i></button>
      </div>
    `;
  }).join('');

  document.getElementById('tabFavCount').textContent = favoritos.length;
}

function renderNotifications(notificacoes, naoLidasCount) {
  const notifList = document.getElementById('notifList');
  if (!notifList || !notificacoes) return;

  unreadNotifs = naoLidasCount !== undefined ? naoLidasCount : notificacoes.filter(n => !n.lida).length;
  updateBellCount();

  if (notificacoes.length === 0) {
    notifList.innerHTML = '<p style="padding:16px;font-size:12px;color:#888780;text-align:center;">Nenhuma notificação.</p>';
    return;
  }

  const iconMap = {
    'C': { cls: 'ic-comment', icon: 'ti-message-circle' },
    'D': { cls: 'ic-donation', icon: 'ti-currency-dollar' },
    'M': { cls: 'ic-follower', icon: 'ti-user-plus' },
    'A': { cls: 'ic-publication', icon: 'ti-file-text' },
    'COMENTARIO': { cls: 'ic-comment', icon: 'ti-message-circle' },
    'DOACAO': { cls: 'ic-donation', icon: 'ti-currency-dollar' },
    'SEGUIDOR': { cls: 'ic-follower', icon: 'ti-user-plus' },
    'PUBLICACAO': { cls: 'ic-publication', icon: 'ti-file-text' }
  };

  notifList.innerHTML = notificacoes.map(n => {
    const ic = iconMap[n.tipo] || iconMap['PUBLICACAO'];
    return `
      <div class="notif-dd-item ${n.lida ? '' : 'unread'}" data-notif-id="${n.id}" onclick="readNotif(this, ${n.id})">
        <div class="notif-dd-icon ${ic.cls}"><i class="ti ${ic.icon}" aria-hidden="true"></i></div>
        <div class="notif-dd-body">
          <p class="notif-dd-text">${n.descricao || n.mensagem || ''}</p>
          <p class="notif-dd-time">${n.dataFormatada || LuminaAPI.formatDate(n.dataCriacao || n.dataNotificacao)}</p>
        </div>
      </div>
    `;
  }).join('');
}

async function loadProfile() {
  const params = new URLSearchParams(window.location.search);
  const user = LuminaAPI.getUser();
  currentProfileId = parseInt(params.get('id') || (user ? user.id : '1'), 10) || 1;

  try {
    const res = await LuminaAPI.get(`/usuarios/${currentProfileId}`);
    if (!res.ok || !res.data) return;
    profileData = res.data.dados || res.data;

    const u = profileData.usuario;
    if (u) {
      document.getElementById('profileName').textContent = u.nome;
      document.getElementById('topbarName').textContent = u.nome;
      document.getElementById('bioText').textContent = u.biografia || 'Sem biografia cadastrada.';
      document.getElementById('contactBtn').dataset.email = u.email || '';

      const initials = LuminaAPI.getInitials(u.nome);
      const foto = u.foto || u.fotoPerfil;
      if (foto) {
        document.getElementById('avatarWrap').innerHTML = `<img src="${foto}" alt="Foto de perfil">`;
      } else {
        const avInit = document.getElementById('avatarInitials');
        if (avInit) avInit.textContent = initials;
      }

      if (u.formacao) {
        profileTags = u.formacao.split(',').map(s => s.trim()).filter(Boolean);
        document.getElementById('formacaoTags').innerHTML = profileTags.map(t => `
          <span class="tag"><i class="ti ${getTagIcon(t)}" aria-hidden="true"></i>${t}</span>
        `).join('');
      }
    }

    const listaProjetos = profileData.projetos || profileData.artigos;
    if (listaProjetos) renderProjects(listaProjetos);
    if (profileData.arquivados) renderArchived(profileData.arquivados);
    if (profileData.favoritos) renderFavorites(profileData.favoritos);
    if (profileData.notificacoes) renderNotifications(profileData.notificacoes, profileData.notificacoesNaoLidas);

    // Painel financeiro summary update
    const finValues = document.querySelectorAll('#tab-financeiro .fin-card-value');
    const doacoes = profileData.doacoes || profileData.doacoesRecebidas;
    if (finValues.length >= 2 && Array.isArray(doacoes)) {
      const totalRec = profileData.totalRecebido !== undefined
        ? Number(profileData.totalRecebido)
        : doacoes.reduce((acc, d) => acc + Number(d.valor || 0), 0);
      finValues[0].textContent = `R$ ${totalRec.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
      finValues[1].textContent = doacoes.length;
      if (doacoes.length > 0 && finValues[2]) {
        finValues[2].textContent = `R$ ${Number(doacoes[0].valor).toLocaleString('pt-BR')}`;
      }
    }
  } catch (err) {
    console.warn('Usando dados estáticos de perfil como fallback:', err.message);
  }
}

/* ===================== Excluir artigo ===================== */
function openDelete(projId, title, realArtigoId) {
  closeMenus();
  targetId = projId;
  targetRealArtigoId = realArtigoId || parseInt(String(projId).replace('proj-', ''), 10);
  document.getElementById('deletePreview').textContent = '"' + title + '"';
  openModal('deleteModal');
}

async function confirmDelete() {
  if (!targetId) return;
  try {
    if (targetRealArtigoId) {
      await LuminaAPI.del(`/artigos/${targetRealArtigoId}`);
    }
  } catch (err) {
    console.warn('Falha ao excluir no servidor, removendo localmente:', err.message);
  }

  const card = document.getElementById(targetId);
  if (card) {
    card.style.opacity = '0';
    card.style.transition = 'opacity .2s';
    setTimeout(() => { card.remove(); updateProjCount(); }, 200);
  }
  closeModal('deleteModal');
  showToast('Artigo excluído com sucesso.');
  targetId = null;
  targetRealArtigoId = null;
}

/* ===================== Arquivar artigo ===================== */
function openArchive(projId, title, realArtigoId) {
  closeMenus();
  archiveId = projId;
  archiveTitle = title;
  archiveRealArtigoId = realArtigoId || parseInt(String(projId).replace('proj-', ''), 10);
  document.getElementById('archivePreview').textContent = '"' + title + '"';
  openModal('archiveModal');
}

async function confirmArchive() {
  if (!archiveId) return;
  const artId = archiveRealArtigoId;
  try {
    if (artId) {
      await LuminaAPI.put(`/artigos/${artId}/arquivar`, { arquivado: true });
    }
  } catch (err) {
    console.warn('Erro ao arquivar na API:', err.message);
  }

  const card = document.getElementById(archiveId);
  if (card) {
    const titleText = archiveTitle;
    card.style.opacity = '0';
    card.style.transition = 'opacity .2s';
    setTimeout(() => {
      card.remove();
      updateProjCount();
      const arcGrid = document.getElementById('arcGrid');
      const empty = document.getElementById('arcEmpty');
      if (empty) empty.remove();
      const newCard = document.createElement('div');
      newCard.className = 'archived-card';
      newCard.id = 'arc-' + archiveId;
      newCard.innerHTML = `
        <div class="proj-top">
          <p class="proj-title" style="color:#5f5e5a;">${titleText}</p>
          <button class="btn-edit" style="flex-shrink:0;" onclick="unarchive('arc-${archiveId}', ${artId || 0})">
            <i class="ti ti-archive-off" style="font-size:14px;" aria-hidden="true"></i> Desarquivar
          </button>
        </div>
        <div class="proj-meta"><span><i class="ti ti-archive" aria-hidden="true"></i> Arquivado agora</span></div>
        <p class="proj-desc" style="color:#888780;">Este artigo está oculto do seu perfil público.</p>`;
      arcGrid.appendChild(newCard);
      updateArcCount();
    }, 200);
  }
  closeModal('archiveModal');
  showToast('Artigo arquivado.');
  archiveId = null;
  archiveRealArtigoId = null;
}

async function unarchive(cardId, realArtigoId) {
  const artId = realArtigoId || parseInt(String(cardId).replace(/\D+/g, ''), 10);
  try {
    if (artId) {
      await LuminaAPI.put(`/artigos/${artId}/arquivar`, { arquivado: false });
    }
  } catch (err) {
    console.warn('Erro ao desarquivar na API:', err.message);
  }

  const card = document.getElementById(cardId);
  if (card) {
    card.style.opacity = '0';
    card.style.transition = 'opacity .2s';
    setTimeout(() => {
      card.remove();
      updateArcCount();
      loadProfile();
    }, 200);
  }
  showToast('Artigo desarquivado com sucesso.');
}

function updateProjCount() {
  const c = document.querySelectorAll('#projGrid .project-card').length;
  const tabCount = document.getElementById('tabProjCount');
  const pubCount = document.getElementById('pubCount');
  if (tabCount) tabCount.textContent = c;
  if (pubCount) pubCount.textContent = c;
}

function updateArcCount() {
  const c = document.querySelectorAll('#arcGrid .archived-card').length;
  const tabArc = document.getElementById('tabArcCount');
  if (tabArc) tabArc.textContent = c;
}

/* ===================== Favoritos ===================== */
async function removeFav(id, realArtigoId) {
  const artId = realArtigoId || parseInt(String(id).replace('fav-', ''), 10);
  try {
    if (artId) {
      await LuminaAPI.post(`/artigos/${artId}/favoritar`, { leitorId: currentProfileId });
    }
  } catch (err) {
    console.warn('Erro ao remover favorito na API:', err.message);
  }

  const card = document.getElementById(id);
  if (!card) return;
  card.style.opacity = '0';
  card.style.transition = 'opacity .2s';
  setTimeout(() => {
    card.remove();
    const c = document.querySelectorAll('#favsList .fav-card').length;
    document.getElementById('tabFavCount').textContent = c;
    if (c === 0) {
      document.getElementById('favsList').innerHTML = '<div class="empty-state"><i class="ti ti-star" aria-hidden="true"></i><p>Nenhum artigo favorito ainda.</p></div>';
    }
  }, 200);
}

/* ===================== Upload de artigo ===================== */
function showFile(input) {
  const name = input.files[0]?.name || '';
  const el = document.getElementById('fileChosen');
  el.textContent = name ? '✓ ' + name : '';
  el.style.display = name ? 'block' : 'none';
  updateUploadBtn();
}

function updateUploadBtn() {
  const btn = document.getElementById('uploadBtn');
  if (btn) btn.disabled = false;
}

function selectLicense(el) {
  document.querySelectorAll('.license-opt').forEach(o => o.classList.remove('selected'));
  el.classList.add('selected');
}

function lerArquivoComoDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'));
    reader.readAsDataURL(file);
  });
}

async function submitUpload() {
  const user = LuminaAPI.getUser();
  const fileInput = document.getElementById('fileInput');
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;
  const titulo = document.getElementById('uploadTitle').value.trim();
  const resumo = document.getElementById('uploadResumo').value.trim();
  const autorasInput = document.querySelector('#uploadModal input[placeholder*="Ana Costa"]');
  const autorasNomes = autorasInput ? autorasInput.value.trim() : '';
  const selects = document.querySelectorAll('#uploadModal select');
  const areaAtuacao = selects[0] && selects[0].value ? selects[0].value.trim() : '';

  if (!file || !titulo || !resumo || !areaAtuacao) {
    showToast('Preencha todos os campos obrigatórios.');
    return;
  }

  if (!file.name.toLowerCase().endsWith('.pdf')) {
    showToast('Formato de arquivo não suportado. Utilize apenas PDF.');
    return;
  }

  if (file.size > 15 * 1024 * 1024) {
    showToast('O tamanho do arquivo excede o limite permitido.');
    return;
  }

  const statusRaw = selects[1] && selects[1].value ? selects[1].value : 'Em andamento';
  let statusArtigo = 'EM_ANDAMENTO';
  if (statusRaw.toLowerCase().includes('conclu')) statusArtigo = 'CONCLUIDA';
  if (statusRaw.toLowerCase().includes('encerr')) statusArtigo = 'ENCERRADA';

  const selectedLic = document.querySelector('#uploadModal .license-opt.selected p');
  const licenca = selectedLic ? selectedLic.textContent.trim() : 'CC BY';
  const kwInput = document.querySelector('#uploadModal input[placeholder*="gênero"]');
  const palavrasChave = kwInput ? kwInput.value.trim() : '';
  const metaTituloEl = document.getElementById('uploadMetaTitulo');
  const metaValorEl = document.getElementById('uploadMetaValor');
  const tituloMeta = metaTituloEl ? metaTituloEl.value.trim() : '';
  const valorMeta = metaValorEl && metaValorEl.value ? parseFloat(metaValorEl.value) : null;

  const btn = document.getElementById('uploadBtn');
  if (btn) btn.disabled = true;

  try {
    const pdfBase64 = await lerArquivoComoDataUrl(file);
    const res = await LuminaAPI.post('/artigos', {
      titulo,
      resumo,
      autorasNomes: autorasNomes || (user ? user.nome : ''),
      areaAtuacao,
      status: statusArtigo,
      licenca,
      palavrasChave,
      urlPdf: file.name,
      pdfBase64,
      autorId: user ? user.id : currentProfileId,
      tituloMeta: tituloMeta || undefined,
      valorMeta: valorMeta && valorMeta > 0 ? valorMeta : undefined
    });

    if (!res.ok || !res.data) {
      showToast((res.data && res.data.mensagem) || 'Erro ao publicar artigo.');
      return;
    }

    closeModal('uploadModal');
    document.getElementById('uploadTitle').value = '';
    document.getElementById('uploadResumo').value = '';
    if (autorasInput) autorasInput.value = '';
    if (kwInput) kwInput.value = '';
    if (metaTituloEl) metaTituloEl.value = '';
    if (metaValorEl) metaValorEl.value = '';
    if (fileInput) fileInput.value = '';
    const fileChosen = document.getElementById('fileChosen');
    if (fileChosen) {
      fileChosen.textContent = '';
      fileChosen.style.display = 'none';
    }

    const artigoId = res.data.dados && res.data.dados.id;
    showToast('Artigo publicado com sucesso! Redirecionando...');
    if (artigoId) {
      setTimeout(() => {
        window.location.href = `artigo.html?id=${artigoId}`;
      }, 800);
    } else {
      await loadProfile();
    }
  } catch (err) {
    showToast(err.message || 'Erro ao publicar artigo.');
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ===================== Editar artigo e adicionar meta ===================== */
let editTargetArtigoId = null;

function openEditArticle(artigoId) {
  closeMenus();
  editTargetArtigoId = artigoId;
  const listaProjetos = (profileData && (profileData.projetos || profileData.artigos)) || [];
  const art = listaProjetos.find(item => Number(item.id) === Number(artigoId));

  const titleEl = document.getElementById('editArtTitle');
  const resumoEl = document.getElementById('editArtResumo');
  const statusEl = document.getElementById('editArtStatus');
  const metaTituloEl = document.getElementById('editArtMetaTitulo');
  const metaValorEl = document.getElementById('editArtMetaValor');

  if (titleEl) titleEl.value = art ? (art.titulo || '') : '';
  if (resumoEl) resumoEl.value = art ? (art.resumo || '') : '';
  if (statusEl) statusEl.value = art ? (art.status || art.statusArtigo || 'EM_ANDAMENTO') : 'EM_ANDAMENTO';
  if (metaTituloEl) metaTituloEl.value = '';
  if (metaValorEl) metaValorEl.value = '';

  openModal('editArticleModal');
}

async function submitEditArticle() {
  if (!editTargetArtigoId) return;
  const titleEl = document.getElementById('editArtTitle');
  const resumoEl = document.getElementById('editArtResumo');
  const statusEl = document.getElementById('editArtStatus');
  const metaTituloEl = document.getElementById('editArtMetaTitulo');
  const metaValorEl = document.getElementById('editArtMetaValor');

  const titulo = titleEl ? titleEl.value.trim() : '';
  const resumo = resumoEl ? resumoEl.value.trim() : '';
  const status = statusEl ? statusEl.value : 'EM_ANDAMENTO';
  const tituloMeta = metaTituloEl ? metaTituloEl.value.trim() : '';
  const valorMeta = metaValorEl && metaValorEl.value ? parseFloat(metaValorEl.value) : null;

  if (!titulo || !resumo) {
    showToast('Preencha o título e o resumo do artigo.');
    return;
  }

  const btn = document.getElementById('saveEditArtBtn');
  if (btn) btn.disabled = true;

  try {
    const res = await LuminaAPI.put(`/artigos/${editTargetArtigoId}`, {
      titulo,
      resumo,
      status,
      tituloMeta: tituloMeta || undefined,
      valorMeta: valorMeta && valorMeta > 0 ? valorMeta : undefined
    });

    if (!res.ok) {
      showToast((res.data && res.data.mensagem) || 'Erro ao atualizar artigo.');
      return;
    }

    closeModal('editArticleModal');
    showToast('Dados do artigo atualizados com sucesso.');
    await loadProfile();
  } catch (err) {
    showToast(err.message || 'Erro ao atualizar artigo.');
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ===================== Editar perfil ===================== */
function renderTagsEdit() {
  const wrap = document.getElementById('tagsEditWrap');
  if (!wrap) return;
  wrap.innerHTML = profileTags.map((t, i) => `
    <span class="tag-edit-chip">${t}<button onclick="removeTag(${i})" aria-label="remover tag" title="Remover"><i class="ti ti-x" aria-hidden="true"></i></button></span>
  `).join('');
}

function addTag() {
  const input = document.getElementById('newTagInput');
  const val = input.value.trim();
  if (!val) return;
  profileTags.push(val);
  input.value = '';
  renderTagsEdit();
}

function removeTag(i) {
  profileTags.splice(i, 1);
  renderTagsEdit();
}

function previewPhoto(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    pendingPhotoDataUrl = e.target.result;
    document.getElementById('avatarPreview').innerHTML = `<img src="${pendingPhotoDataUrl}" alt="Pré-visualização da nova foto">`;
  };
  reader.readAsDataURL(file);
}

async function saveProfile() {
  const name = document.getElementById('editName').value.trim();
  const bio = document.getElementById('editBio').value.trim();
  const contact = document.getElementById('editContact').value.trim();

  if (!name || !contact) {
    showToast('Preencha os campos obrigatórios.');
    return;
  }

  try {
    const res = await LuminaAPI.put(`/usuarios/${currentProfileId}`, {
      nome: name,
      email: contact,
      biografia: bio,
      formacao: profileTags.join(', '),
      fotoPerfil: pendingPhotoDataUrl || (profileData?.usuario?.fotoPerfil || null)
    });

    const logged = LuminaAPI.getUser();
    if (logged && logged.id === currentProfileId && res.dados) {
      LuminaAPI.setUser(res.dados);
    }
  } catch (err) {
    console.warn('Erro ao salvar perfil na API:', err.message);
  }

  document.getElementById('profileName').textContent = name;
  document.getElementById('topbarName').textContent = name;
  document.getElementById('bioText').textContent = bio;
  document.getElementById('contactBtn').dataset.email = contact;

  const initials = LuminaAPI.getInitials(name);
  if (pendingPhotoDataUrl) {
    document.getElementById('avatarWrap').innerHTML = `<img src="${pendingPhotoDataUrl}" alt="Foto de perfil">`;
  } else {
    const avInit = document.getElementById('avatarInitials');
    if (avInit) avInit.textContent = initials;
  }

  document.getElementById('formacaoTags').innerHTML = profileTags.map(t => `
    <span class="tag"><i class="ti ${getTagIcon(t)}" aria-hidden="true"></i>${t}</span>
  `).join('');

  closeModal('editModal');
  showToast('Perfil atualizado com sucesso!');
}

/* ===================== Notificações ===================== */
function toggleNotifDropdown(e) {
  e.stopPropagation();
  document.getElementById('notifDropdown').classList.toggle('open');
}

function closeNotifDropdown() {
  const dd = document.getElementById('notifDropdown');
  if (dd) dd.classList.remove('open');
}

function updateBellCount() {
  const bell = document.getElementById('bellCount');
  if (!bell) return;
  bell.textContent = unreadNotifs;
  bell.style.display = unreadNotifs > 0 ? 'flex' : 'none';
}

async function readNotif(el, notifId) {
  if (el.classList.contains('unread')) {
    el.classList.remove('unread');
    unreadNotifs = Math.max(0, unreadNotifs - 1);
    updateBellCount();
    if (notifId) {
      try {
        await LuminaAPI.put(`/notificacoes/${notifId}/lida`, {});
      } catch (err) { /* ignore */ }
    }
  }
}

async function markAllNotifRead() {
  document.querySelectorAll('.notif-dd-item.unread').forEach(el => el.classList.remove('unread'));
  unreadNotifs = 0;
  updateBellCount();
  try {
    await LuminaAPI.put(`/notificacoes/ler-todas?leitorId=${currentProfileId}`, {});
  } catch (err) { /* ignore */ }
}

/* ===================== Toast ===================== */
function showToast(msg) {
  const t = document.getElementById('toast');
  const m = document.getElementById('toastMsg');
  if (!t || !m) return;
  m.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2600);
}

document.addEventListener('DOMContentLoaded', () => {
  updateBellCount();
  loadProfile();

  const editBtn = document.querySelector('[onclick="openModal(\'editModal\')"]');
  if (editBtn) {
    editBtn.addEventListener('click', () => {
      document.getElementById('editName').value = document.getElementById('profileName').textContent;
      document.getElementById('editBio').value = document.getElementById('bioText').textContent;
      document.getElementById('bioCharCount').textContent = document.getElementById('bioText').textContent.length;
      document.getElementById('editContact').value = document.getElementById('contactBtn').dataset.email || 'ana.costa@usp.br';
      renderTagsEdit();
    });
  }
});
