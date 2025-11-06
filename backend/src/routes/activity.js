import { Router } from 'express';
import { db, ROLES, ensureId, logActivity } from '../data/store.js';
import { requireAuth } from '../middleware/auth.js';
import { requireAnyRole, requireRole } from '../middleware/rbac.js';

const router = Router();

router.use(requireAuth, requireAnyRole([ROLES.ADMIN, ROLES.GM]));

router.get('/', (req, res) => {
  res.json(db.activity);
});

// Revert an activity (SUPER_ADMIN only)
router.post('/revert/:id', requireRole(ROLES.SUPER_ADMIN), (req, res) => {
  const { id } = req.params;
  const a = db.activity.find(x => x.id === id);
  if (!a) return res.status(404).json({ error: 'Activity not found' });
  const action = String(a.action||'');
  const section = action.split('_')[0];
  const m = a.meta || {};
  function revive(list, snap) {
    if (!snap) return null;
    const idx = list.findIndex(x => x.id === snap.id);
    if (idx === -1) { list.push({ ...snap }); return { type:'create', item: snap }; }
    const before = { ...list[idx] };
    list[idx] = { ...snap };
    return { type:'update', before, after: snap };
  }
  let result = null;
  switch(section){
    case 'project':
      result = revive(db.projects, m.deleted || m.old);
      break;
    case 'expense':
      result = revive(db.expenses, m.deleted || m.old);
      break;
    case 'income':
      result = revive(db.incomes, m.deleted || m.old);
      break;
    case 'user':
      result = revive(db.users, m.deleted || m.old);
      break;
    default:
      return res.status(400).json({ error: 'Unsupported section' });
  }
  if (!result) return res.status(400).json({ error: 'Nothing to revert' });
  logActivity(req.user.id, section + '_revert', { sourceActivity: id, restored: (m.deleted||m.old)||{} });
  res.json({ ok: true, result });
});

export default router;
