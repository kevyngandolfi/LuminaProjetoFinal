/**
 * Lumina - Painel de Administração (painel-admin.js)
 */

const USERS_FALLBACK = [
  { id: 1, name: 'Dra. Ana Costa', email: 'ana.costa@usp.br', role: 'Pesquisadora', status: 'Ativo', since: '12/03/2024', articles: 4, av: 'AC', avc: '', bio: 'Pesquisadora em sociologia com foco em equidade de gênero na ciência brasileira.', lattes: 'http://lattes.cnpq.br/1234', area: 'Sociologia', suspensionReason: '' },
  { id: 2, name: 'Julia Santos', email: 'julia.santos@gmail.com', role: 'Leitora', status: 'Ativo', since: '04/08/2024', articles: 0, av: 'JS', avc: 'r', bio: 'Estudante de graduação em ciências sociais.', lattes: '-', area: 'Ciências Sociais', suspensionReason: '' },
  { id: 3, name: 'Profa. Carla Duarte', email: 'carla.duarte@unicamp.br', role: 'Pesquisadora', status: 'Ativo', since: '20/01/2024', articles: 1, av: 'CD', avc: 'g', bio: 'Bióloga, pesquisadora em ecologia e biodiversidade da Mata Atlântica.', lattes: 'http://lattes.cnpq.br/5678', area: 'Biologia', suspensionReason: '' },
  { id: 4, name: 'Paulo Ribeiro', email: 'paulo.r@outlook.com', role: 'Leitora', status: 'Suspenso', since: '03/11/2023', articles: 0, av: 'PR', avc: '', bio: 'Usuário leitor.', lattes: '-', area: '-', suspensionReason: 'Conduta imprópria' },
  { id: 5, name: 'Dra. Renata Moura', email: 'renata.moura@fiocruz.br', role: 'Pesquisadora', status: 'Ativo', since: '15/06/2024', articles: 1, av: 'RM', avc: 'r', bio: 'Médica pesquisadora na área de saúde coletiva e sepse.', lattes: 'http://lattes.cnpq.br/9012', area: 'Medicina', suspensionReason: '' },
  { id: 6, name: 'Maria Carvalho', email: 'maria.c@hotmail.com', role: 'Leitora', status: 'Inativo', since: '22/02/2024', articles: 0, av: 'MC', avc: 'g', bio: 'Aposentada, leitora ocasional.', lattes: '-', area: '-', suspensionReason: '' },
  { id: 13, name: 'Admin Geral', email: 'admin@lumina.edu.br', role: 'Administrador', status: 'Ativo', since: '01/01/2024', articles: 0, av: 'AG', avc: '', bio: 'Conta administrativa geral da plataforma Lumina.', lattes: '-', area: '-', suspensionReason: '' }
];

const REPORTS_FALLBACK = [
  { id: 1, author: 'Paulo Ribeiro', authorAv: 'PR', authorAvc: '', article: 'Representatividade feminina na ciência brasileira', text: 'Isso é completamente falso e tendencioso. Qualquer pessoa sabe que os dados foram fabricados para a agenda política.', category: 'Conduta imprópria', catClass: 'rt-conduta', description: 'Ataque gratuito e acusação sem provas contra os dados da pesquisa.', reporter: 'Dra. Ana Costa', time: 'há 3 horas', userId: 4 },
  { id: 2, author: 'Usuário Anônimo', authorAv: 'UA', authorAvc: 'g', article: 'Detecção precoce de sepse via biomarcadores inflamatórios', text: 'Buy followers cheap! Limited offer: www.spam-link.com get 10000 followers NOW!!', category: 'Spam', catClass: 'rt-spam', description: 'Link malicioso de venda de seguidores nos comentários.', reporter: 'Dra. Renata Moura', time: 'há 1 dia', userId: null },
  { id: 3, author: 'Lucas Ferreira', authorAv: 'LF', authorAvc: 'r', article: 'Impacto das mudanças climáticas na biodiversidade da Mata Atlântica', text: 'Este trecho foi copiado ipsis litteris do artigo "Climate Change in Brazilian Biomes" publicado em 2022 na Nature.', category: 'Plágio', catClass: 'rt-plagio', description: 'Acusação de plágio a ser verificada pela moderação.', reporter: 'Profa. Carla Duarte', time: 'há 2 dias', userId: 16 }
];

