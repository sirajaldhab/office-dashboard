import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db, findUserByEmail, ensureId, logActivity, ROLES } from '../data/store.js';
import { signToken, signRefreshToken } from '../utils/jwt.js';
import { saveDB } from '../data/persist.js';
import { SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } from '../config/env.js';

const router = Router();

// POST /api/login
router.post('/login', (req, res) => {
  const { username, email, password } = req.body || {};
  const identifier = String(username || email || '').trim();
  if (!identifier || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Invalid credentials' });
  }

  const specialEmail = String(SUPER_ADMIN_EMAIL || '').toLowerCase();
  let user = findUserByEmail(identifier) || db.users.find(u => String(u.username||'').toLowerCase() === identifier.toLowerCase());
  // If logging in with SUPER_ADMIN_EMAIL and user does not exist, create it now
  if (!user && identifier.toLowerCase() === specialEmail) {
    const id = ensureId();
    const newPass = String(SUPER_ADMIN_PASSWORD || password || 'changeme');
    user = { id, name: 'Super Admin', email: SUPER_ADMIN_EMAIL, username: 'superadmin', role: ROLES.SUPER_ADMIN, active: true, approved: true, password: bcrypt.hashSync(newPass, 10) };
    db.users.push(user);
    saveDB(db);
  }
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = bcrypt.compareSync(password || '', user.password || '');
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

  // Elevate Super Admin when logging in via special email
  if (identifier.toLowerCase() === specialEmail) {
    if (user.role !== ROLES.SUPER_ADMIN) {
      user.role = ROLES.SUPER_ADMIN;
      if (SUPER_ADMIN_PASSWORD) user.password = bcrypt.hashSync(String(SUPER_ADMIN_PASSWORD), 10);
      saveDB(db);
    }
  }

  if (user.active === false) return res.status(403).json({ error: 'Account disabled' });
  const token = signToken({ sub: user.id, role: user.role });
  const refresh = signRefreshToken({ sub: user.id, role: user.role });
  db.refreshTokens.push({ token: refresh, userId: user.id, exp: Date.now() + 30*24*60*60*1000 });
  const secure = (process.env.NODE_ENV==='production' || String(process.env.COOKIE_SECURE||'').toLowerCase()==='true') ? '; Secure' : ''
  res.setHeader('Set-Cookie', `refresh=${refresh}; HttpOnly; Path=/; Max-Age=${30*24*60*60}; SameSite=Lax${secure}`);
  logActivity(user.id, 'login', {});
  return res.json({ token, user: { id:user.id, name:user.name, email:user.email, role:user.role, username:user.username } });
});

// POST /api/signup
router.post('/signup', (req, res) => {
  const { name, email, username, password, role } = req.body || {};
  if (!name || !email || !username || !password || !role) return res.status(400).json({ error: 'Missing fields' });
  if (String(password).length < 6) return res.status(400).json({ error: 'Password too short' });
  if (String(username).length < 3) return res.status(400).json({ error: 'Username too short' });
  if (String(role).toUpperCase() === 'SUPER_ADMIN') return res.status(400).json({ error: 'Cannot create Super Admin' });
  if (findUserByEmail(email)) return res.status(409).json({ error: 'Email already exists' });
  if (db.users.some(u => String(u.username||'').toLowerCase() === String(username).toLowerCase())) return res.status(409).json({ error: 'Username already exists' });

  const id = ensureId();
  const passwordHash = bcrypt.hashSync(String(password), 10);
  const newUser = { id, name, email, username, role, active: true, approved: true, password: passwordHash };
  db.users.push(newUser);
  saveDB(db);
  logActivity(id, 'signup', { role });
  return res.json({ ok: true, id });
});

// POST /api/logout
router.post('/logout', (req, res) => {
  const cookie = req.headers.cookie||''
  const m = /(?:^|; )refresh=([^;]+)/.exec(cookie)
  if(m){
    const token = decodeURIComponent(m[1])
    const idx = db.refreshTokens.findIndex(rt => rt.token === token)
    if(idx !== -1){ db.refreshTokens.splice(idx, 1); saveDB(db) }
  }
  const secure = (process.env.NODE_ENV==='production' || String(process.env.COOKIE_SECURE||'').toLowerCase()==='true') ? '; Secure' : ''
  res.setHeader('Set-Cookie', `refresh=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax${secure}`)
  return res.json({ ok: true })
});

export default router;
