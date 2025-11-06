import { verifyToken } from '../utils/jwt.js';
import { db } from '../data/store.js';

export function requireAuth(req, res, next) {
  if (String(process.env.DISABLE_AUTH||'').toLowerCase()==='true'){
    req.user = { id: 'dev-super-admin', role: 'SUPER_ADMIN', name: 'Super Admin', email: 'dashboard@siraj.com' };
    return next();
  }
  const h = req.headers.authorization || '';
  let token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) {
    const q = req.query?.token;
    if (q && typeof q === 'string') token = q;
  }
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const decoded = verifyToken(token);
    const user = db.users.find(u => u.id === decoded.sub);
    if (!user || !user.active || !(user.approved || user.is_approved)) return res.status(401).json({ error: 'Unauthorized' });
    req.user = { id: user.id, role: user.role, name: user.name, email: user.email };
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}
