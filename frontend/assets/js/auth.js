/**
 * Lumina — Lógica de Autenticação, Cadastro e Recuperação de Senha
 * Páginas: login.html, cadastro.html, recuperar-senha.html, nova-senha.html
 */

function setProfile(profileType) {
  const userTypeInput = document.getElementById('user_type');
  if (userTypeInput) userTypeInput.value = profileType;

  const buttons = document.querySelectorAll('.profile-btn');
  buttons.forEach(btn => btn.classList.remove('active'));

  if (profileType === 'pesquisador') {
    if (buttons[0]) buttons[0].classList.add('active');
  } else {
    if (buttons[1]) buttons[1].classList.add('active');
  }

  const researcherFields = document.getElementById('researcherFields');
  const inputField = document.getElementById('field');
  const inputInstitution = document.getElementById('institution');
  const inputLattes = document.getElementById('lattes');
  const labelEmail = document.getElementById('labelEmail');
  const emailInput = document.getElementById('email');

  if (!researcherFields) return;

  if (profileType === 'pesquisador') {
    researcherFields.classList.remove('hidden');
    if (inputField) inputField.required = true;
    if (inputInstitution) inputInstitution.required = true;
    if (inputLattes) inputLattes.required = true;
    if (labelEmail) labelEmail.textContent = 'E-mail Acadêmico ou Profissional';
    if (emailInput) emailInput.placeholder = 'nome@instituicao.edu.br';
  } else {
    researcherFields.classList.add('hidden');
    if (inputField) inputField.required = false;
    if (inputInstitution) inputInstitution.required = false;
    if (inputLattes) inputLattes.required = false;
    if (labelEmail) labelEmail.textContent = 'E-mail';
    if (emailInput) emailInput.placeholder = 'seu.email@exemplo.com';
  }
}

// ─── Regras do UC01 / UC02 (as mesmas são revalidadas no servidor) ────────────
const MSG_OBRIGATORIOS = 'Preencha todos os campos obrigatórios';
const MSG_EMAIL = 'E-mail incorreto: informe um endereço válido (ex.: nome@dominio.com).';
const MIN_SENHA = 8;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// Só valida o formato do link (não consulta o CNPq)
const LATTES_RE = /^https?:\/\/(www\.)?(lattes\.cnpq\.br\/[0-9A-Za-z]+|buscatextual\.cnpq\.br\/buscatextual\/visualizacv\.(do|jsp)\?.*id=[0-9A-Za-z]+)\/?$/i;

// Nome do campo devolvido pelo servidor -> id do input na página
const CAMPOS_LOGIN = { email: 'email', senha: 'senha' };
const CAMPOS_CADASTRO = {
  nome: 'name', email: 'email', senha: 'password', confirmarSenha: 'confirm-password',
  area: 'field', instituicao: 'institution', lattes: 'lattes'
};

function mostrarMensagemForm(form, texto, erro = true) {
  let msgEl = form.querySelector('.form-feedback-msg');
  if (!msgEl) {
    msgEl = document.createElement('div');
    msgEl.className = 'form-feedback-msg';
    msgEl.setAttribute('role', 'alert');
    msgEl.style.cssText = 'padding: 10px 14px; border-radius: 8px; font-size: 13px; margin-bottom: 16px; text-align: center;';
    form.prepend(msgEl);
  }
  msgEl.style.background = erro ? '#FCEBEB' : '#EAF3DE';
  msgEl.style.color = erro ? '#A32D2D' : '#27500A';
  msgEl.style.border = erro ? '1px solid #F7C1C1' : '1px solid #C0DD97';
  msgEl.textContent = texto;
  if (typeof msgEl.scrollIntoView === 'function') {
    msgEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function limparFeedback(form) {
  form.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
  const msgEl = form.querySelector('.form-feedback-msg');
  if (msgEl) msgEl.remove();
}

/** Destaca os campos (ids) e leva o foco ao primeiro. */
function destacarCampos(ids) {
  let primeiro = null;
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('input-error');
    if (!primeiro) primeiro = el;
  });
  if (primeiro) primeiro.focus();
}

/** Mostra a mensagem de erro e destaca o(s) campo(s). */
function falhaValidacao(form, mensagem, ids) {
  mostrarMensagemForm(form, mensagem, true);
  destacarCampos(ids);
}

function setCarregando(form, ativo) {
  const btn = form.querySelector('button[type="submit"]');
  if (btn) btn.disabled = ativo;
}

