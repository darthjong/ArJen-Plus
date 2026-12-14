(function (global) {
  'use strict';

  var U = global.ArJenUtils;
  var Tools = global.ArJenToolViews;
  var root = document.getElementById('app-root');
  if (!root || !U) return;

  var THEME_STORAGE_KEY = 'arjen_plus_theme_v1';
  var NAV_ITEMS = [
    { id: 'overview', label: 'Overview', icon: 'overview' },
    { id: 'profile', label: 'My Profile', icon: 'user' },
    { id: 'security', label: 'Security & 2FA', icon: 'shield-check' },
    { id: 'card', label: 'Digital Business Card', icon: 'credit-card' },
    { id: 'qr', label: 'QR Code Generator', icon: 'qr-code' },
    { id: 'shortener', label: 'URL Shortener', icon: 'link' },
    { id: 'signature', label: 'Email Signature', icon: 'mail' },
  ];

  function getInitialTheme() {
    try {
      var saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    return 'light';
  }

  function applyTheme(theme) {
    var dark = theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (e) {}
  }

  function getInitialTool() {
    try {
      var params = new URLSearchParams(window.location.search);
      var raw = params.get('tool');
      for (var i = 0; i < NAV_ITEMS.length; i++) {
        if (NAV_ITEMS[i].id === raw) return raw;
      }
    } catch (e) {}
    return 'overview';
  }

  function syncUrlTool(toolId) {
    try {
      var url = new URL(window.location.href);
      if (toolId === 'overview') {
        url.searchParams.delete('tool');
      } else {
        url.searchParams.set('tool', toolId);
      }
      window.history.replaceState({}, '', url.toString());
    } catch (e) {}
  }

  var boot = global.__ARJEN_BOOT__ || {};
  var state = {
    theme: getInitialTheme(),
    user: boot.user || null,
    totpStatus: boot.totpStatus || { enabled: false, backupCodesRemaining: 0, serverEncrypted: false },
    twoFactorVerified: Boolean(boot.twoFactorVerified),
    activeTool: getInitialTool(),
    mobileMenuOpen: false,
    workspaceLoading: false,
    workspaceError: '',
    workspace: null,
    activeCleanup: null,
    prefillShortenerUrl: '',
    prefillQrUrl: '',
  };

  applyTheme(state.theme);

  function clearActiveCleanup() {
    if (typeof state.activeCleanup === 'function') {
      try {
        state.activeCleanup();
      } catch (e) {}
    }
    state.activeCleanup = null;
  }

  function buildEmptyWorkspace(user) {
    var fullName = (user && user.displayName) || '';
    var email = (user && user.email) || '';
    var uid = (user && user.uid) || 'user';
    var baseSource = fullName.trim() || (email ? email.split('@')[0] : '') || ('user-' + uid.slice(0, 6));
    var slug = U.sanitizeCardSlug(baseSource, 'user-' + uid.slice(0, 6));
    return {
      metrics: {
        qrGenerated: 0,
        linksShortened: 0,
        signaturesCreated: 0,
        logosDownloaded: 0,
      },
      qrHistory: [],
      shortLinks: [],
      signatureProfile: {
        fullName: fullName,
        jobTitle: '',
        department: '',
        contactNumber: '',
        email: email,
        company: '',
        address: '',
      },
      employeeProfile: {
        fullName: fullName,
        jobTitle: '',
        department: '',
        company: '',
        officeLocation: '',
        email: email,
        mobilePhone: '',
        workPhone: '',
        website: '',
        bio: '',
        linkedinUrl: '',
        facebookUrl: '',
        viberNumber: '',
        whatsappNumber: '',
        avatarUrl: (user && user.photoURL) || '',
        bannerUrl: U.DEFAULT_CARD_BANNER_URL,
        bannerPosition: '50% 50%',
        bannerAnimation: 'slice-kenburns',
        cardSlug: slug,
        cardTheme: 'classic-blue',
        accentColor: '#0054A6',
        cardPublished: true,
      },
      activity: [],
    };
  }

  async function loadWorkspace() {
    if (!state.user) return;
    if (state.totpStatus && state.totpStatus.enabled && !state.twoFactorVerified) return;

    state.workspaceLoading = true;
    state.workspaceError = '';
    renderApp();

    try {
      var data = await U.apiFetch('/workspace', { method: 'GET' });
      state.workspace = data;
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) {
        if (err.code === 'TOTP_REQUIRED') {
          state.twoFactorVerified = false;
        } else {
          state.user = null;
          state.workspace = null;
        }
      } else {
        state.workspaceError = (err && err.message) || 'Unable to load workspace data.';
        if (!state.workspace) {
          state.workspace = buildEmptyWorkspace(state.user);
        }
      }
    } finally {
      state.workspaceLoading = false;
      renderApp();
    }
  }

  async function incrementMetric(metricKey) {
    if (!state.workspace) return;
    state.workspace.metrics[metricKey] = (state.workspace.metrics[metricKey] || 0) + 1;
    try {
      await U.apiFetch('/workspace/metrics/increment', {
        method: 'POST',
        body: JSON.stringify({ metricKey: metricKey }),
      });
    } catch (e) {}
  }

  async function addActivity(tool, action, detail) {
    if (!state.workspace) return;
    try {
      var created = await U.apiFetch('/workspace/activity', {
        method: 'POST',
        body: JSON.stringify({ tool: tool, action: action, detail: detail || '' }),
      });
      state.workspace.activity = [created].concat(state.workspace.activity || []).slice(0, 20);
    } catch (e) {}
  }

  var appActions = {
    get workspace() {
      return state.workspace || buildEmptyWorkspace(state.user);
    },
    get prefillShortenerUrl() {
      return state.prefillShortenerUrl;
    },
    set prefillShortenerUrl(val) {
      state.prefillShortenerUrl = val || '';
    },
    get prefillQrUrl() {
      return state.prefillQrUrl;
    },
    set prefillQrUrl(val) {
      state.prefillQrUrl = val || '';
    },
    selectTool: function (toolId) {
      state.activeTool = toolId;
      state.mobileMenuOpen = false;
      syncUrlTool(toolId);
      renderWorkspaceView();
      renderSidebarActiveState();
    },
    saveProfile: async function (nextProfile, previousSlug) {
      var saved = await U.apiFetch('/workspace/profile', {
        method: 'PUT',
        body: JSON.stringify({
          profile: nextProfile,
          previousSlug: previousSlug || (state.workspace && state.workspace.employeeProfile && state.workspace.employeeProfile.cardSlug) || '',
        }),
      });
      if (!state.workspace) state.workspace = buildEmptyWorkspace(state.user);
      state.workspace.employeeProfile = saved;
      if (state.user && saved.fullName) {
        state.user.displayName = saved.fullName;
      }
      addActivity('profile', 'Updated Business Card Profile', saved.cardSlug);
      renderNavbarUserBadge();
      return saved;
    },
    saveSignature: async function (sigProfile) {
      var saved = await U.apiFetch('/workspace/signature', {
        method: 'PUT',
        body: JSON.stringify(sigProfile),
      });
      if (state.workspace) {
        state.workspace.signatureProfile = saved;
      }
      return saved;
    },
    saveQrPreset: async function (item) {
      var saved = await U.apiFetch('/workspace/qr-presets', {
        method: 'POST',
        body: JSON.stringify(item),
      });
      if (state.workspace) {
        var existing = (state.workspace.qrHistory || []).filter(function (x) { return x.id !== saved.id; });
        state.workspace.qrHistory = [saved].concat(existing).slice(0, 15);
      }
      await incrementMetric('qrGenerated');
      await addActivity('qr', 'Saved QR Preset', saved.label);
      return saved;
    },
    deleteQrPreset: async function (id) {
      await U.apiFetch('/workspace/qr-presets/' + encodeURIComponent(id), { method: 'DELETE' });
      if (state.workspace) {
        state.workspace.qrHistory = (state.workspace.qrHistory || []).filter(function (x) { return x.id !== id; });
      }
    },
    addShortLink: async function (item) {
      var saved = await U.apiFetch('/workspace/short-links', {
        method: 'POST',
        body: JSON.stringify(item),
      });
      if (state.workspace) {
        state.workspace.shortLinks = [saved].concat((state.workspace.shortLinks || []).filter(function (x) { return x.id !== saved.id; }));
      }
      await incrementMetric('linksShortened');
      await addActivity('shortener', 'Shortened Link (' + saved.slug + ')', saved.originalUrl);
      return saved;
    },
    updateShortLink: async function (params) {
      var updated = await U.apiFetch('/workspace/short-links/' + encodeURIComponent(params.id), {
        method: 'PATCH',
        body: JSON.stringify({
          title: params.title,
          originalUrl: params.originalUrl,
          isActive: params.isActive,
        }),
      });
      if (state.workspace) {
        state.workspace.shortLinks = (state.workspace.shortLinks || []).map(function (item) {
          if (item.id !== params.id) return item;
          return Object.assign({}, item, updated);
        });
      }
      await addActivity('shortener', 'Updated Short Link', updated.title);
      return updated;
    },
    deleteShortLink: async function (id) {
      await U.apiFetch('/workspace/short-links/' + encodeURIComponent(id), { method: 'DELETE' });
      if (state.workspace) {
        state.workspace.shortLinks = (state.workspace.shortLinks || []).filter(function (x) { return x.id !== id; });
      }
    },
    incrementShortLinkClick: async function (id) {
      if (state.workspace) {
        state.workspace.shortLinks = (state.workspace.shortLinks || []).map(function (x) {
          return x.id === id ? Object.assign({}, x, { clicks: (x.clicks || 0) + 1 }) : x;
        });
      }
      try {
        await U.apiFetch('/workspace/short-links/' + encodeURIComponent(id) + '/click', { method: 'POST' });
      } catch (e) {}
    },
    recordExported: async function (action, detail) {
      await incrementMetric('qrGenerated');
      await addActivity('card', action, detail);
    },
    recordSignatureExport: async function (action, detail) {
      await incrementMetric('signaturesCreated');
      await addActivity('signature', action, detail);
    },
  };

  async function handleLogout() {
    clearActiveCleanup();
    try {
      await U.apiFetch('/auth/logout', { method: 'POST' });
    } catch (e) {}
    state.user = null;
    state.workspace = null;
    state.twoFactorVerified = false;
    state.totpStatus = { enabled: false, backupCodesRemaining: 0, serverEncrypted: false };
    renderApp();
  }

  function renderAuthScreen() {
    clearActiveCleanup();
    var authState = {
      mode: 'login',
      fullName: '',
      email: '',
      password: '',
      showPassword: false,
      loading: false,
      errorMsg: '',
      infoMsg: '',
    };

    function drawAuth() {
      var isReg = authState.mode === 'register';
      var isForgot = authState.mode === 'forgot';

      root.className = 'min-h-screen bg-[#f4f6f9] dark:bg-[#0d1117] flex flex-col justify-between p-4 sm:p-6';
      root.innerHTML =
        '<div class="flex justify-end">' +
          '<button type="button" id="auth-theme-btn" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-[#161b22] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer">' +
            U.iconSvg(state.theme === 'dark' ? 'sun' : 'moon', 'w-3.5 h-3.5') +
            '<span>' + (state.theme === 'dark' ? 'Light Mode' : 'Dark Mode') + '</span>' +
          '</button>' +
        '</div>' +

        '<div class="w-full max-w-md mx-auto my-8">' +
          '<div class="bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">' +
            '<div class="p-6 sm:p-8 border-b border-slate-100 dark:border-slate-800 text-center">' +
              '<div class="w-14 h-14 mx-auto rounded-xl bg-white border border-[#dee2e6] dark:border-slate-700 shadow-xs overflow-hidden flex items-center justify-center mb-3">' +
                '<img src="/assets/aistudio/ArjenPlus_2c0ea34b.jpeg" alt="ArJen Plus" class="w-full h-full object-contain" />' +
              '</div>' +
              '<h1 class="text-xl font-display font-bold text-slate-900 dark:text-white tracking-tight">ArJen Plus Workspace</h1>' +
              '<p class="text-xs text-slate-500 dark:text-slate-400 mt-1">' +
                (isReg ? 'Create your account to manage your digital card, QR codes, and short links.'
                  : (isForgot ? 'Enter your email address for password reset guidance.' : 'Sign in with your email and password to continue.')) +
              '</p>' +
            '</div>' +

            '<form id="auth-form" class="p-6 sm:p-8 space-y-4">' +
              (authState.errorMsg
                ? '<div class="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">' + U.escapeHtml(authState.errorMsg) + '</div>'
                : '') +
              (authState.infoMsg
                ? '<div class="p-3 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-700 dark:text-emerald-300">' + U.escapeHtml(authState.infoMsg) + '</div>'
                : '') +

              (isReg
                ? '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label>' +
                    '<input type="text" id="auth-name" required value="' + U.escapeHtml(authState.fullName) + '" placeholder="Alex Rivera" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0054A6]" /></div>'
                : '') +

              '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>' +
                '<input type="email" id="auth-email" required autocomplete="email" value="' + U.escapeHtml(authState.email) + '" placeholder="you@company.com" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0054A6]" /></div>' +

              (!isForgot
                ? '<div>' +
                    '<div class="flex items-center justify-between mb-1.5">' +
                      '<label class="text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>' +
                      (!isReg ? '<button type="button" data-auth-mode="forgot" class="text-[11px] font-medium text-[#0054A6] dark:text-blue-400 hover:underline cursor-pointer">Forgot password?</button>' : '') +
                    '</div>' +
                    '<div class="relative">' +
                      '<input type="' + (authState.showPassword ? 'text' : 'password') + '" id="auth-pass" required autocomplete="' + (isReg ? 'new-password' : 'current-password') + '" value="' + U.escapeHtml(authState.password) + '" placeholder="' + (isReg ? 'Minimum 8 characters' : 'Enter your password') + '" class="w-full px-3 py-2 pr-10 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0054A6]" />' +
                      '<button type="button" id="auth-toggle-pw" class="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" title="Toggle password visibility">' +
                        U.iconSvg(authState.showPassword ? 'eye-off' : 'eye', 'w-4 h-4') +
                      '</button>' +
                    '</div>' +
                  '</div>'
                : '') +

              '<button type="submit" ' + (authState.loading ? 'disabled' : '') + ' class="w-full py-2.5 px-4 text-sm font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] disabled:opacity-60 text-white transition-colors cursor-pointer">' +
                (authState.loading ? 'Please wait...' : (isReg ? 'Create Account' : (isForgot ? 'Request Reset Info' : 'Sign In'))) +
              '</button>' +

              '<div class="pt-3 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-600 dark:text-slate-400">' +
                (isReg
                  ? 'Already have an account? <button type="button" data-auth-mode="login" class="font-semibold text-[#0054A6] dark:text-blue-400 hover:underline cursor-pointer">Sign in</button>'
                  : (isForgot
                    ? 'Remember your password? <button type="button" data-auth-mode="login" class="font-semibold text-[#0054A6] dark:text-blue-400 hover:underline cursor-pointer">Back to sign in</button>'
                    : 'New to ArJen Plus? <button type="button" data-auth-mode="register" class="font-semibold text-[#0054A6] dark:text-blue-400 hover:underline cursor-pointer">Create an account</button>')) +
              '</div>' +
            '</form>' +
          '</div>' +
        '</div>' +

        '<div class="text-center text-[11px] text-slate-500 dark:text-slate-500">ArJen Plus · Pure PHP Brand &amp; Link Workspace</div>';

      root.querySelector('#auth-theme-btn').addEventListener('click', function () {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme(state.theme);
        drawAuth();
      });

      var nameIn = root.querySelector('#auth-name');
      if (nameIn) nameIn.addEventListener('input', function (e) { authState.fullName = e.target.value; });
      root.querySelector('#auth-email').addEventListener('input', function (e) { authState.email = e.target.value; });
      var passIn = root.querySelector('#auth-pass');
      if (passIn) passIn.addEventListener('input', function (e) { authState.password = e.target.value; });
      var pwBtn = root.querySelector('#auth-toggle-pw');
      if (pwBtn) pwBtn.addEventListener('click', function () { authState.showPassword = !authState.showPassword; drawAuth(); });

      root.querySelectorAll('[data-auth-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          authState.mode = btn.getAttribute('data-auth-mode');
          authState.errorMsg = '';
          authState.infoMsg = '';
          drawAuth();
        });
      });

      root.querySelector('#auth-form').addEventListener('submit', async function (ev) {
        ev.preventDefault();
        authState.errorMsg = '';
        authState.infoMsg = '';
        authState.loading = true;
        drawAuth();
        try {
          if (authState.mode === 'forgot') {
            var resF = await U.apiFetch('/auth/forgot-password', {
              method: 'POST',
              body: JSON.stringify({ email: authState.email }),
            });
            authState.infoMsg = resF.message || 'Check your workspace administrator for reset steps.';
            authState.loading = false;
            drawAuth();
            return;
          }
          var endpoint = authState.mode === 'register' ? '/auth/register' : '/auth/login';
          var payload = authState.mode === 'register'
            ? { fullName: authState.fullName, email: authState.email, password: authState.password }
            : { email: authState.email, password: authState.password };
          var res = await U.apiFetch(endpoint, { method: 'POST', body: JSON.stringify(payload) });
          state.user = res.user;
          state.totpStatus = res.totpStatus || { enabled: false, backupCodesRemaining: 0 };
          state.twoFactorVerified = !state.totpStatus.enabled;
          if (state.twoFactorVerified) {
            await loadWorkspace();
          } else {
            renderApp();
          }
        } catch (err) {
          authState.errorMsg = (err && err.message) || 'Authentication failed.';
          authState.loading = false;
          drawAuth();
        }
      });
    }

    drawAuth();
  }

  function renderTwoFactorGate() {
    clearActiveCleanup();
    var gate = { code: '', loading: false, errorMsg: '' };

    function drawGate() {
      root.className = 'min-h-screen bg-[#f4f6f9] dark:bg-[#0d1117] flex flex-col justify-center items-center p-4 sm:p-6';
      root.innerHTML =
        '<div class="w-full max-w-md bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">' +
          '<div class="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3.5">' +
            '<div class="w-11 h-11 rounded-lg bg-[#0054A6]/10 dark:bg-blue-500/15 text-[#0054A6] dark:text-blue-400 flex items-center justify-center shrink-0">' +
              U.iconSvg('shield-check', 'w-5 h-5') +
            '</div>' +
            '<div class="min-w-0">' +
              '<h1 class="text-base font-display font-bold text-slate-900 dark:text-white">Two-Factor Verification</h1>' +
              '<p class="text-xs text-slate-500 dark:text-slate-400 truncate">' + U.escapeHtml(state.user.email || state.user.displayName) + '</p>' +
            '</div>' +
          '</div>' +

          '<form id="totp-gate-form" class="p-6 space-y-4">' +
            '<p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">' +
              'Enter the 6-digit code from your authenticator app, or enter one of your 8-character backup recovery codes.' +
            '</p>' +
            (gate.errorMsg
              ? '<div class="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">' + U.escapeHtml(gate.errorMsg) + '</div>'
              : '') +
            '<div>' +
              '<label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Authenticator or Backup Code</label>' +
              '<input type="text" id="totp-gate-code" required autocomplete="one-time-code" value="' + U.escapeHtml(gate.code) + '" placeholder="123456 or ABCD-EFGH" class="w-full px-3.5 py-2.5 text-center text-base font-mono tracking-widest rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0054A6]" />' +
            '</div>' +
            '<div class="flex flex-col sm:flex-row gap-2.5">' +
              '<button type="submit" ' + (gate.loading ? 'disabled' : '') + ' class="flex-1 py-2.5 px-4 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] disabled:opacity-60 text-white transition-colors cursor-pointer">' +
                (gate.loading ? 'Verifying...' : 'Verify & Open Workspace') +
              '</button>' +
              '<button type="button" id="totp-gate-logout" class="py-2.5 px-4 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer">Sign Out</button>' +
            '</div>' +
          '</form>' +
        '</div>';

      var codeIn = root.querySelector('#totp-gate-code');
      codeIn.focus();
      codeIn.addEventListener('input', function (e) { gate.code = e.target.value; });
      root.querySelector('#totp-gate-logout').addEventListener('click', handleLogout);
      root.querySelector('#totp-gate-form').addEventListener('submit', async function (ev) {
        ev.preventDefault();
        gate.errorMsg = '';
        gate.loading = true;
        drawGate();
        try {
          var res = await U.apiFetch('/auth/totp/verify', {
            method: 'POST',
            body: JSON.stringify({ code: gate.code.trim() }),
          });
          state.twoFactorVerified = true;
          if (typeof res.backupCodesRemaining === 'number') {
            state.totpStatus.backupCodesRemaining = res.backupCodesRemaining;
          }
          await loadWorkspace();
        } catch (err) {
          gate.errorMsg = (err && err.message) || 'Verification failed.';
          gate.loading = false;
          drawGate();
        }
      });
    }

    drawGate();
  }

  function renderOverviewView(container) {
    var ws = appActions.workspace;
    var ep = ws.employeeProfile || {};
    var links = ws.shortLinks || [];
    var activity = ws.activity || [];
    var totalClicks = links.reduce(function (acc, item) { return acc + (Number(item.clicks) || 0); }, 0);
    var searchTerm = '';

    function drawOverview() {
      var filteredLinks = links.filter(function (l) {
        if (!searchTerm.trim()) return true;
        var q = searchTerm.toLowerCase();
        return (
          String(l.title || '').toLowerCase().indexOf(q) !== -1 ||
          String(l.slug || '').toLowerCase().indexOf(q) !== -1 ||
          String(l.originalUrl || '').toLowerCase().indexOf(q) !== -1
        );
      });

      var kpis = [
        { label: 'QR Codes Exported', value: ws.metrics.qrGenerated || 0, icon: 'qr-code', color: 'text-[#0054A6] dark:text-blue-400', bg: 'bg-[#0054A6]/10 dark:bg-blue-500/15' },
        { label: 'Saved Short Links', value: links.length, icon: 'link', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10' },
        { label: 'Signatures Exported', value: ws.metrics.signaturesCreated || 0, icon: 'mail', color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-500/10' },
        { label: 'Total Link Clicks', value: totalClicks, icon: 'clicks', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10' },
      ];

      var toolCards = [
        { id: 'card', title: 'Digital Business Card', desc: 'Customize animated header banners, themes, and share via QR or .vcf.', icon: 'credit-card' },
        { id: 'qr', title: 'QR Code Generator', desc: 'Generate high-contrast PNG & SVG QR codes for URLs, Wi-Fi, vCards, or email.', icon: 'qr-code' },
        { id: 'shortener', title: 'URL Shortener', desc: 'Create branded short slugs, track clicks, and build tagged UTM campaign URLs.', icon: 'link' },
        { id: 'signature', title: 'Email Signature', desc: 'Design clean Gmail & Outlook HTML signatures synced with your profile.', icon: 'mail' },
      ];

      var logoAvatar = ep.avatarUrl
        ? '<img src="' + U.escapeHtml(ep.avatarUrl) + '" alt="Company Logo" class="w-full h-full object-contain p-1" />'
        : '<span class="text-sm font-display font-bold text-[#0054A6] dark:text-blue-400">' + U.escapeHtml(U.getInitials(ep.fullName || state.user.displayName)) + '</span>';

      container.innerHTML =
        '<div class="space-y-6">' +
          '<div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">' +
            '<div>' +
              '<h1 class="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">Welcome back, ' + U.escapeHtml(ep.fullName || state.user.displayName || 'Team Member') + '</h1>' +
              '<p class="text-sm text-slate-600 dark:text-slate-400 mt-1">Manage your digital business card, QR codes, custom short links, and email signature in one workspace.</p>' +
            '</div>' +
            '<div class="flex flex-wrap gap-2">' +
              '<button type="button" data-go="card" class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] text-white transition-colors whitespace-nowrap cursor-pointer">' + U.iconSvg('credit-card', 'w-3.5 h-3.5') + '<span>Open My Card</span></button>' +
              '<button type="button" data-go="shortener" class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-[#161b22] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer">' + U.iconSvg('link', 'w-3.5 h-3.5') + '<span>New Short Link</span></button>' +
            '</div>' +
          '</div>' +

          (!state.totpStatus.enabled
            ? '<div class="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">' +
                '<div class="flex items-start gap-3">' +
                  '<div class="p-2 rounded-md bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 shrink-0">' + U.iconSvg('shield-check', 'w-4 h-4') + '</div>' +
                  '<div><div class="text-xs font-semibold text-amber-900 dark:text-amber-200">Strengthen your account with Authenticator 2FA</div><p class="text-xs text-amber-800/90 dark:text-amber-300/80 mt-0.5">Pair Google Authenticator, Authy, or 1Password with backup recovery codes.</p></div>' +
                '</div>' +
                '<button type="button" data-go="security" class="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-amber-600 hover:bg-amber-700 text-white whitespace-nowrap self-start sm:self-auto cursor-pointer">Enable 2FA</button>' +
              '</div>'
            : '') +

          '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">' +
            kpis.map(function (k) {
              return '<div class="bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg p-4 flex items-center justify-between gap-3">' +
                '<div><div class="text-xs font-medium text-slate-500 dark:text-slate-400">' + k.label + '</div><div class="text-2xl font-display font-bold text-slate-900 dark:text-white mt-1 tabular-nums">' + k.value + '</div></div>' +
                '<div class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ' + k.bg + ' ' + k.color + '">' + U.iconSvg(k.icon, 'w-5 h-5') + '</div>' +
              '</div>';
            }).join('') +
          '</div>' +

          '<div class="space-y-3">' +
            '<h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Workspace Tools</h2>' +
            '<div class="bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">' +
              '<div class="flex items-center gap-3.5 min-w-0">' +
                '<div class="w-12 h-12 rounded-full bg-white dark:bg-slate-900 border border-[#dee2e6] dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">' + logoAvatar + '</div>' +
                '<div class="min-w-0">' +
                  '<div class="text-sm font-display font-semibold text-slate-900 dark:text-white truncate">' + U.escapeHtml(ep.fullName || state.user.displayName || 'Complete Your Profile') + '</div>' +
                  '<div class="text-xs text-slate-500 dark:text-slate-400 truncate">' + U.escapeHtml([ep.jobTitle, ep.company].filter(Boolean).join(' · ') || 'Add your Company Logo, role, and contact links') + '</div>' +
                '</div>' +
              '</div>' +
              '<button type="button" data-go="profile" class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"><span>Edit Profile</span>' + U.iconSvg('arrow-right', 'w-3.5 h-3.5') + '</button>' +
            '</div>' +

            '<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">' +
              toolCards.map(function (c) {
                return '<div class="bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-4">' +
                  '<div class="space-y-2">' +
                    '<div class="w-9 h-9 rounded-lg bg-[#0054A6]/10 dark:bg-blue-500/15 text-[#0054A6] dark:text-blue-400 flex items-center justify-center">' + U.iconSvg(c.icon, 'w-4 h-4') + '</div>' +
                    '<h3 class="text-sm font-display font-semibold text-slate-900 dark:text-white">' + c.title + '</h3>' +
                    '<p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">' + c.desc + '</p>' +
                  '</div>' +
                  '<button type="button" data-go="' + c.id + '" class="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0054A6] dark:text-blue-400 hover:underline self-start cursor-pointer"><span>Open Tool</span>' + U.iconSvg('arrow-right', 'w-3.5 h-3.5') + '</button>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>' +

          '<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">' +
            '<div class="lg:col-span-7 bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg overflow-hidden">' +
              '<div class="px-4 py-3 border-b border-[#dee2e6] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">' +
                '<h3 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Saved Short Links</h3>' +
                '<div class="flex items-center gap-2">' +
                  '<input type="search" id="ov-link-filter" value="' + U.escapeHtml(searchTerm) + '" placeholder="Filter links..." class="w-36 sm:w-44 px-2.5 py-1 text-xs rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />' +
                  '<button type="button" data-go="shortener" class="text-xs font-semibold text-[#0054A6] dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer">Manage All</button>' +
                '</div>' +
              '</div>' +
              '<div id="ov-links-wrap">' +
                (filteredLinks.length === 0
                  ? '<div class="p-8 text-center text-xs text-slate-500 dark:text-slate-400">' + (links.length === 0 ? 'No short links yet. Create one in URL Shortener.' : 'No matching short links.') + '</div>'
                  : '<div class="divide-y divide-slate-100 dark:divide-slate-800">' +
                      filteredLinks.slice(0, 6).map(function (l) {
                        var safeShort = U.isSafeHttpUrl(l.shortUrl) ? l.shortUrl : '#';
                        return '<div class="px-4 py-3 flex items-center justify-between gap-3">' +
                          '<div class="min-w-0 flex-1">' +
                            '<div class="text-xs font-semibold text-slate-900 dark:text-white truncate">' + U.escapeHtml(l.title || l.slug) + '</div>' +
                            '<div class="text-[11px] font-mono text-[#0054A6] dark:text-blue-400 truncate">' + U.escapeHtml(l.shortUrl) + '</div>' +
                          '</div>' +
                          '<div class="flex items-center gap-1.5 shrink-0">' +
                            '<span class="px-2 py-0.5 text-[11px] font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 tabular-nums">' + (l.clicks || 0) + ' clicks</span>' +
                            '<button type="button" data-ov-copy="' + U.escapeHtml(l.id) + '" class="p-1.5 rounded border border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer" title="Copy short URL">' + U.iconSvg('copy', 'w-3.5 h-3.5') + '</button>' +
                            '<a href="' + U.escapeHtml(safeShort) + '" target="_blank" rel="noopener noreferrer" data-ov-click="' + U.escapeHtml(l.id) + '" class="p-1.5 rounded border border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800" title="Open link">' + U.iconSvg('external', 'w-3.5 h-3.5') + '</a>' +
                            '<button type="button" data-ov-del="' + U.escapeHtml(l.id) + '" class="p-1.5 rounded border border-[#dee2e6] dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer" title="Delete">' + U.iconSvg('trash', 'w-3.5 h-3.5') + '</button>' +
                          '</div>' +
                        '</div>';
                      }).join('') +
                    '</div>') +
              '</div>' +
            '</div>' +

            '<div class="lg:col-span-5 bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg overflow-hidden">' +
              '<div class="px-4 py-3 border-b border-[#dee2e6] dark:border-slate-800 flex items-center justify-between gap-2">' +
                '<h3 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Recent Activity</h3>' +
                '<span class="text-[11px] text-slate-400">' + activity.length + ' recent</span>' +
              '</div>' +
              (activity.length === 0
                ? '<div class="p-8 text-center text-xs text-slate-500 dark:text-slate-400">Your recent card exports, QR presets, and short links will appear here.</div>'
                : '<div class="divide-y divide-slate-100 dark:divide-slate-800">' +
                    activity.slice(0, 7).map(function (a) {
                      return '<div class="px-4 py-2.5 flex items-start justify-between gap-3">' +
                        '<div class="min-w-0">' +
                          '<div class="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">' + U.escapeHtml(a.action) + '</div>' +
                          (a.detail ? '<div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">' + U.escapeHtml(a.detail) + '</div>' : '') +
                        '</div>' +
                        '<span class="text-[10px] uppercase font-mono text-slate-400 shrink-0">' + U.escapeHtml(a.tool) + '</span>' +
                      '</div>';
                    }).join('') +
                  '</div>') +
            '</div>' +
          '</div>' +
        '</div>';

      container.querySelectorAll('[data-go]').forEach(function (btn) {
        btn.addEventListener('click', function () { appActions.selectTool(btn.getAttribute('data-go')); });
      });

      var filterIn = container.querySelector('#ov-link-filter');
      if (filterIn) {
        filterIn.addEventListener('input', function (e) {
          searchTerm = e.target.value;
          drawOverview();
          var nextIn = container.querySelector('#ov-link-filter');
          if (nextIn) {
            nextIn.focus();
            nextIn.setSelectionRange(searchTerm.length, searchTerm.length);
          }
        });
      }

      container.querySelectorAll('[data-ov-copy]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var item = links.find(function (x) { return x.id === btn.getAttribute('data-ov-copy'); });
          if (item) {
            U.copyText(item.shortUrl).then(function () {
              btn.innerHTML = U.iconSvg('check', 'w-3.5 h-3.5 text-emerald-600');
              setTimeout(function () { if (document.body.contains(btn)) btn.innerHTML = U.iconSvg('copy', 'w-3.5 h-3.5'); }, 1500);
            });
          }
        });
      });

      container.querySelectorAll('[data-ov-click]').forEach(function (a) {
        a.addEventListener('click', function () { appActions.incrementShortLinkClick(a.getAttribute('data-ov-click')); });
      });

      container.querySelectorAll('[data-ov-del]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var delId = btn.getAttribute('data-ov-del');
          await appActions.deleteShortLink(delId);
          links = appActions.workspace.shortLinks || [];
          drawOverview();
        });
      });
    }

    drawOverview();
  }

  function renderProfileView(container) {
    var ep = appActions.workspace.employeeProfile || {};
    var draft = Object.assign({}, ep);
    var pState = { saving: false, saved: false, errorMsg: '' };

    function drawProfile() {
      var logoNode = draft.avatarUrl
        ? '<img src="' + U.escapeHtml(draft.avatarUrl) + '" alt="Company Logo" class="w-full h-full object-contain p-1" />'
        : U.iconSvg('building', 'w-7 h-7 text-[#0054A6] dark:text-blue-400');

      container.innerHTML =
        '<div class="max-w-4xl space-y-6">' +
          '<div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">' +
            '<div>' +
              '<h1 class="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">My Profile</h1>' +
              '<p class="text-sm text-slate-600 dark:text-slate-400 mt-1">Manage your company identity and direct contact information. Updates sync to your live business card.</p>' +
            '</div>' +
            '<button type="button" id="prof-preview-card" class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-[#161b22] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer">' +
              U.iconSvg('credit-card', 'w-3.5 h-3.5') + '<span>Preview Business Card</span>' +
            '</button>' +
          '</div>' +

          (pState.errorMsg
            ? '<div class="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">' + U.escapeHtml(pState.errorMsg) + '</div>'
            : '') +

          '<form id="profile-form" class="space-y-6">' +
            '<div class="bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg overflow-hidden">' +
              '<div class="px-5 py-3.5 border-b border-[#dee2e6] dark:border-slate-800"><h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white">1. Identity &amp; Organization</h2></div>' +
              '<div class="p-5 space-y-5">' +
                '<div class="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">' +
                  '<div class="w-16 h-16 rounded-full bg-white dark:bg-slate-900 border border-[#dee2e6] dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">' + logoNode + '</div>' +
                  '<div class="space-y-2">' +
                    '<div class="text-xs font-semibold text-slate-800 dark:text-slate-200">Company Logo</div>' +
                    '<div class="flex flex-wrap items-center gap-2">' +
                      '<input type="file" id="prof-logo-file" accept="image/png,image/jpeg,image/webp" class="hidden" />' +
                      '<button type="button" id="prof-upload-logo" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer">' + U.iconSvg('upload', 'w-3.5 h-3.5') + '<span>Upload Logo</span></button>' +
                      (draft.avatarUrl ? '<button type="button" id="prof-remove-logo" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap cursor-pointer">' + U.iconSvg('trash', 'w-3.5 h-3.5') + '<span>Remove</span></button>' : '') +
                    '</div>' +
                    '<p class="text-[11px] text-slate-500 dark:text-slate-400">PNG, JPEG, or WebP. Fitted inside the circle without cropping.</p>' +
                  '</div>' +
                '</div>' +

                '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">' +
                  '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label><input type="text" data-pf="fullName" value="' + U.escapeHtml(draft.fullName) + '" placeholder="Alex Rivera" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                  '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Job Title / Role</label><input type="text" data-pf="jobTitle" value="' + U.escapeHtml(draft.jobTitle) + '" placeholder="Operations Director" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                  '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Department / Team</label><input type="text" data-pf="department" value="' + U.escapeHtml(draft.department) + '" placeholder="Client Partnerships" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                  '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Company / Organization</label><input type="text" data-pf="company" value="' + U.escapeHtml(draft.company) + '" placeholder="ArJen Plus" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                  '<div class="sm:col-span-2"><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Office / Location Address</label><input type="text" data-pf="officeLocation" value="' + U.escapeHtml(draft.officeLocation) + '" placeholder="Suite 400, Bonifacio Global City" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                  '<div class="sm:col-span-2"><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Short Bio / Tagline</label><textarea rows="3" maxlength="320" data-pf="bio" placeholder="Briefly describe what you do..." class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white">' + U.escapeHtml(draft.bio) + '</textarea></div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg overflow-hidden">' +
              '<div class="px-5 py-3.5 border-b border-[#dee2e6] dark:border-slate-800"><h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white">2. Direct Contact &amp; Card Links</h2></div>' +
              '<div class="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Work Email</label><input type="email" data-pf="email" value="' + U.escapeHtml(draft.email) + '" placeholder="alex@company.com" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Website URL</label><input type="url" data-pf="website" value="' + U.escapeHtml(draft.website) + '" placeholder="https://example.com" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Mobile Phone</label><input type="text" data-pf="mobilePhone" value="' + U.escapeHtml(draft.mobilePhone) + '" placeholder="+63 917 555 0199" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Work Phone</label><input type="text" data-pf="workPhone" value="' + U.escapeHtml(draft.workPhone) + '" placeholder="+63 2 8555 0100" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Viber Number</label><input type="text" data-pf="viberNumber" value="' + U.escapeHtml(draft.viberNumber) + '" placeholder="+63 917 555 0199" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">WhatsApp Number</label><input type="text" data-pf="whatsappNumber" value="' + U.escapeHtml(draft.whatsappNumber) + '" placeholder="+63 917 555 0199" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">LinkedIn URL</label><input type="url" data-pf="linkedinUrl" value="' + U.escapeHtml(draft.linkedinUrl) + '" placeholder="https://linkedin.com/in/..." class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Facebook URL</label><input type="url" data-pf="facebookUrl" value="' + U.escapeHtml(draft.facebookUrl) + '" placeholder="https://facebook.com/..." class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
              '</div>' +
            '</div>' +

            '<div class="flex flex-wrap items-center justify-between gap-3">' +
              '<div class="flex items-center gap-3">' +
                '<button type="submit" ' + (pState.saving ? 'disabled' : '') + ' class="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] disabled:opacity-50 text-white transition-colors whitespace-nowrap cursor-pointer">' +
                  U.iconSvg(pState.saved ? 'check' : 'save', 'w-4 h-4') + '<span>' + (pState.saving ? 'Saving Profile...' : (pState.saved ? 'Profile Saved' : 'Save Profile')) + '</span>' +
                '</button>' +
                (pState.saved ? '<span class="text-xs font-medium text-emerald-600 dark:text-emerald-400">Saved and synced to your live business card.</span>' : '') +
              '</div>' +
            '</div>' +
          '</form>' +
        '</div>';

      container.querySelector('#prof-preview-card').addEventListener('click', function () { appActions.selectTool('card'); });

      var logoFile = container.querySelector('#prof-logo-file');
      container.querySelector('#prof-upload-logo').addEventListener('click', function () { logoFile.click(); });
      logoFile.addEventListener('change', async function () {
        var f = logoFile.files && logoFile.files[0];
        if (!f) return;
        pState.errorMsg = '';
        pState.saved = false;
        try {
          draft.avatarUrl = await U.compressLogoFile(f);
          drawProfile();
        } catch (err) {
          pState.errorMsg = (err && err.message) || 'Could not process logo file.';
          drawProfile();
        } finally {
          logoFile.value = '';
        }
      });

      var remLogo = container.querySelector('#prof-remove-logo');
      if (remLogo) {
        remLogo.addEventListener('click', function () {
          draft.avatarUrl = '';
          pState.saved = false;
          drawProfile();
        });
      }

      container.querySelectorAll('[data-pf]').forEach(function (el) {
        el.addEventListener('input', function () {
          draft[el.getAttribute('data-pf')] = el.value;
          pState.saved = false;
        });
      });

      container.querySelector('#profile-form').addEventListener('submit', async function (ev) {
        ev.preventDefault();
        pState.errorMsg = '';
        pState.saving = true;
        drawProfile();
        try {
          var saved = await appActions.saveProfile(draft, ep.cardSlug);
          ep = saved;
          draft = Object.assign({}, saved);
          await appActions.saveSignature({
            fullName: saved.fullName,
            jobTitle: saved.jobTitle,
            department: saved.department,
            contactNumber: saved.mobilePhone || saved.workPhone || '',
            email: saved.email,
            company: saved.company,
            address: saved.officeLocation,
          });
          pState.saved = true;
          pState.saving = false;
          drawProfile();
          setTimeout(function () { pState.saved = false; }, 2200);
        } catch (err) {
          pState.errorMsg = (err && err.message) || 'Unable to save profile.';
          pState.saving = false;
          drawProfile();
        }
      });
    }

    drawProfile();
  }

  function renderSecurityView(container) {
    var sec = {
      setupData: null,
      setupLoading: false,
      confirmCode: '',
      confirmLoading: false,
      newBackupCodes: null,
      regenCode: '',
      regenLoading: false,
      disableCode: '',
      disableLoading: false,
      totpError: '',
      totpSuccess: '',
      curPwd: '',
      newPwd: '',
      confirmPwd: '',
      pwdLoading: false,
      pwdError: '',
      pwdSuccess: '',
    };

    function drawSetupQr() {
      var canvas = container.querySelector('#sec-totp-qr');
      if (canvas && sec.setupData && sec.setupData.otpauthUrl && global.QRCode) {
        global.QRCode.toCanvas(canvas, sec.setupData.otpauthUrl, {
          width: 196,
          margin: 2,
          color: { dark: '#0F172A', light: '#FFFFFF' },
        });
      }
    }

    function downloadBackupCodes() {
      if (!sec.newBackupCodes || !sec.newBackupCodes.length) return;
      var lines = [
        'ArJen Plus Two-Factor Backup Recovery Codes',
        'Account: ' + (state.user.email || state.user.uid),
        'Generated: ' + new Date().toISOString(),
        '',
        'Each code can be used once if you lose access to your authenticator app:',
        '',
      ].concat(sec.newBackupCodes);
      var blob = new Blob([lines.join('\r\n')], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'arjen-plus-backup-codes.txt';
      a.click();
      URL.revokeObjectURL(url);
    }

    function drawSecurity() {
      var enabled = Boolean(state.totpStatus && state.totpStatus.enabled);

      container.innerHTML =
        '<div class="max-w-4xl space-y-6">' +
          '<div>' +
            '<h1 class="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">Security &amp; 2FA</h1>' +
            '<p class="text-sm text-slate-600 dark:text-slate-400 mt-1">Protect your ArJen Plus account with an authenticator app and manage your sign-in password.</p>' +
          '</div>' +

          '<div class="bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg overflow-hidden">' +
            '<div class="px-5 py-4 border-b border-[#dee2e6] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">' +
              '<div class="flex items-center gap-3">' +
                '<div class="w-9 h-9 rounded-lg flex items-center justify-center ' + (enabled ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-[#0054A6]/10 text-[#0054A6] dark:text-blue-400') + '">' +
                  U.iconSvg('shield-check', 'w-5 h-5') +
                '</div>' +
                '<div>' +
                  '<h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Authenticator App (TOTP 2FA)</h2>' +
                  '<p class="text-xs text-slate-500 dark:text-slate-400">Works with Google Authenticator, Microsoft Authenticator, Authy, and 1Password.</p>' +
                '</div>' +
              '</div>' +
              '<span class="px-2.5 py-1 text-xs font-semibold rounded-md ' + (enabled ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300') + '">' +
                (enabled ? '2FA Enabled' : 'Not Enabled') +
              '</span>' +
            '</div>' +

            '<div class="p-5 space-y-5">' +
              (sec.totpError
                ? '<div class="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">' + U.escapeHtml(sec.totpError) + '</div>'
                : '') +
              (sec.totpSuccess
                ? '<div class="p-3 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-700 dark:text-emerald-300">' + U.escapeHtml(sec.totpSuccess) + '</div>'
                : '') +

              (sec.newBackupCodes
                ? '<div class="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-3">' +
                    '<div class="flex flex-wrap items-center justify-between gap-2">' +
                      '<div class="text-xs font-semibold text-amber-900 dark:text-amber-200">Save Your 8 Single-Use Backup Recovery Codes</div>' +
                      '<button type="button" id="sec-dismiss-codes" class="text-xs text-amber-700 dark:text-amber-300 hover:underline cursor-pointer">I saved them</button>' +
                    '</div>' +
                    '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' +
                      sec.newBackupCodes.map(function (c) {
                        return '<div class="px-2.5 py-1.5 rounded bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-center font-mono text-xs font-semibold text-slate-900 dark:text-white">' + U.escapeHtml(c) + '</div>';
                      }).join('') +
                    '</div>' +
                    '<div class="flex flex-wrap gap-2">' +
                      '<button type="button" id="sec-copy-codes" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-600 hover:bg-amber-700 text-white cursor-pointer">' + U.iconSvg('copy', 'w-3.5 h-3.5') + '<span>Copy Codes</span></button>' +
                      '<button type="button" id="sec-dl-codes" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-200 cursor-pointer">' + U.iconSvg('download', 'w-3.5 h-3.5') + '<span>Download .txt</span></button>' +
                    '</div>' +
                  '</div>'
                : '') +

              (!enabled && !sec.setupData
                ? '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">' +
                    '<p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">Add an extra verification step whenever you sign in with your email and password.</p>' +
                    '<button type="button" id="sec-start-setup" ' + (sec.setupLoading ? 'disabled' : '') + ' class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] disabled:opacity-60 text-white transition-colors whitespace-nowrap self-start cursor-pointer">' +
                      U.iconSvg('smartphone', 'w-4 h-4') + '<span>' + (sec.setupLoading ? 'Generating QR...' : 'Set Up Authenticator App') + '</span>' +
                    '</button>' +
                  '</div>'
                : '') +

              (!enabled && sec.setupData
                ? '<div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">' +
                    '<div class="md:col-span-4 flex flex-col items-center p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-[#dee2e6] dark:border-slate-700">' +
                      '<div class="p-2 bg-white rounded-lg border border-[#dee2e6]"><canvas id="sec-totp-qr" class="w-[180px] h-[180px] block"></canvas></div>' +
                      '<span class="text-[11px] text-slate-500 dark:text-slate-400 mt-2 text-center">Scan with your authenticator app</span>' +
                    '</div>' +
                    '<form id="sec-confirm-form" class="md:col-span-8 space-y-4">' +
                      '<div>' +
                        '<label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Or enter manual setup key</label>' +
                        '<div class="flex gap-2">' +
                          '<input type="text" readonly value="' + U.escapeHtml(U.formatBase32Groups(sec.setupData.manualKey)) + '" class="flex-1 px-3 py-2 text-xs font-mono rounded-md border border-[#dee2e6] dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white" />' +
                          '<button type="button" id="sec-copy-manual" class="px-3 py-2 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap">Copy Key</button>' +
                        '</div>' +
                      '</div>' +
                      '<div>' +
                        '<label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Enter 6-Digit Verification Code</label>' +
                        '<div class="flex flex-col sm:flex-row gap-2.5">' +
                          '<input type="text" id="sec-confirm-code" required maxlength="6" pattern="[0-9]{6}" value="' + U.escapeHtml(sec.confirmCode) + '" placeholder="123456" class="w-40 px-3 py-2 text-sm font-mono tracking-widest rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />' +
                          '<button type="submit" ' + (sec.confirmLoading ? 'disabled' : '') + ' class="px-4 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] text-white cursor-pointer whitespace-nowrap">' + (sec.confirmLoading ? 'Verifying...' : 'Confirm & Enable 2FA') + '</button>' +
                          '<button type="button" id="sec-cancel-setup" class="px-3 py-2 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer">Cancel</button>' +
                        '</div>' +
                      '</div>' +
                    '</form>' +
                  '</div>'
                : '') +

              (enabled
                ? '<div class="space-y-4">' +
                    '<div class="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400">' +
                      '<div><strong class="text-slate-800 dark:text-slate-200">Backup codes remaining:</strong> ' + (state.totpStatus.backupCodesRemaining || 0) + ' of 8</div>' +
                      (state.totpStatus.enrolledAt ? '<div><strong class="text-slate-800 dark:text-slate-200">Enrolled:</strong> ' + U.escapeHtml(state.totpStatus.enrolledAt.slice(0, 10)) + '</div>' : '') +
                    '</div>' +
                    '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
                      '<form id="sec-regen-form" class="p-4 rounded-lg border border-[#dee2e6] dark:border-slate-700 space-y-3">' +
                        '<div class="text-xs font-semibold text-slate-900 dark:text-white">Regenerate Backup Recovery Codes</div>' +
                        '<p class="text-[11px] text-slate-500 dark:text-slate-400">Replaces all unused codes with 8 fresh codes.</p>' +
                        '<div class="flex gap-2">' +
                          '<input type="text" id="sec-regen-code" required maxlength="6" value="' + U.escapeHtml(sec.regenCode) + '" placeholder="6-digit code" class="flex-1 px-3 py-1.5 text-xs font-mono rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />' +
                          '<button type="submit" ' + (sec.regenLoading ? 'disabled' : '') + ' class="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer whitespace-nowrap">Regenerate</button>' +
                        '</div>' +
                      '</form>' +

                      '<form id="sec-disable-form" class="p-4 rounded-lg border border-red-200 dark:border-red-900/50 space-y-3">' +
                        '<div class="text-xs font-semibold text-red-700 dark:text-red-300">Disable Authenticator 2FA</div>' +
                        '<p class="text-[11px] text-slate-500 dark:text-slate-400">Enter a 6-digit code or backup code to disable 2FA.</p>' +
                        '<div class="flex gap-2">' +
                          '<input type="text" id="sec-disable-code" required value="' + U.escapeHtml(sec.disableCode) + '" placeholder="Code or XXXX-XXXX" class="flex-1 px-3 py-1.5 text-xs font-mono rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />' +
                          '<button type="submit" ' + (sec.disableLoading ? 'disabled' : '') + ' class="px-3 py-1.5 text-xs font-semibold rounded-md bg-red-600 hover:bg-red-700 text-white cursor-pointer whitespace-nowrap">Disable</button>' +
                        '</div>' +
                      '</form>' +
                    '</div>' +
                  '</div>'
                : '') +
            '</div>' +
          '</div>' +

          '<div class="bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg overflow-hidden">' +
            '<div class="px-5 py-3.5 border-b border-[#dee2e6] dark:border-slate-800 flex items-center gap-2">' +
              U.iconSvg('key', 'w-4 h-4 text-[#0054A6] dark:text-blue-400') +
              '<h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Account Password</h2>' +
            '</div>' +
            '<form id="sec-pwd-form" class="p-5 space-y-4">' +
              '<div class="text-xs text-slate-600 dark:text-slate-400">Signed in as <strong class="text-slate-900 dark:text-white">' + U.escapeHtml(state.user.email) + '</strong></div>' +
              (sec.pwdError ? '<div class="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">' + U.escapeHtml(sec.pwdError) + '</div>' : '') +
              (sec.pwdSuccess ? '<div class="p-3 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-700 dark:text-emerald-300">' + U.escapeHtml(sec.pwdSuccess) + '</div>' : '') +
              '<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Current Password</label><input type="password" id="sec-pwd-cur" required value="' + U.escapeHtml(sec.curPwd) + '" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">New Password (8+ chars)</label><input type="password" id="sec-pwd-new" required minlength="8" value="' + U.escapeHtml(sec.newPwd) + '" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Confirm New Password</label><input type="password" id="sec-pwd-conf" required minlength="8" value="' + U.escapeHtml(sec.confirmPwd) + '" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
              '</div>' +
              '<button type="submit" ' + (sec.pwdLoading ? 'disabled' : '') + ' class="px-4 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] disabled:opacity-60 text-white transition-colors cursor-pointer">' +
                (sec.pwdLoading ? 'Updating...' : 'Update Password') +
              '</button>' +
            '</form>' +
          '</div>' +
        '</div>';

      drawSetupQr();

      var startBtn = container.querySelector('#sec-start-setup');
      if (startBtn) startBtn.addEventListener('click', async function () {
        sec.totpError = '';
        sec.totpSuccess = '';
        sec.setupLoading = true;
        drawSecurity();
        try {
          sec.setupData = await U.apiFetch('/auth/totp/setup', { method: 'POST', body: '{}' });
        } catch (err) {
          sec.totpError = (err && err.message) || 'Could not start 2FA setup.';
        } finally {
          sec.setupLoading = false;
          drawSecurity();
        }
      });

      var copyMan = container.querySelector('#sec-copy-manual');
      if (copyMan) copyMan.addEventListener('click', function () {
        U.copyText(sec.setupData.manualKey).then(function () {
          copyMan.textContent = 'Copied';
          setTimeout(function () { if (document.body.contains(copyMan)) copyMan.textContent = 'Copy Key'; }, 1600);
        });
      });

      var cancelBtn = container.querySelector('#sec-cancel-setup');
      if (cancelBtn) cancelBtn.addEventListener('click', function () { sec.setupData = null; sec.confirmCode = ''; drawSecurity(); });

      var confIn = container.querySelector('#sec-confirm-code');
      if (confIn) confIn.addEventListener('input', function (e) { sec.confirmCode = e.target.value; });

      var confForm = container.querySelector('#sec-confirm-form');
      if (confForm) confForm.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        sec.totpError = '';
        sec.confirmLoading = true;
        drawSecurity();
        try {
          var res = await U.apiFetch('/auth/totp/confirm', {
            method: 'POST',
            body: JSON.stringify({ setupToken: sec.setupData.setupToken, code: sec.confirmCode.trim() }),
          });
          state.totpStatus = res.status || { enabled: true, backupCodesRemaining: 8 };
          state.twoFactorVerified = true;
          sec.newBackupCodes = res.backupCodes || null;
          sec.setupData = null;
          sec.confirmCode = '';
          sec.totpSuccess = 'Two-factor authentication is now active.';
          addActivity('security', 'Enabled 2FA Authenticator', 'TOTP protected');
        } catch (err) {
          sec.totpError = (err && err.message) || 'Invalid code.';
        } finally {
          sec.confirmLoading = false;
          drawSecurity();
        }
      });

      var dismissBtn = container.querySelector('#sec-dismiss-codes');
      if (dismissBtn) dismissBtn.addEventListener('click', function () { sec.newBackupCodes = null; drawSecurity(); });
      var copyCodesBtn = container.querySelector('#sec-copy-codes');
      if (copyCodesBtn) copyCodesBtn.addEventListener('click', function () {
        U.copyText(sec.newBackupCodes.join('\n')).then(function () {
          copyCodesBtn.querySelector('span').textContent = 'Copied';
          setTimeout(function () { if (document.body.contains(copyCodesBtn)) copyCodesBtn.querySelector('span').textContent = 'Copy Codes'; }, 1600);
        });
      });
      var dlCodesBtn = container.querySelector('#sec-dl-codes');
      if (dlCodesBtn) dlCodesBtn.addEventListener('click', downloadBackupCodes);

      var regenIn = container.querySelector('#sec-regen-code');
      if (regenIn) regenIn.addEventListener('input', function (e) { sec.regenCode = e.target.value; });
      var regenForm = container.querySelector('#sec-regen-form');
      if (regenForm) regenForm.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        sec.totpError = '';
        sec.regenLoading = true;
        drawSecurity();
        try {
          var res = await U.apiFetch('/auth/totp/regenerate-backups', {
            method: 'POST',
            body: JSON.stringify({ code: sec.regenCode.trim() }),
          });
          sec.newBackupCodes = res.backupCodes || null;
          state.totpStatus.backupCodesRemaining = res.backupCodesRemaining || 8;
          sec.regenCode = '';
          sec.totpSuccess = 'Generated 8 fresh backup recovery codes.';
        } catch (err) {
          sec.totpError = (err && err.message) || 'Unable to regenerate codes.';
        } finally {
          sec.regenLoading = false;
          drawSecurity();
        }
      });

      var disIn = container.querySelector('#sec-disable-code');
      if (disIn) disIn.addEventListener('input', function (e) { sec.disableCode = e.target.value; });
      var disForm = container.querySelector('#sec-disable-form');
      if (disForm) disForm.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        sec.totpError = '';
        sec.disableLoading = true;
        drawSecurity();
        try {
          await U.apiFetch('/auth/totp/disable', {
            method: 'POST',
            body: JSON.stringify({ code: sec.disableCode.trim() }),
          });
          state.totpStatus = { enabled: false, backupCodesRemaining: 0 };
          state.twoFactorVerified = true;
          sec.newBackupCodes = null;
          sec.disableCode = '';
          sec.totpSuccess = 'Two-factor authentication has been disabled.';
          addActivity('security', 'Disabled 2FA Authenticator', '');
        } catch (err) {
          sec.totpError = (err && err.message) || 'Unable to disable 2FA.';
        } finally {
          sec.disableLoading = false;
          drawSecurity();
        }
      });

      container.querySelector('#sec-pwd-cur').addEventListener('input', function (e) { sec.curPwd = e.target.value; });
      container.querySelector('#sec-pwd-new').addEventListener('input', function (e) { sec.newPwd = e.target.value; });
      container.querySelector('#sec-pwd-conf').addEventListener('input', function (e) { sec.confirmPwd = e.target.value; });
      container.querySelector('#sec-pwd-form').addEventListener('submit', async function (ev) {
        ev.preventDefault();
        sec.pwdError = '';
        sec.pwdSuccess = '';
        if (sec.newPwd !== sec.confirmPwd) {
          sec.pwdError = 'New password and confirmation do not match.';
          drawSecurity();
          return;
        }
        sec.pwdLoading = true;
        drawSecurity();
        try {
          await U.apiFetch('/auth/change-password', {
            method: 'POST',
            body: JSON.stringify({ currentPassword: sec.curPwd, newPassword: sec.newPwd }),
          });
          sec.curPwd = '';
          sec.newPwd = '';
          sec.confirmPwd = '';
          sec.pwdSuccess = 'Your password has been updated.';
        } catch (err) {
          sec.pwdError = (err && err.message) || 'Unable to update password.';
        } finally {
          sec.pwdLoading = false;
          drawSecurity();
        }
      });
    }

    drawSecurity();
  }

  function renderSidebarActiveState() {
    var activeItem = NAV_ITEMS.find(function (n) { return n.id === state.activeTool; }) || NAV_ITEMS[0];
    var bc = document.getElementById('ws-breadcrumb-label');
    if (bc) bc.textContent = activeItem.label;

    document.querySelectorAll('[data-nav-tool]').forEach(function (btn) {
      var isCurrent = btn.getAttribute('data-nav-tool') === state.activeTool;
      btn.className = 'w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-md transition-colors cursor-pointer ' +
        (isCurrent ? 'bg-[#0054A6] text-white shadow-xs' : 'text-slate-300 hover:bg-white/10 hover:text-white');
    });

    var drawer = document.getElementById('ws-mobile-drawer');
    var backdrop = document.getElementById('ws-mobile-backdrop');
    if (drawer && backdrop) {
      drawer.classList.toggle('-translate-x-full', !state.mobileMenuOpen);
      backdrop.classList.toggle('hidden', !state.mobileMenuOpen);
    }
  }

  function renderNavbarUserBadge() {
    var badgeEl = document.getElementById('ws-user-badge');
    if (!badgeEl || !state.user) return;
    var ep = appActions.workspace.employeeProfile || {};
    var name = ep.fullName || state.user.displayName || state.user.email || 'Account';
    var avatarHtml = ep.avatarUrl
      ? '<img src="' + U.escapeHtml(ep.avatarUrl) + '" alt="Company Logo" class="w-full h-full object-contain p-0.5" />'
      : '<span class="text-[11px] font-bold text-[#0054A6] dark:text-blue-400">' + U.escapeHtml(U.getInitials(name)) + '</span>';

    badgeEl.innerHTML =
      '<div class="w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-[#dee2e6] dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">' + avatarHtml + '</div>' +
      '<span class="hidden sm:inline text-xs font-medium text-slate-700 dark:text-slate-200 max-w-[140px] truncate">' + U.escapeHtml(name) + '</span>';
  }

  function renderWorkspaceView() {
    var body = document.getElementById('ws-view-body');
    if (!body) return;
    clearActiveCleanup();

    if (state.workspaceLoading && !state.workspace) {
      body.innerHTML = '<div class="py-16 text-center text-xs text-slate-500 dark:text-slate-400">Loading your workspace...</div>';
      return;
    }

    if (state.activeTool === 'overview') {
      renderOverviewView(body);
    } else if (state.activeTool === 'profile') {
      renderProfileView(body);
    } else if (state.activeTool === 'security') {
      renderSecurityView(body);
    } else if (state.activeTool === 'card' && Tools) {
      state.activeCleanup = Tools.renderDigitalCardView(body, appActions);
    } else if (state.activeTool === 'qr' && Tools) {
      Tools.renderQrGeneratorView(body, appActions);
    } else if (state.activeTool === 'shortener' && Tools) {
      Tools.renderUrlShortenerView(body, appActions);
    } else if (state.activeTool === 'signature' && Tools) {
      Tools.renderEmailSignatureView(body, appActions);
    }
  }

  function renderWorkspaceShell() {
    var activeItem = NAV_ITEMS.find(function (n) { return n.id === state.activeTool; }) || NAV_ITEMS[0];

    function sidebarMarkup() {
      return '<div class="h-14 px-4 border-b border-white/10 flex items-center gap-3">' +
          '<div class="w-8 h-8 rounded-lg bg-white overflow-hidden flex items-center justify-center shrink-0">' +
            '<img src="/assets/aistudio/ArjenPlus_2c0ea34b.jpeg" alt="ArJen Plus" class="w-full h-full object-contain" />' +
          '</div>' +
          '<div class="min-w-0">' +
            '<div class="text-sm font-display font-bold text-white leading-tight truncate">ArJen Plus</div>' +
            '<div class="text-[11px] text-slate-400 leading-tight truncate">Brand &amp; Link Suite</div>' +
          '</div>' +
        '</div>' +
        '<nav class="flex-1 p-3 space-y-1 overflow-y-auto">' +
          NAV_ITEMS.map(function (item) {
            return '<button type="button" data-nav-tool="' + item.id + '" class="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-md transition-colors cursor-pointer">' +
              U.iconSvg(item.icon, 'w-4 h-4 shrink-0') +
              '<span class="truncate">' + U.escapeHtml(item.label) + '</span>' +
            '</button>';
          }).join('') +
        '</nav>' +
        '<div class="p-3 border-t border-white/10 text-[11px] text-slate-400 flex items-center justify-between gap-2">' +
          '<span>2FA Status</span>' +
          '<span class="px-1.5 py-0.5 rounded font-semibold ' + (state.totpStatus.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300') + '">' +
            (state.totpStatus.enabled ? 'Protected' : 'Off') +
          '</span>' +
        '</div>';
    }

    root.className = 'min-h-screen flex bg-[#f4f6f9] dark:bg-[#0d1117] text-slate-900 dark:text-slate-100';
    root.innerHTML =
      '<div id="ws-mobile-backdrop" class="hidden fixed inset-0 z-40 bg-black/50 lg:hidden"></div>' +
      '<aside id="ws-mobile-drawer" class="fixed inset-y-0 left-0 z-50 w-64 bg-[#343a40] text-slate-200 flex flex-col transform -translate-x-full transition-transform duration-200 lg:translate-x-0 lg:static lg:shrink-0">' +
        sidebarMarkup() +
      '</aside>' +

      '<div class="flex-1 min-w-0 flex flex-col min-h-screen">' +
        '<header class="h-14 sticky top-0 z-30 bg-white dark:bg-[#161b22] border-b border-[#dee2e6] dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">' +
          '<div class="flex items-center gap-3 min-w-0">' +
            '<button type="button" id="ws-menu-btn" class="lg:hidden p-1.5 rounded-md border border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer" aria-label="Open navigation">' +
              U.iconSvg('menu', 'w-4 h-4') +
            '</button>' +
            '<div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">' +
              '<span class="hidden sm:inline font-medium text-slate-400">ArJen Plus</span>' +
              '<span class="hidden sm:inline">/</span>' +
              '<span id="ws-breadcrumb-label" class="font-display font-semibold text-slate-900 dark:text-white truncate">' + U.escapeHtml(activeItem.label) + '</span>' +
            '</div>' +
          '</div>' +

          '<div class="flex items-center gap-2 sm:gap-3">' +
            '<button type="button" id="ws-user-badge" class="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer" title="My Profile"></button>' +
            '<button type="button" id="ws-theme-btn" class="p-2 rounded-md border border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer" title="Toggle theme">' +
              U.iconSvg(state.theme === 'dark' ? 'sun' : 'moon', 'w-4 h-4') +
            '</button>' +
            '<button type="button" id="ws-logout-btn" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap">' +
              U.iconSvg('log-out', 'w-3.5 h-3.5') + '<span class="hidden sm:inline">Sign Out</span>' +
            '</button>' +
          '</div>' +
        '</header>' +

        '<main class="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">' +
          (state.workspaceError
            ? '<div class="mb-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300">' + U.escapeHtml(state.workspaceError) + '</div>'
            : '') +
          '<div id="ws-view-body"></div>' +
        '</main>' +

        '<footer class="px-6 py-3.5 border-t border-[#dee2e6] dark:border-slate-800 bg-white dark:bg-[#161b22] text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">' +
          '<span>ArJen Plus Workspace</span>' +
          '<span>Digital Cards · QR Codes · Short Links · Signatures</span>' +
        '</footer>' +
      '</div>';

    root.querySelectorAll('[data-nav-tool]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        appActions.selectTool(btn.getAttribute('data-nav-tool'));
      });
    });

    root.querySelector('#ws-menu-btn').addEventListener('click', function () {
      state.mobileMenuOpen = !state.mobileMenuOpen;
      renderSidebarActiveState();
    });
    root.querySelector('#ws-mobile-backdrop').addEventListener('click', function () {
      state.mobileMenuOpen = false;
      renderSidebarActiveState();
    });
    root.querySelector('#ws-user-badge').addEventListener('click', function () {
      appActions.selectTool('profile');
    });
    root.querySelector('#ws-theme-btn').addEventListener('click', function () {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(state.theme);
      var tBtn = document.getElementById('ws-theme-btn');
      if (tBtn) tBtn.innerHTML = U.iconSvg(state.theme === 'dark' ? 'sun' : 'moon', 'w-4 h-4');
    });
    root.querySelector('#ws-logout-btn').addEventListener('click', handleLogout);

    renderSidebarActiveState();
    renderNavbarUserBadge();
    renderWorkspaceView();
  }

  function renderApp() {
    if (!state.user) {
      renderAuthScreen();
      return;
    }
    if (state.totpStatus && state.totpStatus.enabled && !state.twoFactorVerified) {
      renderTwoFactorGate();
      return;
    }
    renderWorkspaceShell();
  }

  if (state.user && (!state.totpStatus || !state.totpStatus.enabled || state.twoFactorVerified)) {
    loadWorkspace();
  } else {
    renderApp();
  }
})(window);