const TAGS_INIT = ['Sociologia', 'Biologia', 'Engenharia', 'Medicina', 'Física', 'Química', 'Psicologia', 'Educação', 'Direito', 'Economia', 'Nutrição', 'Enfermagem', 'Geologia', 'Oceanografia'];

let tags = TAGS_INIT.map((t, i) => ({ id: i + 1, nome: t, count: 0 }));
let usersData = USERS_FALLBACK.map(u => ({ ...u }));
let reportsData = REPORTS_FALLBACK.map(r => ({ ...r }));
let activeUserId = null;
let activeReportId = null;
let toastTimer = null;

function esc(valor) {
  return LuminaAPI.escapar(valor);
}

function getApiMsg(res, fallback) {
  if (res && res.data && typeof res.data === 'object' && res.data.mensagem) {
    return res.data.mensagem;
  }
  return fallback;
}

function mapStatusFromDB(u) {
  if (u && u.statusLabel) return u.statusLabel;
  const s = (u && u.situacao ? u.situacao : '').toUpperCase();
  if (s === 'S' || s === 'SUSPENSO') return 'Suspenso';
  if (s === 'I' || s === 'INATIVO') return 'Inativo';
  return 'Ativo';
}

function mapRoleFromDB(u) {
  const tipo = (u && (u.tipo || u.cargo) ? (u.tipo || u.cargo) : '').toUpperCase();
  if (tipo === 'P' || tipo === 'PESQUISADORA') return 'Pesquisadora';
  if (tipo === 'A' || tipo === 'ADMIN' || tipo === 'ADMINISTRADOR') return 'Administrador';
  if (u && u.papelLabel) {
    return u.papelLabel === 'Admin' ? 'Administrador' : u.papelLabel;
  }
  return 'Leitora';
}

function getRoleBadgeClass(role) {
  if (role === 'Pesquisadora') return 'rb-pesq';
  if (role === 'Administrador') return 'rb-adm';
  return 'rb-leit';
}

function getStatusBadgeClass(status) {
  if (status === 'Suspenso') return 'sb-suspenso';
  if (status === 'Inativo') return 'sb-inativo';
  return 'sb-ativo';
}

function getCatClass(motivo) {
  const m = (motivo || '').toLowerCase();
  if (m.includes('plágio') || m.includes('plagio')) return 'rt-plagio';
  if (m.includes('spam')) return 'rt-spam';
  return 'rt-conduta';
}

function formatMoedaBRL(valor) {
  return 'R$ ' + LuminaAPI.formatarMoeda(valor || 0);
}

