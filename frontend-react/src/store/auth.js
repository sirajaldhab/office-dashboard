import { create } from 'zustand';
import { AuthAPI } from '../api';

const DISABLE_AUTH = String(import.meta.env.VITE_DISABLE_AUTH ?? 'true').toLowerCase() === 'true';
const DEV_SUPER_ADMIN = {
  id: 'dev-super-admin',
  name: 'Super Admin',
  email: 'dashboard@siraj.com',
  role: 'SUPER_ADMIN',
  username: 'superadmin'
};

const useAuth = create((set, get) => ({
  user: DISABLE_AUTH ? DEV_SUPER_ADMIN : JSON.parse(localStorage.getItem('user') || 'null'),
  token: DISABLE_AUTH ? 'dev-token' : (localStorage.getItem('token') || null),
  setTokenAndUser: (token, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ token, user });
  },
  logout: async () => {
    if (DISABLE_AUTH) return; // no-op while auth is disabled
    try{ await AuthAPI.logout() }catch{}
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    try { sessionStorage.removeItem('token'); sessionStorage.removeItem('user'); } catch {}
    set({ token: null, user: null });
  },
  login: async (identifier, password) => {
    if (DISABLE_AUTH) { set({ user: DEV_SUPER_ADMIN, token: 'dev-token' }); return true; }
    const res = await AuthAPI.login(identifier, password);
    if (res && res.token && res.user) {
      get().setTokenAndUser(res.token, res.user);
      return true;
    }
    return false;
  },
  requestAccount: async (name, email, username, requestedRole, password, otpCode) => {
    if (DISABLE_AUTH) return { ok: true };
    return AuthAPI.requestAccount(name, email, username, requestedRole, password);
  },
  isAuthenticated: () => DISABLE_AUTH ? true : !!get().token,
  authDisabled: DISABLE_AUTH,
}));

export default useAuth;
