(function (global) {
  'use strict';

  // 简化 i18n（仅取默认语言，供弹层/提示文案使用）
  const CFG = global.CONFIG || {};
  const AUTH_LANG = CFG.defaultLang || 'cn';
  const at = (k) => (CFG.i18n && CFG.i18n[AUTH_LANG] && CFG.i18n[AUTH_LANG][k]) || k;

  // 本地存储键统一取 config.storageKeys（防散写魔法字符串）
  const SK = CFG.storageKeys || {};
  const REMEMBER_KEY = SK.rememberAccount || 'remember_account';
  const FORM_DRAFT_KEY = SK.formDraft || 'form_draft';
  const LOADING_OVERLAY_ID = 'global-loading-overlay';

  const LoadingManager = {
    show(message = at('msg.loading')) {
      let overlay = document.getElementById(LOADING_OVERLAY_ID);
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = LOADING_OVERLAY_ID;
        overlay.className = 'global-loading-overlay';
        overlay.innerHTML = `
          <div class="global-loading-spinner"></div>
          <div class="global-loading-text"></div>
        `;
        document.body.appendChild(overlay);
      }
      // textContent 写入：消息空值兜底，天然防 XSS
      const text = overlay.querySelector('.global-loading-text');
      if (text) text.textContent = message || at('msg.loading');
      overlay.classList.add('visible');
    },

    hide() {
      const overlay = document.getElementById(LOADING_OVERLAY_ID);
      if (overlay) {
        overlay.classList.remove('visible');
      }
    },
  };

  const RememberMe = {
    get() {
      try {
        const data = localStorage.getItem(REMEMBER_KEY);
        const parsed = data ? JSON.parse(data) : null;
        // 只接受对象，防脏数据（如数字/字符串）被误用
        return parsed && typeof parsed === 'object' ? parsed : null;
      } catch (e) {
        return null;
      }
    },

    set(account, remember = true) {
      try {
        if (remember) {
          localStorage.setItem(REMEMBER_KEY, JSON.stringify({ account, time: Date.now() }));
        } else {
          localStorage.removeItem(REMEMBER_KEY);
        }
        return true;
      } catch (e) {
        return false;
      }
    },

    clear() {
      try {
        localStorage.removeItem(REMEMBER_KEY);
        return true;
      } catch (e) {
        return false;
      }
    },
  };

  const FormDraftManager = {
    save(formId, data) {
      // 参数校验：formId 为空或 data 非对象直接拒绝
      if (!formId || !data || typeof data !== 'object') return false;
      try {
        const drafts = JSON.parse(localStorage.getItem(FORM_DRAFT_KEY) || '{}');
        drafts[formId] = { ...data, savedAt: Date.now() };
        localStorage.setItem(FORM_DRAFT_KEY, JSON.stringify(drafts));
        return true;
      } catch (e) {
        return false;
      }
    },

    load(formId) {
      try {
        const drafts = JSON.parse(localStorage.getItem(FORM_DRAFT_KEY) || '{}');
        return drafts[formId] || null;
      } catch (e) {
        return null;
      }
    },

    clear(formId) {
      try {
        const drafts = JSON.parse(localStorage.getItem(FORM_DRAFT_KEY) || '{}');
        delete drafts[formId];
        localStorage.setItem(FORM_DRAFT_KEY, JSON.stringify(drafts));
        return true;
      } catch (e) {
        return false;
      }
    },
  };

  const RouteGuard = {
    // 受保护页面（如 dashboard.html）进入前调用；未登录则跳回登录页
    requireAuth() {
      const token = global.TokenManager ? global.TokenManager.getToken() : '';
      let user = '';
      try {
        user = localStorage.getItem(SK.loggedInUser || 'loggedInUser') || '';
      } catch (e) {}
      if (!token && !user) {
        window.location.href = 'index.html';
        return false;
      }
      return true;
    },

    // 登录页调用；已登录（有 token 或本地登录态）则跳控制台
    requireGuest() {
      const token = global.TokenManager ? global.TokenManager.getToken() : '';
      let user = '';
      try {
        user = localStorage.getItem(SK.loggedInUser || 'loggedInUser') || '';
      } catch (e) {}
      if (token || user) {
        window.location.href = 'workbench.html';
        return false;
      }
      return true;
    },
  };

  const ErrorBoundary = {
    init() {
      window.addEventListener('error', (event) => {
        console.error('[ErrorBoundary] 全局错误:', event.error || event.message);
        ErrorBoundary.showError(at('msg.pageError'));
      });

      window.addEventListener('unhandledrejection', (event) => {
        console.error('[ErrorBoundary] 未处理的 Promise 拒绝:', event.reason);
      });
    },

    showError(message, duration = 3000) {
      let toast = document.getElementById('global-error-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'global-error-toast';
        toast.className = 'global-error-toast';
        document.body.appendChild(toast);
      }
      toast.textContent = message || '';
      toast.classList.add('visible');
      // 清理旧定时器，避免后一条消息被提前隐藏
      if (ErrorBoundary._timer) clearTimeout(ErrorBoundary._timer);
      const ms = Math.max(1000, parseInt(duration, 10) || 3000);
      ErrorBoundary._timer = setTimeout(() => {
        toast.classList.remove('visible');
        ErrorBoundary._timer = null;
      }, ms);
    },
    _timer: null,
  };

  const PasswordResetFlow = {
    // 步骤1：发送重置验证码
    // TODO(接口) 图形验证码参数（接口留空，接入后传 captchaId/captchaCode）
    async sendResetCode(email, captchaId = '', captchaCode = '') {
      if (!global.Utils || !global.Utils.isValidEmail(email)) {
        throw new Error(at('msg.emailInvalid'));
      }
      if (global.AuthApi) {
        return global.AuthApi.sendVerifyCode(email, 'reset', captchaId, captchaCode);
      }
      // 接口留空时的演示兜底
      return new Promise((resolve) => {
        setTimeout(() => resolve({ success: true, message: '验证码已发送（占位）' }), 1000);
      });
    },

    // 步骤2：校验验证码并重置密码
    // TODO(接口) 哈希方案需与注册一致（后端按 salt 比对）
    async verifyAndReset(email, code, newPasswordHash, salt) {
      if (!global.Utils || !global.Utils.isValidEmail(email)) {
        throw new Error(at('msg.emailInvalid'));
      }
      if (!code || !/^\d{6}$/.test(code)) {
        throw new Error(at('msg.codeFormatInvalid'));
      }
      if (!newPasswordHash) {
        throw new Error(at('msg.passwordInvalid'));
      }
      if (global.AuthApi) {
        return global.AuthApi.resetPassword(email, code, newPasswordHash, salt);
      }
      // 接口留空时的演示兜底
      return new Promise((resolve) => {
        setTimeout(() => resolve({ success: true, message: '密码重置成功（占位）' }), 1000);
      });
    },
  };

  // 统一退出登录：服务端登出 + 本地清理 + 回登录页（window.doLogout 供其他页面调用）
  async function doLogout() {
    try {
      if (global.AuthApi) await global.AuthApi.logout();
    } catch (e) {
      console.warn('[doLogout] 服务端登出失败（忽略）:', e);
    }
    if (global.TokenManager) global.TokenManager.clearTokens();
    try {
      localStorage.removeItem(SK.loggedInUser || 'loggedInUser');
      localStorage.removeItem(SK.userLevel || 'userLevel');
      localStorage.removeItem(SK.userPoints || 'userPoints');
      localStorage.removeItem(SK.loginTime || 'loginTime');
    } catch (e) {}
    window.location.href = 'index.html';
  }

  global.LoadingManager = LoadingManager;
  global.RememberMe = RememberMe;
  global.FormDraftManager = FormDraftManager;
  global.RouteGuard = RouteGuard;
  global.ErrorBoundary = ErrorBoundary;
  global.PasswordResetFlow = PasswordResetFlow;
  global.doLogout = doLogout;
})(window);