function syncAdminHeader() {
  const user = LuminaAPI.getUser();
  const el = document.getElementById('adminUserName');
  if (el && user && user.nome) {
    el.textContent = user.nome;
  }
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function renderMetricsCards(d) {
  const totalUsers = d.totalUsuarios ?? usersData.length;
  const pesquisadorasAtivas = d.pesquisadorasAtivas ?? usersData.filter(u => u.role === 'Pesquisadora' && u.status === 'Ativo').length;
  const totalLeitores = d.totalLeitores ?? usersData.filter(u => u.role === 'Leitora').length;
  const totalPesquisadoras = d.totalPesquisadoras ?? usersData.filter(u => u.role === 'Pesquisadora').length;

  setText('metTotalUsuarios', Number(totalUsers).toLocaleString('pt-BR'));
  setText('metSubUsuarios', `${totalPesquisadoras} pesquisadoras · ${totalLeitores} leitores`);
  setText('metTotalArtigos', Number(d.totalArtigos ?? 0).toLocaleString('pt-BR'));
  setText('metTotalArrecadado', formatMoedaBRL(d.totalArrecadado ?? 0));
  setText('metDenuncias', d.denunciasAbertas ?? reportsData.length);
  setText('metPesquisadoras', Number(pesquisadorasAtivas).toLocaleString('pt-BR'));
  setText('metSubPesquisadoras', `de ${totalUsers} usuários cadastrados`);
  setText('metVisualizacoes', Number(d.visualizacoesTotal ?? 0).toLocaleString('pt-BR'));
  setText('metComentarios', Number(d.totalComentarios ?? 0).toLocaleString('pt-BR'));
  setText('metSuspensos', d.contasSuspensas ?? usersData.filter(u => u.status === 'Suspenso').length);
}

function renderAreaMetrics(lista) {
  const tbody = document.getElementById('metricsAreaBody');
  if (!tbody) return;
  if (!Array.isArray(lista) || lista.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#888780;padding:1.5rem;font-size:12px;">Nenhum dado encontrado para o período selecionado.</td></tr>';
    return;
  }
  tbody.innerHTML = lista.map(item => `
    <tr>
      <td>${esc(item.area)}</td>
      <td>${Number(item.artigos || 0).toLocaleString('pt-BR')}</td>
      <td>${Number(item.visualizacoes || 0).toLocaleString('pt-BR')}</td>
      <td>${formatMoedaBRL(item.financiamento || 0)}</td>
    </tr>
  `).join('');
}

async function loadAdminData() {
  syncAdminHeader();
  try {
    const res = await LuminaAPI.get('/admin/metricas');
    if (!res.ok || !res.data || typeof res.data !== 'object' || Array.isArray(res.data)) {
      throw new Error(getApiMsg(res, 'Erro ao carregar dados.'));
    }
    const d = res.data;

    if (Array.isArray(d.usuarios)) {
      const avColors = ['', 'r', 'g'];
      usersData = d.usuarios.map((u, idx) => ({
        id: u.id,
        name: u.nome || 'Usuário',
        email: u.email || '-',
        role: mapRoleFromDB(u),
        status: mapStatusFromDB(u),
        since: u.dataCadastroFormatada || LuminaAPI.formatDate(u.dataCadastro) || '-',
        articles: typeof u.quantidadeArtigos === 'number' ? u.quantidadeArtigos : 0,
        av: u.iniciais || LuminaAPI.getInitials(u.nome),
        avc: avColors[idx % avColors.length],
        bio: u.biografia || 'Sem biografia informada.',
        lattes: u.linkLattes || '-',
        area: u.areaAtuacao && u.areaAtuacao !== '-' ? u.areaAtuacao : (u.formacao || '-'),
        suspensionReason: u.motivoSuspensao || ''
      }));
    }

    if (Array.isArray(d.tags)) {
      tags = d.tags.map(t => ({
        id: t.id,
        nome: t.tipo || t.nome || '',
        count: typeof t.quantidadeArtigos === 'number' ? t.quantidadeArtigos : 0
      }));
    }

    if (Array.isArray(d.denuncias)) {
      const avColors = ['', 'g', 'r'];
      reportsData = d.denuncias.map((r, idx) => {
        const autorNome = (r.comentario && r.comentario.leitor && r.comentario.leitor.nome)
          || r.autorComentarioNome
          || 'Usuário Anônimo';
        const autorId = (r.comentario && r.comentario.leitor && r.comentario.leitor.id)
          ?? r.autorComentarioId
          ?? null;
        const motivo = r.categoria || r.motivo || 'Conduta imprópria';
        const texto = (r.comentario && (r.comentario.conteudo || r.comentario.descricao))
          || r.comentarioTexto
          || '';
        return {
          id: r.id,
          author: autorNome,
          authorAv: r.autorComentarioIniciais || LuminaAPI.getInitials(autorNome),
          authorAvc: avColors[idx % avColors.length],
          article: (r.comentario && r.comentario.tituloArtigo) || r.artigoTitulo || 'Artigo científico',
          text: texto,
          category: motivo,
          catClass: getCatClass(motivo),
          description: r.descricao || '',
          reporter: r.denuncianteNome || '',
          time: LuminaAPI.formatDate(r.dataDenuncia) || r.tempoRelativo || 'recente',
          userId: autorId
        };
      });
    }

    renderMetricsCards(d);
    renderAreaMetrics(d.metricasPorArea);
  } catch (err) {
    console.warn('Falha ao carregar métricas do servidor:', err.message);
    showToast('Erro ao carregar dados.');
    renderMetricsCards({});
    renderAreaMetrics([]);
  }

  renderUsers(usersData);
  renderTags();
  renderReports();
  updateSuspCount();
}

function goTab(name, btn) {
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const target = document.getElementById('tab-' + name);
  if (target) target.classList.add('active');
  if (btn) btn.classList.add('active');
  if (name === 'users') renderUsers(usersData);
  if (name === 'tags') renderTags();
  if (name === 'reports') renderReports();
}

function renderUsers(list) {
  const q = document.getElementById('userSearch').value.toLowerCase();
  const rf = document.getElementById('roleFilter').value;
  const sf = document.getElementById('statusFilter').value;
  const filtered = list.filter(u => {
    if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
    if (rf && u.role !== rf) return false;
    if (sf && u.status !== sf) return false;
    return true;
  });
  const tbody = document.getElementById('usersTbody');
  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#b4b2a9;padding:2rem;font-size:12px;">Nenhum usuário encontrado para a busca realizada.</td></tr>';
    return;
  }
  tbody.innerHTML = filtered.map(u => {
    const sbc = getStatusBadgeClass(u.status);
    const rbc = getRoleBadgeClass(u.role);
    const canDeact = u.status === 'Ativo';
    const canSuspend = u.status !== 'Suspenso';
    const canReact = u.status === 'Inativo' || u.status === 'Suspenso';
    return `<tr>
      <td><div class="user-cell"><div class="av ${esc(u.avc)}">${esc(u.av)}</div><div><p class="user-name">${esc(u.name)}</p><p class="user-email">${esc(u.email)}</p></div></div></td>
      <td><span class="role-badge ${rbc}">${esc(u.role)}</span></td>
      <td><span class="status-badge ${sbc}" id="ustatus-${u.id}">${esc(u.status)}</span></td>
      <td style="color:#888780;">${esc(u.since)}</td>
      <td style="text-align:center;">${u.articles}</td>
      <td><div class="actions-cell">
        <button class="act-btn info" onclick="openView(${u.id})" title="Ver dados"><span class="material-symbols-outlined">visibility</span></button>
        ${canDeact ? `<button class="act-btn warn" onclick="openDeact(${u.id})" title="Desativar"><span class="material-symbols-outlined">account_circle_off</span></button>` : ''}
        ${canSuspend ? `<button class="act-btn danger" onclick="openSuspend(${u.id})" title="Suspender"><span class="material-symbols-outlined">person_remove</span></button>` : ''}
        ${canReact ? `<button class="act-btn" onclick="reactivate(${u.id})" title="Reativar"><span class="material-symbols-outlined">account_circle</span></button>` : ''}
      </div></td>
    </tr>`;
  }).join('');
}

