(function (global) {
  'use strict';

  // 接口地址/路径统一在 CONFIG.api 配置；留空 = 未接入后端（演示模式）
  const CONFIG = global.CONFIG || {};
  const API_CFG = CONFIG.api || {};
  const ENDPOINTS = API_CFG.endpoints || {};
  const API_BASE_URL = API_CFG.baseUrl || '';
  // 超时保护：非法值回退 10s，最小 1s
  const REQUEST_TIMEOUT = Math.max(1000, parseInt(API_CFG.timeout, 10) || 10000);

  // 本地存储键统一取 config.storageKeys（防散写魔法字符串）
  const SK = CONFIG.storageKeys || {};
  const TOKEN_KEY = SK.authToken || 'auth_token';
  const REFRESH_TOKEN_KEY = SK.refreshToken || 'refresh_token';
  const TOKEN_EXPIRE_KEY = SK.tokenExpire || 'token_expire';
  const USERINFO_KEY = SK.userinfo || 'auth_userinfo';

  // 统一错误对象：code = 业务码 / HTTP 状态码 / 'NOT_CONFIGURED'
  class ApiError extends Error {
    constructor(code, message, cause) {
      super(message);
      this.name = 'ApiError';
      this.code = code;
      this.data = null;
      if (cause) this.cause = cause;
    }
  }

  // 路径为空 => 接口未配置（当前留空状态）
  function resolveUrl(path) {
    path = String(path || '');
    if (!path) {
      throw new ApiError('NOT_CONFIGURED', '接口未配置：请填写 CONFIG.api.endpoints（当前留空）');
    }
    return /^https?:\/\//i.test(path) ? path : API_BASE_URL + path;
  }

  // 超时请求；AbortController 不可用时降级为普通请求
  async function fetchWithTimeout(url, options) {
    if (typeof AbortController === 'undefined') return fetch(url, options);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  // 统一解析：先读文本再 JSON.parse，避免二次读取 body 抛错
  // 支持 { code, message, data } 包裹；code 为 0/200/'0' 视为成功
  async function parseResponseBody(response) {
    const contentType = response.headers.get('content-type') || '';
    let raw = '';
    try {
      raw = await response.text();
    } catch (e) {
      raw = '';
    }
    if (!contentType.includes('application/json')) return raw;
    if (!raw) return null;
    let body;
    try {
      body = JSON.parse(raw);
    } catch (e) {
      return raw;
    }
    if (body && typeof body === 'object' && 'code' in body) {
      const ok = body.code === 0 || body.code === 200 || body.code === '0' || body.success === true;
      if (!ok) {
        const err = new ApiError(body.code, body.message || '请求失败');
        err.data = body.data;
        throw err;
      }
      return body.data !== undefined ? body.data : body;
    }
    return body;
  }

  // 请求头大小写不敏感判断
  function hasHeader(headers, name) {
    return Object.keys(headers).some((k) => k.toLowerCase() === name.toLowerCase());
  }

  const TokenManager = {
    getToken() {
      try {
        return localStorage.getItem(TOKEN_KEY) || '';
      } catch (e) {
        return '';
      }
    },

    // expireIn 秒；空 token 拒绝写入，非法时长回退默认
    setToken(token, expireIn = 3600) {
      try {
        if (typeof token !== 'string' || !token) return false;
        localStorage.setItem(TOKEN_KEY, token);
        const secs = Math.max(60, parseInt(expireIn, 10) || 3600);
        localStorage.setItem(TOKEN_EXPIRE_KEY, String(Date.now() + secs * 1000));
        return true;
      } catch (e) {
        return false;
      }
    },

    getRefreshToken() {
      try {
        return localStorage.getItem(REFRESH_TOKEN_KEY) || '';
      } catch (e) {
        return '';
      }
    },

    setRefreshToken(token) {
      try {
        localStorage.setItem(REFRESH_TOKEN_KEY, token);
        return true;
      } catch (e) {
        return false;
      }
    },

    isTokenExpired() {
      try {
        const expireTime = parseInt(localStorage.getItem(TOKEN_EXPIRE_KEY) || '0', 10);
        return Date.now() >= expireTime;
      } catch (e) {
        return true;
      }
    },

    clearTokens() {
      try {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        localStorage.removeItem(TOKEN_EXPIRE_KEY);
        return true;
      } catch (e) {
        return false;
      }
    },

    // 用户信息缓存（登录成功后写入，其他页面读取）
    setUserInfo(user) {
      try {
        localStorage.setItem(USERINFO_KEY, JSON.stringify(user || {}));
      } catch (e) {}
    },

    getUserInfo() {
      try {
        return JSON.parse(localStorage.getItem(USERINFO_KEY) || 'null');
      } catch (e) {
        return null;
      }
    },

    clearUserInfo() {
      try {
        localStorage.removeItem(USERINFO_KEY);
      } catch (e) {}
    },

    isLoggedIn() {
      return !!this.getToken() && !this.isTokenExpired();
    },

    // 刷新 token：并发锁，多个 401 同时到达只刷新一次
    async refreshToken() {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) return false;
      if (TokenManager._refreshing) return TokenManager._refreshing;
      TokenManager._refreshing = (async () => {
        try {
          // skipAuth：刷新请求不带已过期的 access token
          const res = await ApiClient.post(ENDPOINTS.refresh || '', { refreshToken }, { skipAuth: true });
          if (!res || typeof res !== 'object' || !res.token) return false;
          this.setToken(res.token, res.expireIn);
          if (res.refreshToken) this.setRefreshToken(res.refreshToken);
          return true;
        } catch (e) {
          console.warn('[TokenManager] 刷新 Token 失败:', e.message);
          return false;
        } finally {
          TokenManager._refreshing = null;
        }
      })();
      return TokenManager._refreshing;
    },
  };

  const requestInterceptor = async (url, options = {}) => {
    const headers = { ...(options.headers || {}) };
    if (!options.skipAuth) {
      const token = TokenManager.getToken();
      if (token) headers['Authorization'] = 'Bearer ' + token;
    }
    const body = options.body;
    const hasType = hasHeader(headers, 'content-type');
    if (!hasType && body !== undefined && body !== null && typeof body === 'object' &&
        !(typeof FormData !== 'undefined' && body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
    return { ...options, headers };
  };

  const responseInterceptor = async (response) => {
    if (response.status !== 401) return { shouldRetry: false };
    const refreshed = await TokenManager.refreshToken();
    if (refreshed) return { shouldRetry: true };
    TokenManager.clearTokens();
    if (global.onAuthFail) global.onAuthFail();
    return { shouldRetry: false };
  };

  const ApiClient = {
    async request(url, options = {}) {
      const fullUrl = resolveUrl(url);

      const doFetch = async (opts) => {
        try {
          return await fetchWithTimeout(fullUrl, opts);
        } catch (e) {
          if (e && e.name === 'AbortError') {
            throw new ApiError('TIMEOUT', '请求超时，请稍后重试');
          }
          throw new ApiError('NETWORK', '网络异常，请检查网络后重试', e);
        }
      };

      let finalOptions = await requestInterceptor(fullUrl, options);
      let response = await doFetch(finalOptions);

      const interceptorResult = await responseInterceptor(response);
      if (interceptorResult.shouldRetry) {
        finalOptions = await requestInterceptor(fullUrl, options);
        response = await doFetch(finalOptions);
        if (response.status === 401) {
          // 刷新后仍 401：清理登录态并回调
          TokenManager.clearTokens();
          if (global.onAuthFail) global.onAuthFail();
        }
      }

      if (!response.ok) {
        let message = 'HTTP ' + response.status + (response.statusText ? ' ' + response.statusText : '');
        let data = null;
        try {
          data = await parseResponseBody(response);
          if (data && typeof data === 'object' && data.message) message = data.message;
        } catch (e) {
          if (e instanceof ApiError) message = e.message;
        }
        const error = new ApiError(response.status, message);
        error.data = data;
        throw error;
      }

      return parseResponseBody(response);
    },

    get(url, options = {}) {
      return this.request(url, { ...options, method: 'GET' });
    },

    post(url, data, options = {}) {
      return this.request(url, { ...options, method: 'POST', body: data });
    },

    put(url, data, options = {}) {
      return this.request(url, { ...options, method: 'PUT', body: data });
    },

    delete(url, options = {}) {
      return this.request(url, { ...options, method: 'DELETE' });
    },
  };

  const AuthApi = {
    // 登录：{account, password(哈希), salt, remember} -> {token, refreshToken, expireIn, user}
    async login(payload) {
      return ApiClient.post(ENDPOINTS.login, payload);
    },

    // 注册：{account, email, code, password(哈希), salt}
    async register(data) {
      return ApiClient.post(ENDPOINTS.register, data);
    },

    // 登出：无论成败都清理本地登录态
    async logout() {
      try {
        await ApiClient.post(ENDPOINTS.logout, {});
      } catch (e) {}
      TokenManager.clearTokens();
      TokenManager.clearUserInfo();
    },

    // 发邮箱验证码：type 'register' | 'reset'
    async sendVerifyCode(email, type = 'register', captchaId = '', captchaCode = '') {
      return ApiClient.post(ENDPOINTS.verifyCode, { email, type, captchaId, captchaCode });
    },

    // 重置密码：{email, code, newPassword(哈希), salt}
    async resetPassword(email, code, newPassword, salt) {
      return ApiClient.post(ENDPOINTS.resetPassword, { email, code, newPassword, salt });
    },

    // 当前用户信息（自动带 token）
    async getUserInfo() {
      return ApiClient.get(ENDPOINTS.userinfo);
    },

    // 修改密码（登录后）：{oldPassword, newPassword(哈希), salt}
    async changePassword(oldPassword, newPassword, salt) {
      return ApiClient.post(ENDPOINTS.changePassword, { oldPassword, newPassword, salt });
    },

    // 账号是否已注册 -> { exists }
    async checkAccount(account) {
      return ApiClient.post(ENDPOINTS.checkAccount, { account });
    },

    // 图形验证码 -> { captchaId, imageBase64 }
    async getCaptcha() {
      return ApiClient.get(ENDPOINTS.captcha);
    },
  };

  const ThirdPartyLogin = {
    // 第三方授权跳转地址 -> { url }；接入 OAuth 后启用（当前按钮占位禁用）
    async getAuthUrl(provider) {
      return ApiClient.post(ENDPOINTS.oauthUrl, { provider });
    },
    // 授权回调后换登录态：{provider, code, redirectUri} -> 同登录响应
    async loginWithCode(provider, code, redirectUri) {
      return ApiClient.post(ENDPOINTS.oauth, { provider, code, redirectUri });
    },
  };

  // 默认登录失效处理：清登录态并回登录页（登录页内不跳转，避免死循环）
  if (!global.onAuthFail) {
    global.onAuthFail = function () {
      TokenManager.clearTokens();
      TokenManager.clearUserInfo();
      try {
        localStorage.removeItem(SK.loggedInUser || 'loggedInUser');
        localStorage.removeItem(SK.userLevel || 'userLevel');
        localStorage.removeItem(SK.userPoints || 'userPoints');
        localStorage.removeItem(SK.loginTime || 'loginTime');
      } catch (e) {}
      const path = (window.location.pathname || '').toLowerCase();
      if (!/index\.html$/.test(path) && !/\/$/.test(path)) {
        window.location.href = 'index.html';
      }
    };
  }

  global.TokenManager = TokenManager;
  global.ApiClient = ApiClient;
  global.AuthApi = AuthApi;
  global.ThirdPartyLogin = ThirdPartyLogin;
  global.ApiError = ApiError;
})(window);
