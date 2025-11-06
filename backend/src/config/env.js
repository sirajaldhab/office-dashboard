export const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
export const TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN || '8h';
export const REFRESH_TOKEN_EXPIRES_IN_DAYS = Number(process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS || 30);
export const OTP_LOGIN_ENABLED = String(process.env.OTP_LOGIN_ENABLED || 'false').toLowerCase() === 'true';
export const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'dashboard@siraj.com';
export const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || '';

export const SMTP_HOST = process.env.SMTP_HOST || '';
export const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
export const SMTP_SECURE = String(process.env.SMTP_SECURE||'false').toLowerCase()==='true';
export const SMTP_USER = process.env.SMTP_USER || '';
export const SMTP_PASS = process.env.SMTP_PASS || '';
export const SMTP_FROM = process.env.SMTP_FROM || 'no-reply@example.com';
