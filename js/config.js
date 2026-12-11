
// 版本: 1.1.0 — 登录 + 控制台（接口留空演示版）
window.CONFIG = {
  // 默认语言
  defaultLang: 'cn',

  // 调试开关：控制演示模式提示等开发日志输出
  debug: true,

  // 本地存储键统一管理（各文件勿再散写魔法字符串）
  storageKeys: {
    loggedInUser: 'loggedInUser',
    loginTime: 'loginTime',
    userLevel: 'userLevel',
    userPoints: 'userPoints',
    authToken: 'auth_token',
    refreshToken: 'refresh_token',
    tokenExpire: 'token_expire',
    userinfo: 'auth_userinfo',
    rememberAccount: 'remember_account',
    formDraft: 'form_draft',
    dashLang: 'dash_lang',
    dashTheme: 'dash_theme',
  },

  // 用户协议/隐私政策文件
  policy: {
    termsUrl: 'assets/policy/terms.txt',
    privacyUrl: 'assets/policy/privacy.txt',
  },

  // 邮箱验证码
  verifyCode: {
    countdown: 60,
  },

  // 会员等级（参考比亚迪：A~I 九级，每级 1~3 小级；A1 最高、I3 最低）
  userLevels: [
    'I3', 'I2', 'I1', 'H3', 'H2', 'H1', 'G3', 'G2', 'G1',
    'F3', 'F2', 'F1', 'E3', 'E2', 'E1', 'D3', 'D2', 'D1',
    'C3', 'C2', 'C1', 'B3', 'B2', 'B1', 'A3', 'A2', 'A1',
  ],

  // 每小级所需成长值
  levelStep: 100,

  // admin 配置：演示账号（真实环境等级必须由后端按 token 返回）
  auth: {
    adminAccount: 'admin',         // 演示管理员账号
    adminDemoPassword: 'admin123', // 仅演示模式生效；生产必须后端校验
    adminLevel: 28,                // 管理员等级（高于最高级 A1=27）
  },

  // 后端接口配置：路径全部留空，接入后端时填写，并把 demoMode 改为 false
  api: {
    baseUrl: '',     // 后端地址，留空 = 未接入（演示模式）
    timeout: 10000,  // 请求超时(ms)
    demoMode: true,  // true=演示兜底；false=按真实错误提示

    // 接口清单：留空 + 备注
    endpoints: {
      login: '',         // POST 登录 {account,password,salt,remember} -> {token,refreshToken,expireIn,user}
      register: '',      // POST 注册 {account,email,code,password,salt}
      logout: '',        // POST 登出
      refresh: '',       // POST 刷新token {refreshToken}
      verifyCode: '',    // POST 发邮箱验证码 {email,type}
      resetPassword: '', // POST 重置密码 {email,code,newPassword,salt}
      userinfo: '',      // GET 当前用户信息
      changePassword: '',// POST 修改密码 {oldPassword,newPassword,salt}
      checkAccount: '',  // POST 账号是否已注册 {account} -> {exists}
      captcha: '',       // GET 图形验证码 -> {captchaId,imageBase64}
      oauth: '',         // POST 第三方登录换登录态 {provider,code}
      oauthUrl: '',      // POST 第三方授权跳转地址 {provider} -> {url}
      smsCode: '',       // POST 短信验证码 {phone,type}
    },
  },

  
  theme: {
    primary: '#4f46e5',
    primaryLight: '#6366f1',
    foreground: '#0a0a0a',
    mutedForeground: '#71717a',
    border: '#e4e4e7',
    background: '#fafafa',
    card: '#ffffff',
    radius: '16px',
    radiusSm: '8px',
  },

  
  headlines: {
    cn: [
      '团队协作，从此更高效。',
      '让创意快速落地生根。',
      '一站式智能工作平台。',
      '连接每一位团队成员。',
    ],
    en: [
      'Where teams ship together.',
      'Build faster, together.',
      'Your all-in-one workspace.',
      'Connect every team member.',
    ],
  },

  
  animation: {
    cardDuration: 0.6,
    googleBtnDelay: 0.3,
    signinBtnDelay: 0.55,
    headlineInterval: 3500,
    headlineFade: 0.6,
  },

  
  sidebar: {
    navItems: [
      { id: 'dashboard', icon: 'dashboard', labelKey: 'nav.dashboard' },
      { id: 'tasks', icon: 'task', labelKey: 'nav.tasks' },
      { id: 'projects', icon: 'folder', labelKey: 'nav.projects' },
      { id: 'calendar', icon: 'calendar', labelKey: 'nav.calendar' },
      { id: 'teams', icon: 'users', labelKey: 'nav.teams' },
      { id: 'analytics', icon: 'analytics', labelKey: 'nav.analytics' },
      { id: 'files', icon: 'file', labelKey: 'nav.files' },
    ],
    bottomItems: [
      { id: 'settings', icon: 'settings', labelKey: 'nav.settings' },
    ],
  },

  
  i18n: {
    cn: {
      'form.title': '欢迎回来',
      'form.subtitle': '登录您的工作区以继续。',
      'form.googlePlaceholder': '第三方登录（占位）',
      'divider.or': '或',
      'field.account': '账号',
      'field.accountPlaceholder': '请输入账号',
      'field.password': '密码',
      'field.passwordPlaceholder': '请输入密码',
      'field.forgot': '忘记密码？',
      'btn.signin': '登 录',
      'footer.noAccount': '还没有账号？',
      'footer.signup': '立即注册',
      'signup.title': '创建账号',
      'signup.subtitle': '填写以下信息完成注册。',
      'signup.email': '邮箱',
      'signup.emailPlaceholder': '请输入邮箱',
      'signup.verifyCode': '验证码',
      'signup.verifyCodePlaceholder': '请输入验证码',
      'signup.getCode': '获取验证码',
      'signup.resendCode': '重新发送',
      'signup.confirmPassword': '确认密码',
      'signup.confirmPasswordPlaceholder': '请再次输入密码',
      'signup.submit': '注 册',
      'signup.hasAccount': '已有账号？',
      'signup.backToLogin': '返回登录',
      'forgot.title': '重置密码',
      'forgot.subtitle': '通过邮箱验证码重置您的密码。',
      'forgot.newPassword': '新密码',
      'forgot.newPasswordPlaceholder': '请输入新密码（至少6位，含字母和数字）',
      'forgot.submit': '确认重置',
      'forgot.resetSuccess': '密码重置成功，请使用新密码登录',
      'agree.prefix': '我已阅读并同意',
      'agree.terms': '《用户协议》',
      'agree.and': '和',
      'agree.privacy': '《隐私政策》',
      'modal.termsTitle': '用户协议',
      'modal.privacyTitle': '隐私政策',
      'nav.brand': '控制台',
      'nav.dashboard': '仪表盘',
      'nav.tasks': '任务',
      'nav.projects': '项目',
      'nav.calendar': '日历',
      'nav.teams': '团队',
      'nav.analytics': '分析',
      'nav.files': '文件',
      'nav.settings': '设置',
      'dash.welcomeBack': '欢迎回来',
      'dash.logout': '退出登录',
      'dash.typeAdmin': '管理员',
      'dash.adminPanel': '管理面板（仅管理员可见）',
      'dash.adminTip': '前端已做等级校验；生产环境后端必须按 token 二次校验',
      'dash.users': '用户管理',
      'dash.permissions': '权限管理',
      'dash.sysSettings': '系统设置',
      'dash.audit': '审计日志',
      'dash.securityNote': '越权防护说明',
      'dash.securityDesc': '等级仅取登录态（不读 URL/表单参数）；前端控制只用于展示，后端必须校验 token 权限，防止水平越权。',
      'dash.demoTip': '演示环境：接口留空，该功能待接入后端',
      'dash.noPermission': '等级不足，无权访问该模块',
      'dash.placeholder': '该模块内容待接入后端接口',
      'dash.more': '更多',
      'dash.searchPlaceholder': '搜索...',
      'dash.expandPanel': '展开菜单',
      'dash.collapsePanel': '收起菜单',
      'dash.langSwitch': '切换语言',
      'dash.switchTheme': '切换主题',
      'msg.weak': '弱',
      'msg.medium': '中',
      'msg.strong': '强',
      'msg.veryStrong': '极强',
      'msg.strengthPrefix': '密码强度：',
      'msg.invalidEmail': '请输入有效的邮箱地址',
      'msg.sending': '发送中...',
      'msg.sendCodeFailed': '验证码发送失败，请重试',
      'msg.accountRequired': '请输入账号',
      'msg.accountTooShort': '账号至少3位',
      'msg.passwordRequired': '请输入密码',
      'msg.passwordTooShort': '密码至少6位',
      'msg.passwordRule': '密码必须包含字母和数字',
      'msg.agreeRequired': '请先阅读并同意用户协议和隐私政策',
      'msg.emailRequired': '请输入邮箱',
      'msg.emailInvalid': '邮箱格式不正确',
      'msg.codeRequired': '请输入邮箱验证码',
      'msg.codeInvalid': '验证码为6位数字',
      'msg.confirmRequired': '请确认密码',
      'msg.confirmMismatch': '两次输入的密码不一致',
      'msg.resetPasswordLoading': '重置中...',
      'msg.registerSuccess': '注册成功！',
      'msg.loginFailedCheck': '账号或密码错误',
      'msg.loginLoading': '登录中...',
      'msg.registerLoading': '注册中...',
      'msg.loginFailedRetry': '登录失败，请重试',
      'msg.registerFailedRetry': '注册失败，请重试',
      'msg.resetFailedRetry': '重置失败，请重试',
      'msg.loginFailedDefault': '登录失败，请检查账号或密码',
      'msg.registerFailedDefault': '注册失败，请重试',
      'msg.contentMissing': '内容暂缺',
      'msg.policyLoadFailed': '加载失败，请稍后重试。',
      'msg.loading': '加载中...',
      'msg.passwordInvalid': '密码无效',
      'msg.codeFormatInvalid': '验证码格式不正确',
      'msg.pageError': '页面发生错误，请刷新重试。',
    },
    en: {
      'form.title': 'Welcome back',
      'form.subtitle': 'Sign in to your workspace to continue.',
      'form.googlePlaceholder': 'Third-party login (placeholder)',
      'divider.or': 'OR',
      'field.account': 'Account',
      'field.accountPlaceholder': 'Enter your account',
      'field.password': 'Password',
      'field.passwordPlaceholder': 'Enter your password',
      'field.forgot': 'Forgot?',
      'btn.signin': 'Sign in',
      'footer.noAccount': 'No account?',
      'footer.signup': 'Sign up',
      'signup.title': 'Create account',
      'signup.subtitle': 'Fill in the info below to sign up.',
      'signup.email': 'Email',
      'signup.emailPlaceholder': 'Enter your email',
      'signup.verifyCode': 'Verify code',
      'signup.verifyCodePlaceholder': 'Enter verify code',
      'signup.getCode': 'Get code',
      'signup.resendCode': 'Resend',
      'signup.confirmPassword': 'Confirm password',
      'signup.confirmPasswordPlaceholder': 'Confirm your password',
      'signup.submit': 'Sign up',
      'signup.hasAccount': 'Already have an account?',
      'signup.backToLogin': 'Back to sign in',
      'forgot.title': 'Reset password',
      'forgot.subtitle': 'Reset your password with an email code.',
      'forgot.newPassword': 'New password',
      'forgot.newPasswordPlaceholder': 'At least 6 chars with letters and digits',
      'forgot.submit': 'Reset password',
      'forgot.resetSuccess': 'Password reset. Sign in with your new password.',
      'agree.prefix': 'I have read and agree to',
      'agree.terms': 'Terms of Service',
      'agree.and': 'and',
      'agree.privacy': 'Privacy Policy',
      'modal.termsTitle': 'Terms of Service',
      'modal.privacyTitle': 'Privacy Policy',
      'nav.brand': 'Dashboard',
      'nav.dashboard': 'Dashboard',
      'nav.tasks': 'Tasks',
      'nav.projects': 'Projects',
      'nav.calendar': 'Calendar',
      'nav.teams': 'Teams',
      'nav.analytics': 'Analytics',
      'nav.files': 'Files',
      'nav.settings': 'Settings',
      'dash.welcomeBack': 'Welcome back',
      'dash.logout': 'Log out',
      'dash.typeAdmin': 'Admin',
      'dash.adminPanel': 'Admin panel (admin only)',
      'dash.adminTip': 'Frontend check only; backend must re-verify via token.',
      'dash.users': 'User management',
      'dash.permissions': 'Permissions',
      'dash.sysSettings': 'System settings',
      'dash.audit': 'Audit log',
      'dash.securityNote': 'Privilege escalation guard',
      'dash.securityDesc': 'Level comes only from login state (never URL/forms). Frontend gating is display-only; backend must verify from token.',
      'dash.demoTip': 'Demo: APIs not connected yet',
      'dash.noPermission': 'Insufficient level to access this module',
      'dash.placeholder': 'Content pending backend APIs',
      'dash.more': 'More',
      'dash.searchPlaceholder': 'Search...',
      'dash.expandPanel': 'Expand menu',
      'dash.collapsePanel': 'Collapse menu',
      'dash.langSwitch': 'Switch language',
      'dash.switchTheme': 'Switch theme',
      'msg.weak': 'Weak',
      'msg.medium': 'Medium',
      'msg.strong': 'Strong',
      'msg.veryStrong': 'Very strong',
      'msg.strengthPrefix': 'Password strength: ',
      'msg.invalidEmail': 'Enter a valid email address',
      'msg.sending': 'Sending...',
      'msg.sendCodeFailed': 'Failed to send code, please retry',
      'msg.accountRequired': 'Enter your account',
      'msg.accountTooShort': 'Account must be at least 3 characters',
      'msg.passwordRequired': 'Enter your password',
      'msg.passwordTooShort': 'Password must be at least 6 characters',
      'msg.passwordRule': 'Password must contain letters and digits',
      'msg.agreeRequired': 'Please read and agree to the terms and privacy policy',
      'msg.emailRequired': 'Enter your email',
      'msg.emailInvalid': 'Invalid email format',
      'msg.codeRequired': 'Enter the email verification code',
      'msg.codeInvalid': 'Code must be 6 digits',
      'msg.confirmRequired': 'Please confirm your password',
      'msg.confirmMismatch': 'Passwords do not match',
      'msg.resetPasswordLoading': 'Resetting...',
      'msg.registerSuccess': 'Registered!',
      'msg.loginFailedCheck': 'Incorrect account or password',
      'msg.loginLoading': 'Signing in...',
      'msg.registerLoading': 'Registering...',
      'msg.loginFailedRetry': 'Login failed, please retry',
      'msg.registerFailedRetry': 'Registration failed, please retry',
      'msg.resetFailedRetry': 'Reset failed, please retry',
      'msg.loginFailedDefault': 'Login failed, check account or password',
      'msg.registerFailedDefault': 'Registration failed, please retry',
      'msg.contentMissing': 'Content unavailable',
      'msg.policyLoadFailed': 'Failed to load, please retry.',
      'msg.loading': 'Loading...',
      'msg.passwordInvalid': 'Invalid password',
      'msg.codeFormatInvalid': 'Invalid code format',
      'msg.pageError': 'Something went wrong, please refresh.',
    },
  },
};