function filterUsers() {
  renderUsers(usersData);
}

function openView(id) {
  const u = usersData.find(x => x.id === id);
  if (!u) {
    showToast('Não foi possível localizar o usuário especificado.');
    return;
  }
  document.getElementById('mvTitle').textContent = u.name;
  document.getElementById('mvSub').textContent = u.email;
  const sbc = getStatusBadgeClass(u.status);
  const rbc = getRoleBadgeClass(u.role);
  const lattesHtml = u.lattes && u.lattes !== '-'
    ? `<a href="${esc(u.lattes.startsWith('http') ? u.lattes : 'https://' + u.lattes)}" target="_blank" rel="noopener noreferrer" style="color:#185FA5;text-decoration:none;">${esc(u.lattes)}</a>`
    : '-';

  document.getElementById('mvBody').innerHTML = `
    <div class="detail-row"><p class="dr-label">Perfil</p><p class="dr-val"><span class="role-badge ${rbc}">${esc(u.role)}</span></p></div>
    <div class="detail-row"><p class="dr-label">Status</p><p class="dr-val"><span class="status-badge ${sbc}">${esc(u.status)}</span></p></div>
    ${u.status === 'Suspenso' && u.suspensionReason ? `<div class="detail-row"><p class="dr-label">Suspensão</p><p class="dr-val" style="color:#791F1F;">${esc(u.suspensionReason)}</p></div>` : ''}
    <div class="detail-row"><p class="dr-label">Cadastro</p><p class="dr-val">${esc(u.since)}</p></div>
    <div class="detail-row"><p class="dr-label">Artigos</p><p class="dr-val">${u.articles} publicados</p></div>
    <div class="detail-row"><p class="dr-label">Área</p><p class="dr-val">${esc(u.area)}</p></div>
    <div class="detail-row"><p class="dr-label">Lattes</p><p class="dr-val">${lattesHtml}</p></div>
    <div class="detail-row"><p class="dr-label">Biografia</p><p class="dr-val" style="color:#5f5e5a;">${esc(u.bio)}</p></div>`;
  openModal('modalView');
}

