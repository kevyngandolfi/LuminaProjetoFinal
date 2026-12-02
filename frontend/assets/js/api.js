/**
 * Lumina — Cliente HTTP RESTful e Gestão de Sessão no Front-end
 * Comunica-se com os Servlets Jakarta EE em /api/*
 */
(function () {
  'use strict';

  const STORAGE_KEY_USER = 'lumina_usuario_logado';

  function resolverApiBase() {
    if (window.LUMINA_API_BASE) {
      return window.LUMINA_API_BASE;
    }
    const { protocol, hostname, port, pathname } = window.location;
    if (protocol.startsWith('http') && port === '8080') {
      const partes = pathname.split('/').filter(Boolean);
      if (partes.length > 0 && !partes[0].endsWith('.html')) {
        return `/${partes[0]}/api`;
      }
      return '/api';
    }
    return `http://${hostname || 'localhost'}:8080/LuminaBackend/api`;
  }

  const API_BASE = resolverApiBase();

  async function request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
    const config = {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...(options.headers || {})
      },
      credentials: 'include',
      ...options
    };

    try {
      const response = await fetch(url, config);
      const text = await response.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch (_) {
        data = text;
      }
      return {
        ok: response.ok,
        status: response.status,
        data: data
      };
    } catch (err) {
      console.warn('[LuminaAPI] Falha de comunicação com o servidor:', err.message);
      return {
        ok: false,
        status: 0,
        error: err.message,
        data: null
      };
    }
  }

  function getUser() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_USER);
      if (raw) {
        return JSON.parse(raw);
      }
      
    } catch (e) {
      console.warn('Erro ao ler sessão local:', e);
    }
    return null;
  }

  function setUser(usuario) {
    if (!usuario) {
      clearUser();
      return;
    }
    if (!usuario.iniciais) {
      usuario.iniciais = gerarIniciais(usuario.nome);
    }
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(usuario));
    localStorage.setItem('lumina_userName', usuario.nome);
  }

  function clearUser() {
    localStorage.removeItem(STORAGE_KEY_USER);
    localStorage.removeItem('lumina_userName');
  }

  async function logout() {
    await request('/auth/logout', { method: 'POST' });
    clearUser();
    window.location.href = 'index.html';
  }

  // Troca os caracteres que o HTML interpretaria por versões inofensivas
  function escapar(texto) {
    return String(texto ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function gerarIniciais(nome) {
    if (!nome) return 'LU';
    const limpo = nome.replace(/^(dra?\.|profa?\.|eng\.)\s*/i, '').trim();
    const partes = limpo.split(/\s+/).filter(Boolean);
    if (partes.length === 0) return 'LU';
    if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  }

  function formatDate(valor) {
    if (!valor) return '';
    const str = String(valor).trim();
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(str)) {
      return str;
    }
    const isoDateOnly = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:Z)?$/i);
    if (isoDateOnly) {
      const data = new Date(Number(isoDateOnly[1]), Number(isoDateOnly[2]) - 1, Number(isoDateOnly[3]));
      return data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
    }
    const limpo = str.replace(/\[[^\]]+\]$/, '');
    const data = new Date(limpo);
    if (Number.isNaN(data.getTime())) {
      return str;
    }
    return data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatarMoeda(valor) {
    const num = Number(valor || 0);
    return num.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  function syncHeaderAuth() {
    const authContainer = document.getElementById('nav-auth-container');
    if (!authContainer) return;

    const user = getUser();
    if (!user) return;

    const initials = user.iniciais || gerarIniciais(user.nome);
    const roleLabel = user.papelLabel || (user.tipo === 'A' ? 'Admin' : user.tipo === 'C' ? 'Leitora' : 'Pesquisadora');
    const destino = user.tipo === 'A' ? 'painel-admin.html' : 'perfil.html';

    authContainer.innerHTML = `
      <div class="user-profile" onclick="window.location.href='${destino}'" style="display: flex; align-items: center; gap: 10px; cursor: pointer;">
        <div class="avatar" style="width: 36px; height: 36px; background: linear-gradient(135deg, #C47B5A, #8B4A2F); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: 500; font-size: 13px;">${initials}</div>
        <div style="display: flex; flex-direction: column; text-align: left;">
          <span style="font-size: 13px; font-weight: 500; color: var(--ink); line-height: 1.2;">${user.nome}</span>
          <span style="font-size: 11px; color: var(--muted);">${roleLabel}</span>
        </div>
      </div>
      <button class="btn-nav btn-nav-ghost" onclick="LuminaAPI.logout()" style="padding: 6px 12px; font-size: 12px;">Sair</button>
    `;
  }

  window.LuminaAPI = {
    API_BASE,
    request,
    get: (endpoint) => request(endpoint, { method: 'GET' }),
    post: (endpoint, body) => request(endpoint, { method: 'POST', body: JSON.stringify(body || {}) }),
    put: (endpoint, body) => request(endpoint, { method: 'PUT', body: JSON.stringify(body || {}) }),
    del: (endpoint) => request(endpoint, { method: 'DELETE' }),
    getUser,
    setUser,
    clearUser,
    logout,
    escapar,
    gerarIniciais,
    getInitials: gerarIniciais,
    formatDate,
    formatarMoeda,
    syncHeaderAuth
  };

  document.addEventListener('DOMContentLoaded', syncHeaderAuth);
})();
