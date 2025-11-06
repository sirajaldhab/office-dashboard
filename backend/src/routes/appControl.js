import { Router } from 'express';
import { db, ROLES } from '../data/store.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { saveDB } from '../data/persist.js';
import { emailBackup } from '../utils/backup.js';

const router = Router();

router.use(requireAuth);

// Public (authed) read of app-control (used to show overlay)
router.get('/', (req, res) => {
  const ac = db.appControl || { roles:{ ADMIN:true, GM:true, ACCOUNTANT:true, MANAGER:true, EMPLOYEE:true }, serverStatus:'up' };
  res.json(ac);
});

// Read role toggles only
router.get('/roles', (req, res) => {
  const roles = (db.appControl && db.appControl.roles) || { ADMIN:true, GM:true, ACCOUNTANT:true, MANAGER:true, EMPLOYEE:true };
  res.json(roles);
});

// Update role toggles (SUPER_ADMIN only)
router.post('/roles', requireRole(ROLES.SUPER_ADMIN), (req, res) => {
  const { roles } = req.body || {};
  if (!db.appControl) db.appControl = { roles:{ ADMIN:true, GM:true, ACCOUNTANT:true, MANAGER:true, EMPLOYEE:true }, serverStatus:'up' };
  if (roles && typeof roles === 'object') {
    db.appControl.roles = { ...db.appControl.roles, ...roles };
  }
  saveDB(db);
  res.json(db.appControl.roles);
});

// Update support and status (optional), SUPER_ADMIN only
router.post('/config', requireRole(ROLES.SUPER_ADMIN), (req, res) => {
  const { supportPhone, supportWhatsApp, serverStatus } = req.body || {};
  if (!db.appControl) db.appControl = { roles:{ ADMIN:true, GM:true, ACCOUNTANT:true, MANAGER:true, EMPLOYEE:true }, serverStatus:'up' };
  if (typeof supportPhone === 'string') db.appControl.supportPhone = supportPhone;
  if (typeof supportWhatsApp === 'string') db.appControl.supportWhatsApp = supportWhatsApp;
  if (serverStatus) db.appControl.serverStatus = serverStatus;
  saveDB(db);
  res.json(db.appControl);
});

// Reset demo/user-entered data (SUPER_ADMIN only). Preserves users, roles, and config.
router.post('/reset-demo', requireRole(ROLES.SUPER_ADMIN), (req, res) => {
  try{
    db.projects = [];
    db.expenses = [];
    db.incomes = [];
    db.materials = {};
    db.documents = {};
    db.accountRequests = [];
    // Optional: clear activity logs related to demo data
    db.activity = [];
    saveDB(db);
    res.json({ ok: true });
  }catch(e){
    res.status(500).json({ error: 'Failed to reset data' });
  }
});

// Backup configuration endpoints
router.get('/backup-config', requireRole(ROLES.SUPER_ADMIN), (req, res) => {
  const backup = db.appControl?.backup || { enabled: false, time: '02:00', emails: [] };
  if (!db.appControl) db.appControl = { roles:{ ADMIN:true, GM:true, ACCOUNTANT:true, MANAGER:true, EMPLOYEE:true }, serverStatus:'up' };
  if (!db.appControl.backup) db.appControl.backup = backup;
  saveDB(db);
  res.json(db.appControl.backup);
});

router.post('/backup-config', requireRole(ROLES.SUPER_ADMIN), (req, res) => {
  const { enabled, time, emails } = req.body || {};
  if (!db.appControl) db.appControl = { roles:{ ADMIN:true, GM:true, ACCOUNTANT:true, MANAGER:true, EMPLOYEE:true }, serverStatus:'up' };
  const b = db.appControl.backup || { enabled: false, time: '02:00', emails: [] };
  if (enabled !== undefined) b.enabled = !!enabled;
  if (typeof time === 'string' && /^\d{2}:\d{2}$/.test(time)) b.time = time;
  if (Array.isArray(emails)) b.emails = emails.map(x=>String(x||'').trim()).filter(Boolean);
  db.appControl.backup = b;
  saveDB(db);
  res.json(b);
});

// Manual backup run
router.post('/backup-run', requireRole(ROLES.SUPER_ADMIN), async (req, res) => {
  try{
    const result = await emailBackup(db, db.appControl?.backup || { emails: [] });
    res.json(result);
  }catch(e){
    res.status(500).json({ error: 'Backup failed' });
  }
});

export default router;