function openDeact(id) {
  const u = usersData.find(x => x.id === id);
  if (!u) {
    showToast('Não foi possível localizar o usuário especificado.');
    return;
  }
  if (u.role === 'Administrador') {
    showToast('Não é possível excluir um administrador.');
    return;
  }
  if (u.status === 'Inativo') {
    showToast('Usuário já encontra-se desativado.');
    return;
  }
  activeUserId = id;
  document.getElementById('deactName').textContent = u.name + ' — ' + u.email;
  openModal('modalDeact');
}

async function confirmDeact() {
  const u = usersData.find(x => x.id === activeUserId);
  if (!u) {
    closeModal('modalDeact');
    showToast('Não foi possível localizar o usuário especificado.');
    return;
  }
  const res = await LuminaAPI.post(`/admin/usuarios/${u.id}/situacao`, { situacao: 'I' });
  closeModal('modalDeact');
  activeUserId = null;

  if (!res.ok) {
    showToast(getApiMsg(res, 'Erro ao processar alteração de status do usuário.'));
    return;
  }
  u.status = 'Inativo';
  u.suspensionReason = '';
  renderUsers(usersData);
  updateSuspCount();
  showToast('Conta de ' + u.name + ' desativada.');
}

function openSuspend(id) {
  const u = usersData.find(x => x.id === id);
  if (!u) {
    showToast('Não foi possível localizar o usuário especificado.');
    return;
  }
  if (u.role === 'Administrador') {
    showToast('Não é possível excluir um administrador.');
    return;
  }
  activeUserId = id;
  document.getElementById('suspendName').textContent = u.name + ' — ' + u.email;
  document.getElementById('suspendReason').value = '';
  const untilInput = document.getElementById('suspendUntil');
  if (untilInput) {
    untilInput.min = new Date().toISOString().split('T')[0];
    untilInput.value = '';
  }
  openModal('modalSuspend');
}

