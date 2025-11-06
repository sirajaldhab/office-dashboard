import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db, findUserByEmail, ensureId, logActivity, ROLES, sanitizeEmail } from '../data/store.js';
import { signToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { saveDB } from '../data/persist.js';
import { sendMail } from '../utils/mailer.js';
import { OTP_LOGIN_ENABLED, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } from '../config/env.js';

const router = Router();

router.post('/login', (req, res) => {
  const { email, username, password } = req.body || {};
  const identifier = String(username || email || '').trim();
  if (!identifier || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Invalid credentials' });
  }
  const specialEmail = String(SUPER_ADMIN_EMAIL||'').trim().toLowerCase();
  let user = findUserByEmail(identifier) || db.users.find(u => String(u.username||'').toLowerCase() === identifier.toLowerCase());
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = bcrypt.compareSync(password || '', user.password || '');
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

  // Elevate or create SUPER_ADMIN for special email
  if (identifier && String(identifier).toLowerCase() === specialEmail) {
    if (!user) {
      const id = ensureId();
      const newPass = String(SUPER_ADMIN_PASSWORD||password||'changeme');
      user = { id, name: 'Super Admin', email: SUPER_ADMIN_EMAIL, role: ROLES.SUPER_ADMIN, active: true, approved: true, is_approved: true, password: bcrypt.hashSync(newPass,10) };
      db.users.push(user);
    } else if (user.role !== ROLES.SUPER_ADMIN) {
      user.role = ROLES.SUPER_ADMIN;
      // Optionally enforce SUPER_ADMIN_PASSWORD if provided
      if (SUPER_ADMIN_PASSWORD) {
        user.password = bcrypt.hashSync(String(SUPER_ADMIN_PASSWORD),10);
      }
      user.approved = true;
      user.is_approved = true;
    }
    saveDB(db);
  }

  if (!(user.approved || user.is_approved)) return res.status(403).json({ error: 'Awaiting Admin Approval' });
  if (!user.active) return res.status(403).json({ error: 'Account disabled' });
  const token = signToken({ sub: user.id, role: user.role });
  const refresh = signRefreshToken({ sub: user.id, role: user.role });
  // save refresh token (optional tracking)
  db.refreshTokens.push({ token: refresh, userId: user.id, exp: Date.now() + 30*24*60*60*1000 });
  const secure = (process.env.NODE_ENV==='production' || String(process.env.COOKIE_SECURE||'').toLowerCase()==='true') ? '; Secure' : ''
  res.setHeader('Set-Cookie', `refresh=${refresh}; HttpOnly; Path=/; Max-Age=${30*24*60*60}; SameSite=Lax${secure}`);
  logActivity(user.id, 'login', {});
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// Request OTP for login or signup verification
router.post('/request-otp', async (req, res) => {
  if (!OTP_LOGIN_ENABLED) return res.status(404).json({ error: 'OTP login disabled' });
  const rawEmail = sanitizeEmail(req.body?.email||'')
  if(!rawEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rawEmail)) return res.status(400).json({ error:'Invalid email' })
  const purpose = (req.body?.purpose||'login').toUpperCase() // 'LOGIN' | 'SIGNUP'
  // simple rate-limit: max 5 outstanding entries per 15 minutes
  const now = Date.now()
  const recent = db.otp.filter(o=> o.email===rawEmail && (now - (o.created||now)) < 15*60*1000)
  if(recent.length>=5) return res.status(429).json({ error:'Too many requests. Try again later.' })
  const code = String(Math.floor(100000 + Math.random()*900000))
  const hash = bcrypt.hashSync(code, 10)
  const exp = now + 5*60*1000 // 5 minutes
  db.otp.push({ email: rawEmail, hash, exp, purpose, attempts:0, created: now })
  saveDB(db)
  const subj = 'Your One-Time Password'
  const text = `Your OTP is ${code}. It expires in 5 minutes.`
  const html = `<p>Your OTP is <b>${code}</b>. It expires in 5 minutes.</p>`
  try{ await sendMail({ to: rawEmail, subject: subj, text, html }) }catch(e){ return res.status(500).json({ error:'Failed to send email' }) }
  res.json({ ok:true })
})

// Verify OTP and issue tokens
router.post('/verify-otp', (req, res) => {
  if (!OTP_LOGIN_ENABLED) return res.status(404).json({ error: 'OTP login disabled' });
  const rawEmail = sanitizeEmail(req.body?.email||'')
  const code = String(req.body?.code||'')
  if(!rawEmail){ return res.status(400).json({ error:'Missing fields' }) }
  // Dev-only SA bypass: allow specific emails to login without OTP
  const isProd = String(process.env.NODE_ENV||'').toLowerCase()==='production'
  const bypassList = (process.env.DEV_SUPER_ADMIN_EMAILS||'sirajonline@gmail.com,sirajaldhab@gmail.com,sirajonlineae@gmail.com')
    .split(',').map(s=>s.trim().toLowerCase()).filter(Boolean)
  if(!isProd && bypassList.includes(rawEmail)){
    let user = findUserByEmail(rawEmail)
    if(!user){
      const id = ensureId();
      user = { id, name: 'Super Admin', email: rawEmail, role: ROLES.SUPER_ADMIN, active: true, approved: true }
      db.users.push(user)
    } else if (user.role !== ROLES.SUPER_ADMIN){
      user.role = ROLES.SUPER_ADMIN
      user.active = true
      user.approved = true
    }
    saveDB(db)
    const now = Date.now()
    const token = signToken({ sub: user.id, role: user.role })
    const refresh = signRefreshToken({ sub: user.id, role: user.role })
    db.refreshTokens.push({ token: refresh, userId: user.id, exp: now + 30*24*60*60*1000 })
    const secure2 = (process.env.NODE_ENV==='production' || String(process.env.COOKIE_SECURE||'').toLowerCase()==='true') ? '; Secure' : ''
    res.setHeader('Set-Cookie', `refresh=${refresh}; HttpOnly; Path=/; Max-Age=${30*24*60*60}; SameSite=Lax${secure2}`)
    logActivity(user.id, 'login', { devBypass:true })
    return res.json({ token, user: { id:user.id, name:user.name, email:user.email, role:user.role } })
  }
  if(!code){ return res.status(400).json({ error:'Missing fields' }) }
  const now = Date.now()
  const entry = db.otp.slice().reverse().find(o=> o.email===rawEmail && o.exp>=now)
  if(!entry) return res.status(401).json({ error:'OTP expired or not found' })
  if(entry.attempts>=5) return res.status(429).json({ error:'Too many attempts' })
  entry.attempts++
  const ok = bcrypt.compareSync(code, entry.hash)
  if(!ok) return res.status(401).json({ error:'Invalid OTP' })
  // OTP ok -> authenticate user if exists and approved/active
  const specialEmail = 'sirajonlineae@gmail.com'
  let user = findUserByEmail(rawEmail)
  if(!user){ return res.status(404).json({ error:'Account not found' }) }
  if (rawEmail === specialEmail.toLowerCase() && user.role !== ROLES.SUPER_ADMIN){ user.role = ROLES.SUPER_ADMIN; saveDB(db) }
  if (!user.approved) return res.status(403).json({ error: 'Awaiting Admin Approval' });
  if (!user.active) return res.status(403).json({ error: 'Account disabled' });
  const token = signToken({ sub: user.id, role: user.role })
  const refresh = signRefreshToken({ sub: user.id, role: user.role })
  db.refreshTokens.push({ token: refresh, userId: user.id, exp: now + 30*24*60*60*1000 })
  const secure2 = (process.env.NODE_ENV==='production' || String(process.env.COOKIE_SECURE||'').toLowerCase()==='true') ? '; Secure' : ''
  res.setHeader('Set-Cookie', `refresh=${refresh}; HttpOnly; Path=/; Max-Age=${30*24*60*60}; SameSite=Lax${secure2}`)
  logActivity(user.id, 'login', {})
  res.json({ token, user: { id:user.id, name:user.name, email:user.email, role:user.role } })
})

// Refresh access token
router.post('/refresh', (req, res) => {
  const cookie = req.headers.cookie||''
  const m = /(?:^|; )refresh=([^;]+)/.exec(cookie)
  if(!m) return res.status(401).json({ error:'No refresh token' })
  const token = decodeURIComponent(m[1])
  try{
    const decoded = verifyRefreshToken(token)
    const user = db.users.find(u=>u.id===decoded.sub)
    if(!user) return res.status(401).json({ error:'Invalid session' })
    const access = signToken({ sub:user.id, role:user.role })
    return res.json({ token: access, user: { id:user.id, name:user.name, email:user.email, role:user.role } })
  }catch{ return res.status(401).json({ error:'Invalid session' }) }
})

// Logout: invalidate refresh token and clear cookie
router.post('/logout', (req, res) => {
  const cookie = req.headers.cookie||''
  const m = /(?:^|; )refresh=([^;]+)/.exec(cookie)
  if(m){
    const token = decodeURIComponent(m[1])
    // remove from store if tracked
    const idx = db.refreshTokens.findIndex(rt => rt.token === token)
    if(idx !== -1){ db.refreshTokens.splice(idx, 1); saveDB(db) }
  }
  // expire cookie
  const secure = (process.env.NODE_ENV==='production' || String(process.env.COOKIE_SECURE||'').toLowerCase()==='true') ? '; Secure' : ''
  res.setHeader('Set-Cookie', `refresh=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax${secure}`)
  return res.json({ ok:true })
})

router.post('/request-account', (req, res) => {
  const { name, email, username, requestedRole, password, otpCode } = req.body || {};
  if (!name || !email || !requestedRole || !username) return res.status(400).json({ error: 'Missing fields' });
  if (String(username).length < 3) return res.status(400).json({ error: 'Username too short' });
  if (typeof password !== 'string' || password.length < 6) return res.status(400).json({ error: 'Password too short' });
  if (findUserByEmail(email)) return res.status(409).json({ error: 'Email already exists' });
  if (db.users.some(u => String(u.username||'').toLowerCase() === String(username).toLowerCase())) return res.status(409).json({ error: 'Username already exists' });
  // If OTP is enabled, require a valid OTP; otherwise skip
  if (OTP_LOGIN_ENABLED) {
    const rawEmail = sanitizeEmail(email)
    const entry = db.otp.slice().reverse().find(o=> o.email===rawEmail && o.exp>=Date.now())
    if(!entry) return res.status(401).json({ error:'OTP required' })
    if(!otpCode || !bcrypt.compareSync(String(otpCode), entry.hash)) return res.status(401).json({ error:'Invalid OTP' })
  }
  const existingReq = db.accountRequests.find(r => r.email.toLowerCase() === String(email).toLowerCase());
  if (existingReq) {
    existingReq.name = name;
    existingReq.requestedRole = requestedRole;
    existingReq.ts = Date.now();
    existingReq.status = 'PENDING';
    existingReq.username = username;
    existingReq.passwordHash = password ? bcrypt.hashSync(String(password), 10) : existingReq.passwordHash;
    saveDB(db);
    logActivity(null, 'account_request_submit', { requestId: existingReq.id, email });
    return res.json({ ok: true, id: existingReq.id });
  }
  const reqId = ensureId();
  const passwordHash = password ? bcrypt.hashSync(String(password), 10) : undefined;
  db.accountRequests.push({ id: reqId, name, email, username, requestedRole, ts: Date.now(), status: 'PENDING', passwordHash });
  saveDB(db);
  logActivity(null, 'account_request_submit', { requestId: reqId, email });
  res.json({ ok: true, id: reqId });
});

// Alias for /signup
router.post('/signup', (req, res) => {
  return router.handle({ ...req, url: '/request-account', method: 'POST' }, res);
});

export default router;