/** Erro vindo do servidor: mostra a mensagem e destaca o campo indicado em dados.campo. */
function erroDoServidor(form, res, mapaCampos, padrao) {
  if (res.status === 0) {
    mostrarMensagemForm(form, 'Não foi possível conectar ao servidor. Tente novamente em instantes.', true);
    return;
  }
  const mensagem = (res.data && res.data.mensagem) || padrao;
  const campo = res.data && res.data.dados && res.data.dados.campo;
  mostrarMensagemForm(form, mensagem, true);
  if (campo && mapaCampos[campo]) destacarCampos([mapaCampos[campo]]);
}

document.addEventListener('DOMContentLoaded', () => {
  // 1. LOGIN FORM (UC02)
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    // Vindo do cadastro: o UC01 termina na criação da conta, então o acesso é feito aqui.
    if (new URLSearchParams(window.location.search).get('cadastro') === 'ok') {
      mostrarMensagemForm(loginForm, 'Cadastro realizado com sucesso! Faça login para continuar.', false);
    }

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      limparFeedback(loginForm);

      const email = document.getElementById('email').value.trim();
      const senha = document.getElementById('senha').value;

      // Fluxo Alternativo A: campos obrigatórios
      const faltando = [];
      if (!email) faltando.push('email');
      if (!senha) faltando.push('senha');
      if (faltando.length) {
        falhaValidacao(loginForm, MSG_OBRIGATORIOS, faltando.map(c => CAMPOS_LOGIN[c]));
        return;
      }

      // Fluxo Alternativo B: e-mail sem "@"
      if (!EMAIL_RE.test(email)) {
        falhaValidacao(loginForm, MSG_EMAIL, [CAMPOS_LOGIN.email]);
        return;
      }

      setCarregando(loginForm, true);
      try {
        const res = await LuminaAPI.post('/auth/login', { email, senha });
        if (res.ok && res.data && res.data.dados) {
          const usuario = res.data.dados;
          LuminaAPI.setUser(usuario);
          window.location.href = usuario.tipo === 'A' ? 'painel-admin.html' : 'perfil.html';
          return;
        }
        erroDoServidor(loginForm, res, CAMPOS_LOGIN, 'Não foi possível entrar.');
      } finally {
        setCarregando(loginForm, false);
      }
    });
  }

  // 2. CADASTRO FORM (UC01)
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      limparFeedback(registerForm);

      const nome = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const senha = document.getElementById('password').value;
      const confirmar = document.getElementById('confirm-password').value;
      const userType = document.getElementById('user_type').value || 'pesquisador';
      const isPesq = userType === 'pesquisador';
      // Área, Instituição e Lattes só existem para o perfil Pesquisadora
      const area = isPesq ? document.getElementById('field').value : '';
      const instituicao = isPesq ? document.getElementById('institution').value.trim() : '';
      const lattes = isPesq ? document.getElementById('lattes').value.trim() : '';
      const aceitou = document.getElementById('terms').checked;

      // Fluxo Alternativo A: obrigatórios (marca todos os vazios, foca o primeiro)
      const vazios = [];
      if (!nome) vazios.push('name');
      if (!email) vazios.push('email');
      if (isPesq && !area) vazios.push('field');
      if (isPesq && !instituicao) vazios.push('institution');
      if (isPesq && !lattes) vazios.push('lattes');
      if (!senha) vazios.push('password');
      if (!confirmar) vazios.push('confirm-password');
      if (vazios.length) {
        falhaValidacao(registerForm, MSG_OBRIGATORIOS, vazios);
        return;
      }
      if (!aceitou) {
        falhaValidacao(registerForm, MSG_OBRIGATORIOS + ' (aceite os Termos de Uso).', ['terms']);
        return;
      }

      // Fluxo Alternativo B: preenchimento incorreto
      if (!EMAIL_RE.test(email)) {
        falhaValidacao(registerForm, MSG_EMAIL, ['email']);
        return;
      }
      if (isPesq && !LATTES_RE.test(lattes)) {
        falhaValidacao(registerForm, 'Link do Lattes incorreto: use o formato http://lattes.cnpq.br/<código>.', ['lattes']);
        return;
      }
      if (senha.length < MIN_SENHA) {
        falhaValidacao(registerForm, `Senha incorreta: use no mínimo ${MIN_SENHA} caracteres.`, ['password']);
        return;
      }
      if (senha !== confirmar) {
        document.getElementById('confirm-password').value = '';
        falhaValidacao(registerForm, 'Confirmação de senha incorreta: as senhas não coincidem.', ['confirm-password']);
        return;
      }

      const payload = {
        nome,
        email,
        senha,
        confirmarSenha: confirmar,
        tipo: isPesq ? 'P' : 'C',
        area,
        instituicao,
        lattes
      };

      setCarregando(registerForm, true);
      try {
        const res = await LuminaAPI.post('/auth/cadastro', payload);
        if (res.ok) {
          // UC01 termina na inserção do usuário: segue para o login.
          window.location.href = 'login.html?cadastro=ok';
          return;
        }
        erroDoServidor(registerForm, res, CAMPOS_CADASTRO, 'Não foi possível concluir o cadastro.');
      } finally {
        setCarregando(registerForm, false);
      }
    });
  }

  // 3. RECUPERAR SENHA FORM (solicitação de recuperação)
  const recoverForm = document.getElementById('recoverForm');
  if (recoverForm) {
    recoverForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      limparFeedback(recoverForm);

      const email = document.getElementById('recoverEmail').value.trim();

      if (!email) {
        falhaValidacao(recoverForm, MSG_OBRIGATORIOS, ['recoverEmail']);
        return;
      }
      if (!EMAIL_RE.test(email)) {
        falhaValidacao(recoverForm, MSG_EMAIL, ['recoverEmail']);
        return;
      }

      setCarregando(recoverForm, true);
      try {
        const res = await LuminaAPI.post('/auth/recuperar-senha', { email });
        if (res.ok && res.data && res.data.dados) {
          // O servidor devolve o código que simula o "link" do e-mail.
          const token = res.data.dados.token || '';
          sessionStorage.setItem('lumina_recover_email', email);
          sessionStorage.setItem('lumina_recover_token', token);
          window.location.href =
            `nova-senha.html?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`;
          return;
        }
        erroDoServidor(recoverForm, res, { email: 'recoverEmail' }, 'Não foi possível solicitar a recuperação.');
      } finally {
        setCarregando(recoverForm, false);
      }
    });
  }

  // 4. NOVA SENHA FORM (redefinição)
  const resetForm = document.getElementById('resetForm');
  if (resetForm) {
    const params = new URLSearchParams(window.location.search);
    const email = params.get('email') || sessionStorage.getItem('lumina_recover_email') || '';
    const token = params.get('token') || sessionStorage.getItem('lumina_recover_token') || '';
    const CAMPOS_RESET = { novaSenha: 'novaSenha', confirmarSenha: 'confirmarSenha' };

    // Abriu a página direto, sem passar pela solicitação de recuperação
    if (!email || !token) {
      mostrarMensagemForm(resetForm, 'Link de recuperação inválido. Solicite uma nova recuperação de senha.', true);
      setCarregando(resetForm, true);
    }

    resetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      limparFeedback(resetForm);

      const novaSenha = document.getElementById('novaSenha').value;
      const confirmar = document.getElementById('confirmarSenha').value;

      const vazios = [];
      if (!novaSenha) vazios.push('novaSenha');
      if (!confirmar) vazios.push('confirmarSenha');
      if (vazios.length) {
        falhaValidacao(resetForm, MSG_OBRIGATORIOS, vazios);
        return;
      }
      if (novaSenha.length < MIN_SENHA) {
        falhaValidacao(resetForm, `Senha incorreta: use no mínimo ${MIN_SENHA} caracteres.`, ['novaSenha']);
        return;
      }
      if (novaSenha !== confirmar) {
        document.getElementById('confirmarSenha').value = '';
        falhaValidacao(resetForm, 'Confirmação de senha incorreta: as senhas não coincidem.', ['confirmarSenha']);
        return;
      }

      let concluido = false;
      setCarregando(resetForm, true);
      try {
        const res = await LuminaAPI.post('/auth/nova-senha', {
          email, token, novaSenha, confirmarSenha: confirmar
        });
        if (res.ok) {
          concluido = true;
          sessionStorage.removeItem('lumina_recover_email');
          sessionStorage.removeItem('lumina_recover_token');
          mostrarMensagemForm(resetForm, (res.data && res.data.mensagem) || 'Senha alterada com sucesso!', false);
          setTimeout(() => { window.location.href = 'login.html'; }, 1800);
          return;
        }
        erroDoServidor(resetForm, res, CAMPOS_RESET, 'Erro ao redefinir a senha.');
      } finally {
        if (!concluido) setCarregando(resetForm, false);
      }
    });
  }
});