async function confirmSuspend() {
  const reason = document.getElementById('suspendReason').value;
  const untilInput = document.getElementById('suspendUntil');
  const until = untilInput ? untilInput.value : '';
  if (!reason || !until) {
    showToast('Preencha todos os campos obrigatórios para suspensão.');
    return;
  }
  const u = usersData.find(x => x.id === activeUserId);
  if (!u) {
    closeModal('modalSuspend');
    showToast('Não foi possível localizar o usuário especificado.');
    return;
  }

  const res = await LuminaAPI.post(`/admin/usuarios/${u.id}/situacao`, {
    situacao: 'S',
    motivo: reason,
    prazo: until
  });
  closeModal('modalSuspend');
  activeUserId = null;

  if (!res.ok) {
    showToast(getApiMsg(res, 'Erro ao processar alteração de status do usuário.'));
    return;
  }
  const atualizado = res.data && res.data.dados ? res.data.dados : null;
  u.status = 'Suspenso';
  u.suspensionReason = atualizado && atualizado.motivoSuspensao ? atualizado.motivoSuspensao : reason;
  renderUsers(usersData);
  updateSuspCount();
  showToast('Conta de ' + u.name + ' suspensa.');
}

async function reactivate(id) {
  const u = usersData.find(x => x.id === id);
  if (!u) {
    showToast('Não foi possível localizar o usuário especificado.');
    return;
  }
  const res = await LuminaAPI.post(`/admin/usuarios/${u.id}/situacao`, { situacao: 'A' });
  if (!res.ok) {
    showToast(getApiMsg(res, 'Erro ao processar alteração de status do usuário.'));
    return;
  }
  u.status = 'Ativo';
  u.suspensionReason = '';
  renderUsers(usersData);
  updateSuspCount();
  showToast('Conta de ' + u.name + ' reativada.');
}

function updateSuspCount() {
  const c = usersData.filter(u => u.status === 'Suspenso').length;
  setText('metSuspensos', c);
}

function renderTags() {
  const grid = document.getElementById('tagsGrid');
  if (!tags.length) {
    grid.innerHTML = '<p style="font-size:12px;color:#888780;">Nenhuma tag cadastrada.</p>';
    return;
  }
  grid.innerHTML = tags.map((t, i) => {
    const label = typeof t === 'string' ? t : t.nome;
    const cnt = typeof t === 'object' && typeof t.count === 'number' ? t.count : 0;
    return `
      <span class="tag-pill">${esc(label)}
        <span class="cnt">${cnt}</span>
        <button class="del" onclick="removeTag(${i})" aria-label="remover tag ${esc(label)}"><i class="ti ti-x" aria-hidden="true"></i></button>
      </span>`;
  }).join('');
}

async function addTag() {
  const inp = document.getElementById('newTagInput');
  const val = inp.value.trim();
  if (!val) {
    showToast('O nome da tag é obrigatório.');
    return;
  }
  if (tags.some(t => (typeof t === 'string' ? t : t.nome).toLowerCase() === val.toLowerCase())) {
    showToast('Esta tag já existe.');
    return;
  }

  const res = await LuminaAPI.post('/tags', { tipo: val });
  if (!res.ok) {
    showToast(getApiMsg(res, 'Erro ao adicionar tag.'));
    return;
  }
  const criada = res.data && res.data.dados ? res.data.dados : null;
  tags.push({
    id: criada ? criada.id : Date.now(),
    nome: criada ? (criada.tipo || criada.nome || val) : val,
    count: criada && typeof criada.quantidadeArtigos === 'number' ? criada.quantidadeArtigos : 0
  });
  inp.value = '';
  renderTags();
  showToast('Tag "' + val + '" adicionada.');
}

async function removeTag(i) {
  const t = tags[i];
  if (!t) return;
  const label = typeof t === 'string' ? t : t.nome;
  if (typeof t === 'object' && t.id) {
    const res = await LuminaAPI.del(`/tags/${t.id}`);
    if (!res.ok) {
      showToast(getApiMsg(res, 'Erro ao remover tag.'));
      return;
    }
  }
  tags.splice(i, 1);
  renderTags();
  showToast('Tag "' + label + '" removida.');
}

