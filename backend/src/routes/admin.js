import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db, ensureId, logActivity, findUserByEmail, ROLES } from '../data/store.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { saveDB } from '../data/persist.js';

const router = Router();

router.use(requireAuth);

// List pending account requests
router.get('/pending-approvals', requireRole(ROLES.ADMIN), (req, res) => {
  res.json(db.accountRequests.filter(r => r.status === 'PENDING'));
});

// Approve a pending request and create a user
router.post('/approve-user/:id', requireRole(ROLES.ADMIN), (req, res) => {
  const { id } = req.params;
  const { role, username, password } = req.body || {};
  const r = db.accountRequests.find(x => x.id === id);
  if (!r) return res.status(404).json({ error: 'Not found' });
  if (r.status !== 'PENDING') return res.status(400).json({ error: 'Request not pending' });
  if (findUserByEmail(r.email)) return res.status(409).json({ error: 'Email already exists' });
  const finalRole = role || r.requestedRole || ROLES.EMPLOYEE;
  const finalUsername = username || r.username;
  if (!finalUsername) return res.status(400).json({ error: 'Username required' });
  if (db.users.some(u => String(u.username||'').toLowerCase() === String(finalUsername).toLowerCase())) {
    return res.status(409).json({ error: 'Username already exists' });
  }
  r.status = 'APPROVED';
  const initialPasswordHash = password ? bcrypt.hashSync(String(password), 10) : (r.passwordHash || bcrypt.hashSync('changeme', 10));
  const user = { id: ensureId(), name: r.name, email: r.email, username: finalUsername, role: finalRole, active: true, approved: true, password: initialPasswordHash };
  db.users.push(user);
  logActivity(req.user.id, 'request_approve', { requestId: id, userId: user.id });
  saveDB(db);
  res.json({ ok: true, userId: user.id });
});

router.post('/reject-user/:id', requireRole(ROLES.ADMIN), (req, res) => {
  const { id } = req.params;
  const r = db.accountRequests.find(x => x.id === id);
  if (!r) return res.status(404).json({ error: 'Not found' });
  if (r.status !== 'PENDING') return res.status(400).json({ error: 'Request not pending' });
  r.status = 'REJECTED';
  logActivity(req.user.id, 'request_reject', { requestId: id });
  saveDB(db);
  res.json({ ok: true });
});

export default router;
