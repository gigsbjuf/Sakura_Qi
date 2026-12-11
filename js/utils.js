(function (global) {
  'use strict';

  const Utils = {};

  Utils.debounce = function (fn, delay = 300) {
    // fn 非函数时返回空操作，防调用方误传导致抛错
    if (typeof fn !== 'function') return function () {};
    let timer = null;
    return function (...args) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  };

  Utils.throttle = function (fn, limit = 300) {
    if (typeof fn !== 'function') return function () {};
    let inThrottle = false;
    return function (...args) {
      if (!inThrottle) {
        fn.apply(this, args);
        inThrottle = true;
        setTimeout(() => { inThrottle = false; }, limit);
      }
    };
  };

  Utils.sanitizeInput = function (str) {
    if (typeof str !== 'string') return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  };

  Utils.sanitizeHtml = function (html) {
    if (typeof html !== 'string') return '';
    return html
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  Utils.generateSalt = function (length = 16) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let salt = '';
    // 长度越界保护（8~64），非法值回退 16
    const len = Math.max(8, Math.min(64, parseInt(length, 10) || 16));
    const array = new Uint8Array(len);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(array);
      for (let i = 0; i < len; i++) {
        salt += chars[array[i] % chars.length];
      }
    } else {
      for (let i = 0; i < len; i++) {
        salt += chars[Math.floor(Math.random() * chars.length)];
      }
    }
    return salt;
  };

  Utils.simpleHash = function (str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
  };

  Utils.hashPassword = async function (password, salt) {
    // 非字符串密码兜底，避免 salt+password 拼出 "undefined"
    password = typeof password === 'string' ? password : String(password == null ? '' : password);
    if (!salt) salt = Utils.generateSalt();
    salt = String(salt);
    if (global.crypto && global.crypto.subtle) {
      try {
        const encoder = new TextEncoder();
        const data = encoder.encode(salt + password);
        const hashBuffer = await global.crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        return { salt, hash: hashHex };
      } catch (e) {
        console.warn('[Utils] Web Crypto 不可用，使用简单哈希:', e);
      }
    }
    return { salt, hash: Utils.simpleHash(salt + password) };
  };

  Utils.verifyPassword = async function (password, salt, expectedHash) {
    const result = await Utils.hashPassword(password, salt);
    return result.hash === expectedHash;
  };

  Utils.formatDate = function (date, format = 'YYYY-MM-DD HH:mm:ss') {
    const d = date instanceof Date ? date : new Date(date);
    // 非法日期返回空串，避免输出 NaN-NaN-NaN
    if (isNaN(d.getTime())) return '';
    // format 非字符串时回退默认格式
    format = typeof format === 'string' ? format : 'YYYY-MM-DD HH:mm:ss';
    const pad = (n) => String(n).padStart(2, '0');
    return format
      .replace('YYYY', d.getFullYear())
      .replace('MM', pad(d.getMonth() + 1))
      .replace('DD', pad(d.getDate()))
      .replace('HH', pad(d.getHours()))
      .replace('mm', pad(d.getMinutes()))
      .replace('ss', pad(d.getSeconds()));
  };

  // WeakMap 记录已克隆对象：支持循环引用，避免死循环
  Utils.deepClone = function (obj, seen) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj.getTime());
    const map = seen || new WeakMap();
    if (map.has(obj)) return map.get(obj);
    if (Array.isArray(obj)) {
      const arr = [];
      map.set(obj, arr);
      for (let i = 0; i < obj.length; i++) arr[i] = Utils.deepClone(obj[i], map);
      return arr;
    }
    const cloned = {};
    map.set(obj, cloned);
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        cloned[key] = Utils.deepClone(obj[key], map);
      }
    }
    return cloned;
  };

  Utils.isValidEmail = function (email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  Utils.isValidAccount = function (account) {
    return typeof account === 'string' && account.trim().length >= 3;
  };

  Utils.isStrongPassword = function (password) {
    if (typeof password !== 'string' || password.length < 6) return false;
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasDigit = /\d/.test(password);
    return hasLetter && hasDigit;
  };

  Utils.generateRandomId = function (prefix = 'id') {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 11);
  };

  Utils.safeJsonParse = function (str, fallback = null) {
    try {
      return JSON.parse(str);
    } catch (e) {
      return fallback;
    }
  };

  Utils.safeJsonStringify = function (obj, fallback = '{}') {
    try {
      return JSON.stringify(obj);
    } catch (e) {
      return fallback;
    }
  };

  global.Utils = Utils;
})(window);
