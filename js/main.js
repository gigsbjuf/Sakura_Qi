
(function () {
  'use strict';

  // 配置兜底：config.js 缺失时页面仍可用
  const CONFIG = window.CONFIG || {};
  const currentLang = CONFIG.defaultLang || 'cn';
  const i18nDict = CONFIG.i18n || {};
  const t = (key) => (i18nDict[currentLang] && i18nDict[currentLang][key]) || key;

  // 演示模式判断（接口留空时为 true）：统一入口，避免散写
  const isDemoMode = () => (CONFIG.api ? CONFIG.api.demoMode !== false : true);

  // gsap 未加载时降级：直接执行动画回调，保证表单切换等交互可用
  if (typeof window.gsap === 'undefined') {
    window.gsap = {
      set() {},
      to(target, vars) {
        if (vars && typeof vars.onComplete === 'function') vars.onComplete();
      },
      fromTo(target, from, to) {
        if (to && typeof to.onComplete === 'function') to.onComplete();
      },
    };
  }

  // 设置按钮文字：优先取内部 span，兜底直接改 textContent
  function setBtnText(btn, text) {
    if (!btn) return;
    const span = btn.querySelector('span');
    if (span) span.textContent = text;
    else btn.textContent = text;
  }

  
  const Validators = {
    isEmail(v) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    },
    isAccount(v) {
      return typeof v === 'string' && v.trim().length >= 3;
    },
    hasLetter(v) {
      return /[a-zA-Z]/.test(v);
    },
    hasDigit(v) {
      return /\d/.test(v);
    },
    hasSpecial(v) {
      return /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~]/.test(v);
    },
    passwordStrength(v) {
      if (!v || v.length < 6) return { level: 0, label: t('msg.weak') };
      let score = 0;
      if (v.length >= 6) score++;
      if (this.hasLetter(v) && this.hasDigit(v)) score++;
      if (v.length >= 8 && this.hasSpecial(v)) score++;
      if (score <= 1) return { level: 1, label: t('msg.medium') };
      if (score === 2) return { level: 2, label: t('msg.strong') };
      return { level: 3, label: t('msg.veryStrong') };
    },
  };

  
  function showError(inputId, message) {
    const errorEl = document.getElementById('error-' + inputId);
    const input = document.getElementById(inputId);
    if (errorEl) {
      errorEl.textContent = message || '';
      if (message) errorEl.classList.add('visible');
      else errorEl.classList.remove('visible');
    }
    if (input) {
      if (message) input.classList.add('error');
      else input.classList.remove('error');
    }
  }

  function clearAllErrors() {
    document.querySelectorAll('.field-error').forEach((el) => {
      el.textContent = '';
      el.classList.remove('visible');
    });
    document.querySelectorAll('.field-input.error').forEach((el) => el.classList.remove('error'));
  }

  function showFormAlert(alertId, message) {
    const alert = document.getElementById(alertId);
    if (!alert) return;
    // 截断超长消息，防止服务端异常返回撑爆 UI
    alert.textContent = String(message || '').slice(0, 200);
    alert.classList.add('visible');
  }

  function hideFormAlert(alertId) {
    const alert = document.getElementById(alertId);
    if (!alert) return;
    alert.classList.remove('visible');
  }

  
  function injectTheme() {
    const root = document.documentElement;
    const theme = CONFIG.theme;
    if (!theme || typeof theme !== 'object') return;
    Object.keys(theme).forEach((key) => {
      const cssVar = '--' + key.replace(/([A-Z])/g, '-$1').toLowerCase();
      root.style.setProperty(cssVar, theme[key]);
    });
  }

  
  function applyI18n() {
    document.documentElement.lang = currentLang === 'cn' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const text = t(key);
      if (text !== key) el.textContent = text;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      const text = t(key);
      if (text !== key) el.setAttribute('placeholder', text);
    });
  }

  
  function startHeadlineCarousel() {
    const el = document.getElementById('brandHeadline');
    if (!el) return;
    const headlines = (CONFIG.headlines && CONFIG.headlines[currentLang]) || [];
    if (!Array.isArray(headlines) || headlines.length === 0) return;
    const anim = CONFIG.animation || {};
    let idx = 0;
    el.textContent = headlines[0];
    el.style.opacity = '1';
    el.style.display = 'block';
    // 间隔下限保护，避免异常配置导致高频轮播
    const interval = Math.max(2000, anim.headlineInterval || 3500);
    const fade = anim.headlineFade || 0.6;

    setInterval(() => {
      gsap.to(el, {
        opacity: 0, y: -12, duration: fade * 0.4, ease: 'power2.in',
        onComplete: () => {
          idx = (idx + 1) % headlines.length;
          el.textContent = headlines[idx];
          gsap.fromTo(el,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: fade * 0.6, ease: 'power2.out' }
          );
        },
      });
    }, interval);

    setTimeout(() => {
      if (el) {
        el.style.opacity = '1';
        el.style.transform = 'none';
      }
    }, 2000);
  }

  function startBgGlowCarousel() {
    const layer = document.getElementById('bgGlowLayer');
    if (!layer) return;
    const colors = [
      '#FFF991',
      '#fbb6ce',
      '#bee3f8',
      '#e9d8fd',
      '#c6f6d5',
      '#fed7aa',
    ];
    const layers = [];
    colors.forEach((color, i) => {
      const div = document.createElement('div');
      div.style.cssText = `
        position: absolute;
        top: 0; left: 0; right: 0; bottom: 0;
        background-image: radial-gradient(circle at center, ${color} 0%, transparent 70%);
        opacity: ${i === 0 ? 1 : 0};
        transition: opacity 3s ease-in-out;
      `;
      layer.appendChild(div);
      layers.push(div);
    });
    let current = 0;
    setInterval(() => {
      layers[current].style.opacity = '0';
      current = (current + 1) % layers.length;
      layers[current].style.opacity = '1';
    }, 6000);
  }

  
  function safeFromTo(el, fromVars, toVars) {
    if (!el) return;
    gsap.set(el, fromVars);
    gsap.to(el, toVars);
  }

  function playEntrance() {
    const card = document.getElementById('signinCard');
    const brandPanel = document.getElementById('brandPanel');
    const formPanel = document.getElementById('formPanel');
    const formHeader = document.getElementById('formHeader');
    const btnGoogle = document.getElementById('btnGoogle');
    const divider = document.getElementById('divider');
    const fieldAccount = document.getElementById('fieldAccount');
    const fieldPassword = document.getElementById('fieldPassword');
    const agreeRowsLogin = document.querySelectorAll('#slideLogin .agree-row');
    const btnSignin = document.getElementById('btnSignin');
    const formFooter = document.getElementById('formFooter');

    const anim = CONFIG.animation || {};
    const dur = anim.cardDuration || 0.6;

    if (card) safeFromTo(card, { opacity: 0, y: 24, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: dur, ease: 'power3.out' });
    if (brandPanel) safeFromTo(brandPanel, { opacity: 0 }, { opacity: 1, duration: dur * 0.8, delay: 0.1, ease: 'power2.out' });
    if (formPanel) safeFromTo(formPanel, { opacity: 0 }, { opacity: 1, duration: dur * 0.8, delay: 0.15, ease: 'power2.out' });
    if (formHeader) safeFromTo(formHeader, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, delay: 0.3, ease: 'power2.out' });
    if (btnGoogle) safeFromTo(btnGoogle, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, delay: anim.googleBtnDelay || 0.3, ease: 'power2.out' });
    if (divider) safeFromTo(divider, { opacity: 0 }, { opacity: 1, duration: 0.3, delay: 0.42, ease: 'power2.out' });
    if (fieldAccount) safeFromTo(fieldAccount, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, delay: 0.48, ease: 'power2.out' });
    if (fieldPassword) safeFromTo(fieldPassword, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, delay: 0.56, ease: 'power2.out' });
    agreeRowsLogin.forEach((row, i) => {
      safeFromTo(row, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, delay: 0.64 + i * 0.08, ease: 'power2.out' });
    });
    if (btnSignin) safeFromTo(btnSignin, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, delay: anim.signinBtnDelay || 0.55, ease: 'power2.out' });
    if (formFooter) safeFromTo(formFooter, { opacity: 0 }, { opacity: 1, duration: 0.3, delay: 0.78, ease: 'power2.out' });

    setTimeout(() => {
      [card, brandPanel, formPanel, formHeader, btnGoogle, divider, fieldAccount, fieldPassword, btnSignin, formFooter].forEach((el) => {
        if (el) gsap.set(el, { opacity: 1, clearProps: 'transform' });
      });
      agreeRowsLogin.forEach((row) => {
        if (row) gsap.set(row, { opacity: 1, clearProps: 'transform' });
      });
    }, 1500);
  }

  
  let isSignupMode = false;
  let isSwitching = false;

  function switchForm(toSignup) {
    const slideLogin = document.getElementById('slideLogin');
    const slideSignup = document.getElementById('slideSignup');
    const formViewport = document.getElementById('formViewport');
    if (!slideLogin || !slideSignup || !formViewport || isSwitching) return;

    isSwitching = true;
    isSignupMode = toSignup;
    clearAllErrors();
    hideFormAlert('loginAlert');
    hideFormAlert('signupAlert');

    const currentSlide = toSignup ? slideLogin : slideSignup;
    const nextSlide = toSignup ? slideSignup : slideLogin;
    const exitX = toSignup ? -40 : 40;
    const enterX = toSignup ? 40 : -40;

    nextSlide.style.display = 'flex';
    nextSlide.style.visibility = 'hidden';
    nextSlide.style.position = 'absolute';
    nextSlide.style.top = '0';
    nextSlide.style.left = '0';
    nextSlide.style.width = '100%';
    const nextHeight = nextSlide.offsetHeight;
    nextSlide.style.visibility = '';
    nextSlide.style.position = '';
    nextSlide.style.top = '';
    nextSlide.style.left = '';
    nextSlide.style.width = '';
    nextSlide.style.display = 'none';

    gsap.to(formViewport, { height: nextHeight, duration: 0.4, ease: 'power2.inOut' });

    gsap.to(currentSlide, {
      opacity: 0, x: exitX, duration: 0.3, ease: 'power2.in',
      onComplete: () => {
        currentSlide.style.display = 'none';
        gsap.set(currentSlide, { x: 0, opacity: 1 });
        nextSlide.style.display = 'flex';
        gsap.fromTo(nextSlide,
          { opacity: 0, x: enterX },
          {
            opacity: 1, x: 0, duration: 0.4, ease: 'power2.out',
            onComplete: () => {
              gsap.set(formViewport, { height: 'auto' });
              isSwitching = false;
              const firstInput = nextSlide.querySelector('.field-input');
              if (firstInput) setTimeout(() => firstInput.focus(), 100);
            },
          }
        );
      },
    });
  }

  
  // 验证码倒计时：禁用按钮 + 秒数递减，结束后恢复文案；返回定时器 id（供取消）
  function startVerifyCountdown(btn) {
    let countdown = ((CONFIG.verifyCode || {}).countdown) || 60;
    setBtnText(btn, countdown + 's');
    const timer = setInterval(() => {
      countdown--;
      if (countdown <= 0) {
        clearInterval(timer);
        if (btn) btn.disabled = false;
        setBtnText(btn, t('signup.resendCode'));
      } else {
        setBtnText(btn, countdown + 's');
      }
    }, 1000);
    return timer;
  }

  function initVerifyCode() {
    const btn = document.getElementById('btnGetCode');
    if (!btn) return;

    btn.addEventListener('click', async () => {
      if (btn.disabled) return;
      const emailInput = document.getElementById('su-email');
      if (emailInput && !Validators.isEmail(emailInput.value.trim())) {
        showError('su-email', t('msg.invalidEmail'));
        emailInput.focus();
        return;
      }
      showError('su-email', '');

      const email = emailInput ? emailInput.value.trim() : '';
      btn.disabled = true;
      setBtnText(btn, t('msg.sending'));

      try {
        if (window.AuthApi) {
          // TODO(接口) 图形验证码参数（接口留空）
          await window.AuthApi.sendVerifyCode(email, 'register', '', '');
        } else {
          await new Promise((r) => setTimeout(r, 800));
        }
      } catch (e) {
        if (!isDemoMode()) {
          console.warn('[initVerifyCode] 验证码发送失败', e.message);
          btn.disabled = false;
          setBtnText(btn, t('signup.resendCode'));
          if (window.ErrorBoundary) window.ErrorBoundary.showError(e.message || t('msg.sendCodeFailed'));
          return;
        }
        // 演示模式：模拟发送成功
        if (CONFIG.debug) console.warn('[initVerifyCode] 接口未接入，演示模式模拟发送成功', e.message);
      }

      startVerifyCountdown(btn);
    });
  }

  
  // 忘记密码：发验证码 -> 校验 -> 重置
  function initForgotPassword() {
    const overlay = document.getElementById('forgotModalOverlay');
    const modal = document.getElementById('forgotModal');
    const closeBtn = document.getElementById('forgotModalClose');
    const link = document.querySelector('.forgot-link');
    if (!overlay || !modal) return;

    function openModal() {
      hideFormAlert('forgotAlert');
      overlay.classList.add('active');
      setTimeout(() => {
        const first = modal.querySelector('.field-input');
        if (first) first.focus();
      }, 150);
    }

    function closeModal() {
      overlay.classList.remove('active');
      // 关闭时停止倒计时，避免后台定时器继续跑
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (btnCode) {
        btnCode.disabled = false;
        setBtnText(btnCode, t('signup.resendCode'));
      }
    }

    if (link) {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        openModal();
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('active')) closeModal();
    });

    // 发送重置验证码（带倒计时）
    const btnCode = document.getElementById('btnFpGetCode');
    let timer = null;
    if (btnCode) {
      btnCode.addEventListener('click', async () => {
        if (btnCode.disabled) return;
        const emailInput = document.getElementById('fp-email');
        const email = emailInput ? emailInput.value.trim() : '';
        if (!Validators.isEmail(email)) {
          showError('fp-email', t('msg.invalidEmail'));
          if (emailInput) emailInput.focus();
          return;
        }
        showError('fp-email', '');

        btnCode.disabled = true;
        setBtnText(btnCode, t('msg.sending'));

        try {
          if (window.PasswordResetFlow) {
            // TODO(接口) 图形验证码参数（接口留空）
            await window.PasswordResetFlow.sendResetCode(email, '', '');
          } else {
            await new Promise((r) => setTimeout(r, 800));
          }
        } catch (e) {
          if (!isDemoMode()) {
            btnCode.disabled = false;
            setBtnText(btnCode, t('signup.resendCode'));
            if (window.ErrorBoundary) window.ErrorBoundary.showError(e.message || t('msg.sendCodeFailed'));
            return;
          }
          if (CONFIG.debug) console.warn('[initForgotPassword] 接口未接入，演示模式模拟发送成功', e.message);
        }

        timer = startVerifyCountdown(btnCode);
      });
    }

    // 提交重置
    const btnSubmit = document.getElementById('btnFpSubmit');
    if (btnSubmit) {
      btnSubmit.addEventListener('click', async () => {
        hideFormAlert('forgotAlert');
        const emailInput = document.getElementById('fp-email');
        const codeInput = document.getElementById('fp-code');
        const pwdInput = document.getElementById('fp-password');
        const email = emailInput ? emailInput.value.trim() : '';
        const code = codeInput ? codeInput.value.trim() : '';
        const newPassword = pwdInput ? pwdInput.value : '';

        let valid = true;
        if (!Validators.isEmail(email)) {
          showError('fp-email', t('msg.invalidEmail'));
          valid = false;
        } else {
          showError('fp-email', '');
        }
        if (!/^\d{6}$/.test(code)) {
          showError('fp-code', t('msg.codeInvalid'));
          valid = false;
        } else {
          showError('fp-code', '');
        }
        if (newPassword.length < 6) {
          showError('fp-password', t('msg.passwordTooShort'));
          valid = false;
        } else if (!Validators.hasLetter(newPassword) || !Validators.hasDigit(newPassword)) {
          showError('fp-password', t('msg.passwordRule'));
          valid = false;
        } else {
          showError('fp-password', '');
        }
        if (!valid) return;

        const demoMode = isDemoMode();
        if (window.LoadingManager) window.LoadingManager.show(t('msg.resetPasswordLoading'));

        try {
          let passwordHash = '';
          let passwordSalt = '';
          if (window.Utils && window.Utils.hashPassword) {
            const result = await window.Utils.hashPassword(newPassword);
            passwordHash = result.hash;
            passwordSalt = result.salt;
          }
          try {
            if (window.PasswordResetFlow) {
              await window.PasswordResetFlow.verifyAndReset(email, code, passwordHash, passwordSalt);
            }
          } catch (e) {
            if (!demoMode) throw e;
            if (CONFIG.debug) console.warn('[initForgotPassword] 接口未接入，演示模式模拟重置成功', e.message);
          }

          if (window.LoadingManager) window.LoadingManager.hide();
          showFormAlert('forgotAlert', t('forgot.resetSuccess'));

          const formEl = document.getElementById('forgotForm');
          if (formEl) {
            formEl.reset();
            formEl.querySelectorAll('.field-input').forEach((el) => el.dispatchEvent(new Event('input')));
          }
          setTimeout(() => {
            closeModal();
            hideFormAlert('forgotAlert');
          }, 1600);
        } catch (e) {
          if (window.LoadingManager) window.LoadingManager.hide();
          showFormAlert('forgotAlert', e.message || t('msg.resetFailedRetry'));
        }
      });
    }
  }

  function initPolicyModal() {
    const overlay = document.getElementById('policyModalOverlay');
    const modal = document.getElementById('policyModal');
    const titleEl = document.getElementById('policyModalTitle');
    const bodyEl = document.getElementById('policyModalBody');
    const closeBtn = document.getElementById('policyModalClose');
    if (!overlay || !modal) return;

    function openModal(type) {
      if (!titleEl || !bodyEl) return;
      const policy = CONFIG.policy || {};
      const url = type === 'privacy' ? policy.privacyUrl : policy.termsUrl;
      const titleKey = type === 'privacy' ? 'modal.privacyTitle' : 'modal.termsTitle';
      titleEl.textContent = t(titleKey);
      if (!url) {
        bodyEl.textContent = t('msg.contentMissing');
        overlay.classList.add('active');
        return;
      }
      bodyEl.innerHTML = '<div class="policy-loading">' + t('msg.loading') + '</div>';
      overlay.classList.add('active');

      fetch(url)
        .then((res) => res.text())
        .then((text) => {
          bodyEl.textContent = text;
        })
        .catch(() => {
          bodyEl.textContent = t('msg.policyLoadFailed');
        });
    }

    function closeModal() {
      overlay.classList.remove('active');
    }

    document.querySelectorAll('.policy-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const type = link.getAttribute('data-policy') || 'terms';
        openModal(type);
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('active')) closeModal();
    });
  }

  
  function initClearButtons() {
    document.querySelectorAll('.input-clear-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const input = document.getElementById(targetId);
        if (!input) return;
        input.value = '';
        btn.classList.remove('visible');
        showError(targetId, '');
        input.focus();
        input.dispatchEvent(new Event('input'));
      });
    });

    document.querySelectorAll('.field-input').forEach((input) => {
      const updateClear = () => {
        const wrapper = input.closest('.input-with-clear');
        if (!wrapper) return;
        const clearBtn = wrapper.querySelector('.input-clear-btn');
        if (!clearBtn) return;
        if (input.value.length > 0) clearBtn.classList.add('visible');
        else clearBtn.classList.remove('visible');
      };
      input.addEventListener('input', updateClear);
      input.addEventListener('blur', updateClear);
    });
  }

  
  function initPasswordStrength() {
    const passwordInput = document.getElementById('su-password');
    const bars = document.querySelectorAll('#passwordStrength .strength-bar');
    const textEl = document.getElementById('strengthText');
    if (!passwordInput || bars.length === 0) return;

    passwordInput.addEventListener('input', () => {
      const result = Validators.passwordStrength(passwordInput.value);
      bars.forEach((bar, i) => {
        bar.classList.remove('active-weak', 'active-medium', 'active-strong');
        if (i < result.level) {
          if (result.level === 1) bar.classList.add('active-weak');
          else if (result.level === 2) bar.classList.add('active-medium');
          else bar.classList.add('active-strong');
        }
      });
      if (textEl) {
        textEl.className = 'strength-text';
        if (passwordInput.value.length === 0) {
          textEl.textContent = '';
        } else {
          textEl.textContent = t('msg.strengthPrefix') + result.label;
          if (result.level === 1) textEl.classList.add('weak');
          else if (result.level === 2) textEl.classList.add('medium');
          else if (result.level === 3) textEl.classList.add('strong');
        }
      }
    });
  }

  
  function validateLogin() {
    let valid = true;
    const account = document.getElementById('ss-account');
    const password = document.getElementById('ss-password');
    const agree = document.getElementById('agreeLogin');

    const accountVal = account ? account.value.trim() : '';
    const passwordVal = password ? password.value : '';

    if (!accountVal) {
      showError('ss-account', t('msg.accountRequired'));
      valid = false;
    } else if (!Validators.isAccount(accountVal)) {
      showError('ss-account', t('msg.accountTooShort'));
      valid = false;
    } else {
      showError('ss-account', '');
    }

    if (!passwordVal) {
      showError('ss-password', t('msg.passwordRequired'));
      valid = false;
    } else if (passwordVal.length < 6) {
      showError('ss-password', t('msg.passwordTooShort'));
      valid = false;
    } else if (!Validators.hasLetter(passwordVal) || !Validators.hasDigit(passwordVal)) {
      showError('ss-password', t('msg.passwordRule'));
      valid = false;
    } else {
      showError('ss-password', '');
    }

    if (agree && !agree.checked) {
      const agreeError = document.getElementById('error-agree-login');
      if (agreeError) {
        agreeError.textContent = t('msg.agreeRequired');
        agreeError.classList.add('visible');
      }
      valid = false;
    } else {
      const agreeError = document.getElementById('error-agree-login');
      if (agreeError) {
        agreeError.textContent = '';
        agreeError.classList.remove('visible');
      }
    }

    return valid;
  }

  // 防重复提交锁：连点/回车重复触发时忽略
  const submitLock = { login: false, signup: false };

  async function submitLogin() {
    if (submitLock.login) return;
    if (!validateLogin()) return;
    submitLock.login = true;
    const accountEl = document.getElementById('ss-account');
    const passwordEl = document.getElementById('ss-password');
    const rememberCheckbox = document.getElementById('rememberMe');
    const rawAccount = accountEl ? accountEl.value.trim() : '';
    const rawPassword = passwordEl ? passwordEl.value : '';
    const remember = rememberCheckbox ? rememberCheckbox.checked : false;

    const username = window.Utils ? window.Utils.sanitizeInput(rawAccount) : rawAccount;

    // 白名单校验：仅允许指定账号登录（演示环境）
    const authWhite = CONFIG.auth || {};
    const allowedAccount = authWhite.adminAccount || 'admin';
    const allowedPassword = authWhite.adminDemoPassword || 'admin123';
    if (String(username || '').toLowerCase() !== String(allowedAccount).toLowerCase() || rawPassword !== allowedPassword) {
      submitLock.login = false;
      if (window.LoadingManager) window.LoadingManager.hide();
      showFormAlert('loginAlert', currentLang === 'en' ? 'Incorrect account or password' : '账号或密码错误');
      return;
    }

    // demoMode=true（接口留空）时本地模拟；false 时按真实错误提示
    const demoMode = isDemoMode();

    hideFormAlert('loginAlert');
    if (window.LoadingManager) window.LoadingManager.show(t('msg.loginLoading'));

    try {
      // TODO(接口) 前端随机盐哈希：登录需上传 salt 供后端重算；或改为后端负责哈希
      let passwordHash = '';
      let passwordSalt = '';
      if (window.Utils && window.Utils.hashPassword) {
        const result = await window.Utils.hashPassword(rawPassword);
        passwordHash = result.hash;
        passwordSalt = result.salt;
      }

      let apiResult = null;
      let apiError = null;
      if (window.AuthApi) {
        try {
          apiResult = await window.AuthApi.login({
            account: username,
            password: passwordHash,
            salt: passwordSalt,
            remember: remember,
            captchaId: '',      // TODO(接口) 图形验证码（接口留空）
            captchaCode: '',
          });
        } catch (e) {
          apiError = e;
        }
      }

      if (apiResult) {
        // 已接入后端：登录成功，保存 token / 刷新 token / 用户信息
        if (apiResult.token && window.TokenManager) {
          const expireIn = apiResult.expireIn || (remember ? 604800 : 7200); // 记住我 7 天，否则 2 小时
          window.TokenManager.setToken(apiResult.token, expireIn);
          if (apiResult.refreshToken) window.TokenManager.setRefreshToken(apiResult.refreshToken);
        }
        const user = apiResult.user || {};
        if (window.TokenManager) window.TokenManager.setUserInfo(user);

        SafeStorage.set(STORAGE_KEYS.LOGGED_IN_USER, user.account || username);
        SafeStorage.set(STORAGE_KEYS.LOGIN_TIME, Date.now().toString());
        // 等级/成长值来自后端响应，前端清洗防篡改；权限最终以后端为准
        SafeStorage.set(STORAGE_KEYS.USER_LEVEL, String(clampLevel(user.level)));
        SafeStorage.set(STORAGE_KEYS.USER_POINTS, String(Math.max(0, parseInt(user.points, 10) || 0)));
      } else if (apiError && !demoMode) {
        // 已接入后端：登录失败按真实错误提示（如"账号或密码错误"），不做本地兜底
        if (window.LoadingManager) window.LoadingManager.hide();
        showFormAlert('loginAlert', (apiError && apiError.message) || t('msg.loginFailedDefault'));
        submitLock.login = false;
        return;
      } else {
        // 演示模式 / 接口留空：本地模拟登录成功（仅前端演示，勿用于生产）
        if (CONFIG.debug) console.warn('[submitLogin] 接口未接入，演示模式模拟登录成功', apiError && apiError.message);
        const authCfg = CONFIG.auth || {};
        SafeStorage.set(STORAGE_KEYS.LOGGED_IN_USER, username);
        SafeStorage.set(STORAGE_KEYS.LOGIN_TIME, Date.now().toString());
        if (authCfg.adminAccount && username === authCfg.adminAccount) {
          // 演示管理员账号：校验演示密码（真实环境由后端校验并返回等级）
          if (authCfg.adminDemoPassword && rawPassword !== authCfg.adminDemoPassword) {
            if (window.LoadingManager) window.LoadingManager.hide();
            showFormAlert('loginAlert', t('msg.loginFailedCheck'));
            submitLock.login = false;
            return;
          }
          SafeStorage.set(STORAGE_KEYS.USER_LEVEL, String(clampLevel(authCfg.adminLevel)));
          SafeStorage.set(STORAGE_KEYS.USER_POINTS, '9999');
        } else {
          SafeStorage.set(STORAGE_KEYS.USER_LEVEL, String(DEFAULT_USER_LEVEL));
          SafeStorage.set(STORAGE_KEYS.USER_POINTS, '60');
        }
      }

      if (window.RememberMe) {
        window.RememberMe.set(username, remember);
      }
      if (window.FormDraftManager) {
        window.FormDraftManager.clear('login');
      }

      if (window.LoadingManager) window.LoadingManager.hide();

      // 登录成功：直接跳转控制台（不显示成功提示）
      window.location.href = 'workbench.html';
      submitLock.login = false;
    } catch (e) {
      submitLock.login = false;
      if (window.LoadingManager) window.LoadingManager.hide();
      if (window.ErrorBoundary) {
        window.ErrorBoundary.showError(t('msg.loginFailedRetry'));
      }
      console.error('[submitLogin] 登录异常:', e);
    }
  }

  
  function validateSignup() {
    let valid = true;
    const account = document.getElementById('su-account');
    const email = document.getElementById('su-email');
    const code = document.getElementById('su-code');
    const password = document.getElementById('su-password');
    const confirm = document.getElementById('su-confirm');
    const agree = document.getElementById('agreeSignup');

    const accountVal = account ? account.value.trim() : '';
    const emailVal = email ? email.value.trim() : '';
    const codeVal = code ? code.value.trim() : '';
    const passwordVal = password ? password.value : '';
    const confirmVal = confirm ? confirm.value : '';

    if (!accountVal) {
      showError('su-account', t('msg.accountRequired'));
      valid = false;
    } else if (!Validators.isAccount(accountVal)) {
      showError('su-account', t('msg.accountTooShort'));
      valid = false;
    } else {
      showError('su-account', '');
    }

    if (!emailVal) {
      showError('su-email', t('msg.emailRequired'));
      valid = false;
    } else if (!Validators.isEmail(emailVal)) {
      showError('su-email', t('msg.emailInvalid'));
      valid = false;
    } else {
      showError('su-email', '');
    }

    // 邮箱验证码：注册接口必须携带，由后端校验有效性
    if (!codeVal) {
      showError('su-code', t('msg.codeRequired'));
      valid = false;
    } else if (!/^\d{6}$/.test(codeVal)) {
      showError('su-code', t('msg.codeInvalid'));
      valid = false;
    } else {
      showError('su-code', '');
    }

    if (!passwordVal) {
      showError('su-password', t('msg.passwordRequired'));
      valid = false;
    } else if (passwordVal.length < 6) {
      showError('su-password', t('msg.passwordTooShort'));
      valid = false;
    } else if (!Validators.hasLetter(passwordVal) || !Validators.hasDigit(passwordVal)) {
      showError('su-password', t('msg.passwordRule'));
      valid = false;
    } else {
      showError('su-password', '');
    }

    if (!confirmVal) {
      showError('su-confirm', t('msg.confirmRequired'));
      valid = false;
    } else if (confirmVal !== passwordVal) {
      showError('su-confirm', t('msg.confirmMismatch'));
      valid = false;
    } else {
      showError('su-confirm', '');
    }

    if (agree && !agree.checked) {
      const agreeError = document.getElementById('error-agree-signup');
      if (agreeError) {
        agreeError.textContent = t('msg.agreeRequired');
        agreeError.classList.add('visible');
      }
      valid = false;
    } else {
      const agreeError = document.getElementById('error-agree-signup');
      if (agreeError) {
        agreeError.textContent = '';
        agreeError.classList.remove('visible');
      }
    }

    return valid;
  }

  async function submitSignup() {
    if (submitLock.signup) return;
    if (!validateSignup()) return;
    submitLock.signup = true;
    const accountEl = document.getElementById('su-account');
    const emailEl = document.getElementById('su-email');
    const passwordEl = document.getElementById('su-password');
    const codeEl = document.getElementById('su-code');
    const rawAccount = accountEl ? accountEl.value.trim() : '';
    const rawEmail = emailEl ? emailEl.value.trim() : '';
    const rawPassword = passwordEl ? passwordEl.value : '';
    const code = codeEl ? codeEl.value.trim() : '';

    const username = window.Utils ? window.Utils.sanitizeInput(rawAccount) : rawAccount;
    const email = window.Utils ? window.Utils.sanitizeInput(rawEmail) : rawEmail;

    // demoMode=true（接口留空）时本地模拟；false 时按真实错误提示
    const demoMode = isDemoMode();

    hideFormAlert('signupAlert');
    if (window.LoadingManager) window.LoadingManager.show(t('msg.registerLoading'));

    try {
      let passwordHash = '';
      let passwordSalt = '';
      if (window.Utils && window.Utils.hashPassword) {
        const result = await window.Utils.hashPassword(rawPassword);
        passwordHash = result.hash;
        passwordSalt = result.salt;
      }

      let apiResult = null;
      let apiError = null;
      if (window.AuthApi) {
        try {
          // 注册需同时提交邮箱验证码，后端校验
          apiResult = await window.AuthApi.register({
            account: username,
            email: email,
            code: code,
            password: passwordHash,
            salt: passwordSalt,
          });
        } catch (e) {
          apiError = e;
        }
      }

      if (apiError && !demoMode) {
        // 已接入后端：注册失败按真实错误提示（如"账号已存在"、"验证码错误"）
        if (window.LoadingManager) window.LoadingManager.hide();
        showFormAlert('signupAlert', (apiError && apiError.message) || t('msg.registerFailedDefault'));
        submitLock.signup = false;
        return;
      }
      // 演示模式：本地模拟注册成功
      if (CONFIG.debug) console.warn('[submitSignup] 接口未接入，演示模式模拟注册成功', apiError && apiError.message);

      if (window.FormDraftManager) {
        window.FormDraftManager.clear('signup');
      }

      if (window.LoadingManager) window.LoadingManager.hide();

      const signupBtn = document.getElementById('btnSignupSubmit');
      if (signupBtn) {
        const span = signupBtn.querySelector('span');
        const originalText = span ? span.textContent : signupBtn.textContent;
        setBtnText(signupBtn, t('msg.registerSuccess'));
        setTimeout(() => {
          setBtnText(signupBtn, originalText);
          switchForm(false);
        }, 1200);
      }
      submitLock.signup = false;
    } catch (e) {
      submitLock.signup = false;
      if (window.LoadingManager) window.LoadingManager.hide();
      if (window.ErrorBoundary) {
        window.ErrorBoundary.showError(t('msg.registerFailedRetry'));
      }
      console.error('[submitSignup] 注册异常:', e);
    }
  }

  
  function initRealtimeValidation() {
    const loginAccount = document.getElementById('ss-account');
    const loginPassword = document.getElementById('ss-password');
    if (loginAccount) {
      loginAccount.addEventListener('blur', () => {
        if (loginAccount.value.trim() && !Validators.isAccount(loginAccount.value.trim())) {
          showError('ss-account', t('msg.accountTooShort'));
        } else {
          showError('ss-account', '');
        }
      });
    }
    if (loginPassword) {
      loginPassword.addEventListener('blur', () => {
        if (loginPassword.value && loginPassword.value.length < 6) {
          showError('ss-password', t('msg.passwordTooShort'));
        } else if (loginPassword.value && (!Validators.hasLetter(loginPassword.value) || !Validators.hasDigit(loginPassword.value))) {
          showError('ss-password', t('msg.passwordRule'));
        } else {
          showError('ss-password', '');
        }
      });
    }

    const suAccount = document.getElementById('su-account');
    const suEmail = document.getElementById('su-email');
    const suPassword = document.getElementById('su-password');
    const suConfirm = document.getElementById('su-confirm');

    if (suAccount) {
      suAccount.addEventListener('blur', () => {
        if (suAccount.value.trim() && !Validators.isAccount(suAccount.value.trim())) {
          showError('su-account', t('msg.accountTooShort'));
        } else {
          showError('su-account', '');
        }
      });
    }
    if (suEmail) {
      suEmail.addEventListener('blur', () => {
        if (suEmail.value.trim() && !Validators.isEmail(suEmail.value.trim())) {
          showError('su-email', t('msg.emailInvalid'));
        } else {
          showError('su-email', '');
        }
      });
    }
    if (suConfirm && suPassword) {
      suConfirm.addEventListener('input', () => {
        if (suConfirm.value && suConfirm.value !== suPassword.value) {
          showError('su-confirm', t('msg.confirmMismatch'));
        } else {
          showError('su-confirm', '');
        }
      });
    }
  }

  function initRememberMe() {
    if (!window.RememberMe) return;
    const saved = window.RememberMe.get();
    const accountInput = document.getElementById('ss-account');
    const rememberCheckbox = document.getElementById('rememberMe');
    if (saved && typeof saved.account === 'string' && saved.account && accountInput) {
      accountInput.value = saved.account;
      if (rememberCheckbox) rememberCheckbox.checked = true;
    }
  }

  function initFormAutoSave() {
    if (!window.FormDraftManager || !window.Utils) return;
    const debouncedSave = window.Utils.debounce((formId, data) => {
      window.FormDraftManager.save(formId, data);
    }, 500);

    // 安全考虑：密码不写草稿（localStorage 明文风险）
    const loginFields = ['ss-account'];
    loginFields.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => {
          const data = {};
          loginFields.forEach((fid) => {
            const f = document.getElementById(fid);
            if (f) data[fid] = f.value;
          });
          debouncedSave('login', data);
        });
      }
    });

    const signupFields = ['su-account', 'su-email'];
    signupFields.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', () => {
          const data = {};
          signupFields.forEach((fid) => {
            const f = document.getElementById(fid);
            if (f) data[fid] = f.value;
          });
          debouncedSave('signup', data);
        });
      }
    });
  }

  // 恢复表单草稿（仅回填非敏感字段；密码不参与草稿）
  function initFormDraftRestore() {
    if (!window.FormDraftManager) return;
    const fillFields = (formId, fields) => {
      const draft = window.FormDraftManager.load(formId);
      if (!draft || typeof draft !== 'object') return;
      fields.forEach((id) => {
        const el = document.getElementById(id);
        if (el && draft[id] !== undefined && draft[id] !== null) el.value = String(draft[id]);
      });
    };
    fillFields('login', ['ss-account']);
    fillFields('signup', ['su-account', 'su-email']);
  }

  function bindInteractions() {
    document.querySelectorAll('.toggle-eye').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wrapper = btn.closest('.input-with-toggle');
        if (!wrapper) return;
        const input = wrapper.querySelector('input');
        if (!input) return;
        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
        btn.classList.toggle('show-password', isPassword);
        gsap.fromTo(btn,
          { scale: 0.85, rotation: isPassword ? -15 : 15 },
          { scale: 1, rotation: 0, duration: 0.25, ease: 'back.out(1.5)' }
        );
      });
    });

    document.querySelectorAll('.agree-checkbox').forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        const errorId = checkbox.id === 'agreeLogin' ? 'error-agree-login' :
                        checkbox.id === 'agreeSignup' ? 'error-agree-signup' : null;
        if (errorId) {
          const agreeError = document.getElementById(errorId);
          if (agreeError && checkbox.checked) {
            agreeError.textContent = '';
            agreeError.classList.remove('visible');
          }
        }
        const customBox = checkbox.closest('.checkbox-wrapper')?.querySelector('.checkbox-custom');
        if (customBox) {
          gsap.fromTo(customBox,
            { scale: checkbox.checked ? 1.3 : 0.7 },
            { scale: 1, duration: 0.3, ease: 'back.out(2)' }
          );
        }
      });
    });

    document.querySelectorAll('.agree-row').forEach((row) => {
      row.addEventListener('mouseenter', () => {
        gsap.to(row, { x: 3, duration: 0.2, ease: 'power2.out' });
      });
      row.addEventListener('mouseleave', () => {
        gsap.to(row, { x: 0, duration: 0.2, ease: 'power2.out' });
      });
    });

    const btnSignin = document.getElementById('btnSignin');
    if (btnSignin) {
      btnSignin.addEventListener('mouseenter', () => gsap.to(btnSignin, { scale: 1.015, duration: 0.2, ease: 'power2.out' }));
      btnSignin.addEventListener('mouseleave', () => gsap.to(btnSignin, { scale: 1, duration: 0.2, ease: 'power2.out' }));
      btnSignin.addEventListener('click', (e) => {
        e.preventDefault();
        submitLogin();
      });
    }

    const btnSignupSubmit = document.getElementById('btnSignupSubmit');
    if (btnSignupSubmit) {
      btnSignupSubmit.addEventListener('mouseenter', () => gsap.to(btnSignupSubmit, { scale: 1.015, duration: 0.2, ease: 'power2.out' }));
      btnSignupSubmit.addEventListener('mouseleave', () => gsap.to(btnSignupSubmit, { scale: 1, duration: 0.2, ease: 'power2.out' }));
      btnSignupSubmit.addEventListener('click', (e) => {
        e.preventDefault();
        submitSignup();
      });
    }

    const linkToSignup = document.getElementById('linkToSignup');
    if (linkToSignup) {
      linkToSignup.addEventListener('click', (e) => {
        e.preventDefault();
        switchForm(true);
      });
    }

    const linkToLogin = document.getElementById('linkToLogin');
    if (linkToLogin) {
      linkToLogin.addEventListener('click', (e) => {
        e.preventDefault();
        switchForm(false);
      });
    }

    document.getElementById('signinForm')?.addEventListener('keydown', (e) => {
      // 中文输入法组词回车不触发提交
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        submitLogin();
      }
    });
    document.getElementById('signupForm')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        submitSignup();
      }
    });
  }

  // 本地存储键：统一取 config.storageKeys，防各文件散写魔法字符串
  const SK = CONFIG.storageKeys || {};
  const STORAGE_KEYS = Object.freeze({
    LOGGED_IN_USER: SK.loggedInUser || 'loggedInUser',
    LOGIN_TIME: SK.loginTime || 'loginTime',
    USER_LEVEL: SK.userLevel || 'userLevel',
    USER_POINTS: SK.userPoints || 'userPoints',
  });

  // 默认用户等级
  const DEFAULT_USER_LEVEL = 1;

  // 等级清洗：只接受 1~99 整数，防止被篡改的数据造成越权显示
  function clampLevel(level) {
    const n = parseInt(level, 10);
    if (isNaN(n)) return DEFAULT_USER_LEVEL;
    return Math.max(1, Math.min(99, n));
  }

  // localStorage 安全读写
  const SafeStorage = {
    get(key, defaultValue = null) {
      try {
        const val = localStorage.getItem(key);
        return val === null ? defaultValue : val;
      } catch (e) {
        console.warn('[SafeStorage] 读取失败:', key, e);
        return defaultValue;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
        return true;
      } catch (e) {
        console.warn('[SafeStorage] 写入失败:', key, e);
        return false;
      }
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
        return true;
      } catch (e) {
        console.warn('[SafeStorage] 删除失败:', key, e);
        return false;
      }
    },
  };

  // 登录态管理（等级/用户名/登录判断）
  const AuthManager = {
    
    // 当前用户等级（清洗后）
    getLevel() {
      const raw = SafeStorage.get(STORAGE_KEYS.USER_LEVEL, String(DEFAULT_USER_LEVEL));
      return clampLevel(raw);
    },

    // 成长值（用于等级进度展示）
    getPoints() {
      const n = parseInt(SafeStorage.get(STORAGE_KEYS.USER_POINTS, '0'), 10);
      return isNaN(n) ? 0 : Math.max(0, n);
    },

    setPoints(points) {
      const n = parseInt(points, 10);
      if (!isNaN(n) && n >= 0) SafeStorage.set(STORAGE_KEYS.USER_POINTS, String(n));
    },

    
    // 设置用户等级（清洗后写入）
    setLevel(level) {
      SafeStorage.set(STORAGE_KEYS.USER_LEVEL, String(clampLevel(level)));
    },

    
    // 等级是否满足要求
    hasPermission(requiredLevel) {
      const req = parseInt(requiredLevel, 10);
      const minReq = isNaN(req) ? DEFAULT_USER_LEVEL : req;
      return this.getLevel() >= minReq;
    },

    
    // 当前用户名
    getUsername() {
      return SafeStorage.get(STORAGE_KEYS.LOGGED_IN_USER, '') || '';
    },

    
    // 是否已登录（本地态）
    isLoggedIn() {
      return !!this.getUsername();
    },

    
    // 清空本地登录态
    clearAll() {
      SafeStorage.remove(STORAGE_KEYS.LOGGED_IN_USER);
      SafeStorage.remove(STORAGE_KEYS.LOGIN_TIME);
      SafeStorage.remove(STORAGE_KEYS.USER_LEVEL);
    },
  };

  
  // 导出供其他页面（如 dashboard）使用
  window.AuthManager = AuthManager;
  window.SafeStorage = SafeStorage;

  function boot() {
    if (window.ErrorBoundary) window.ErrorBoundary.init();
    injectTheme();
    applyI18n();

    const isLogin = !!document.getElementById('signinCard');

    if (isLogin) {
      // 已登录则直接进入控制台
      if (window.RouteGuard) window.RouteGuard.requireGuest();

      startHeadlineCarousel();
      startBgGlowCarousel();
      playEntrance();
      bindInteractions();
      initVerifyCode();
      initForgotPassword();
      initPolicyModal();
      initClearButtons();
      initPasswordStrength();
      initRealtimeValidation();
      initRememberMe();
      initFormDraftRestore();
      initFormAutoSave();

      setTimeout(() => {
        const firstInput = document.querySelector('#slideLogin .field-input');
        if (firstInput) firstInput.focus();
      }, 800);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();