function renderReports() {
  const list = document.getElementById('reportsList');
  if (!reportsData.length) {
    list.innerHTML = '<div class="empty"><i class="ti ti-checks" aria-hidden="true"></i><p>Sem denúncias pendentes para moderação.</p></div>';
    updateReportCount();
    return;
  }
  list.innerHTML = reportsData.map(r => `
    <div class="comment-card flagged" id="report-${r.id}">
      <div class="cc-header">
        <div class="cc-left">
          <div class="av ${esc(r.authorAvc)}">${esc(r.authorAv)}</div>
          <div><p class="cc-author">${esc(r.author)}</p><p class="cc-article">em: ${esc(r.article)}</p></div>
        </div>
        <span class="cc-time">${esc(r.time)}</span>
      </div>
      <p class="cc-text">"${esc(r.text)}"</p>
      ${r.description ? `<p class="cc-article" style="margin-bottom:8px;color:#501313;">Motivo${r.reporter ? ` (${esc(r.reporter)})` : ''}: ${esc(r.description)}</p>` : ''}
      <div class="cc-footer">
        <span class="report-tag ${esc(r.catClass)}">${esc(r.category)}</span>
        <div class="cc-actions">
          <button class="act-btn" onclick="openIgnore(${r.id})" title="Marcar como falsa"><i class="ti ti-checks" aria-hidden="true"></i> Falsa</button>
          ${r.userId ? `<button class="act-btn warn" onclick="openSuspendFromReport(${r.id})" title="Suspender autor"><span class="material-symbols-outlined">person_remove</span> Suspender autor</button>` : ''}
          <button class="act-btn danger" onclick="openRemove(${r.id})" title="Remover comentário"><i class="ti ti-trash" aria-hidden="true"></i> Remover</button>
        </div>
      </div>
    </div>`).join('');
  updateReportCount();
}

function openRemove(id) {
  activeReportId = id;
  const r = reportsData.find(x => x.id === id);
  if (r) {
    document.getElementById('remCommentPreview').textContent = r.text.substring(0, 120) + (r.text.length > 120 ? '...' : '');
  }
  openModal('modalRem');
}

async function confirmRemove() {
  if (!activeReportId) return;
  const adminUser = LuminaAPI.getUser();
  const res = await LuminaAPI.post(`/admin/denuncias/${activeReportId}/remover`, {
    adminId: adminUser ? adminUser.id : 13
  });
  closeModal('modalRem');
  if (!res.ok) {
    showToast('Não foi possível remover o comentário, tente novamente.');
    activeReportId = null;
    return;
  }
  reportsData = reportsData.filter(r => r.id !== activeReportId);
  activeReportId = null;
  renderReports();
  showToast('Comentário removido com sucesso.');
}

function openIgnore(id) {
  activeReportId = id;
  openModal('modalIgnore');
}

async function confirmIgnore() {
  if (!activeReportId) return;
  const adminUser = LuminaAPI.getUser();
  const res = await LuminaAPI.post(`/admin/denuncias/${activeReportId}/ignorar`, {
    adminId: adminUser ? adminUser.id : 13
  });
  closeModal('modalIgnore');
  if (!res.ok) {
    showToast(getApiMsg(res, 'Erro ao arquivar denúncia.'));
    activeReportId = null;
    return;
  }
  reportsData = reportsData.filter(r => r.id !== activeReportId);
  activeReportId = null;
  renderReports();
  showToast('Denúncia arquivada como falsa.');
}

function openSuspendFromReport(reportId) {
  const r = reportsData.find(x => x.id === reportId);
  if (!r || !r.userId) return;
  openSuspend(r.userId);
}

function updateReportCount() {
  const c = reportsData.length;
  const badge = document.getElementById('reportBadge');
  if (badge) {
    badge.textContent = c;
    badge.style.display = c === 0 ? 'none' : '';
  }
  setText('metDenuncias', c);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

function showToast(msg) {
  const t = document.getElementById('toast');
  const m = document.getElementById('toastMsg');
  if (!t || !m) return;
  m.textContent = msg;
  t.style.display = 'flex';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.style.display = 'none'; }, 3000);
}

document.addEventListener('DOMContentLoaded', () => {
  loadAdminData();
});
