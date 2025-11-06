export function requireRole(role) {
  const normalize = (r)=>{
    const raw = String(r||'').toUpperCase().replace(/[^A-Z0-9]/g,'')
    if(raw==='GENERALMANAGER' || raw==='GM') return 'GM'
    if(raw==='ACCOUNTANT') return 'ACCOUNTANT'
    if(raw==='MANAGER') return 'MANAGER'
    if(raw==='EMPLOYEE') return 'EMPLOYEE'
    if(raw==='ADMIN') return 'ADMIN'
    if(raw==='SUPERADMIN') return 'SUPER_ADMIN'
    return raw
  }
  const target = normalize(role)
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const current = normalize(req.user.role)
    if (current === 'SUPER_ADMIN') return next();
    if (current !== target) return res.status(403).json({ error: 'Forbidden' });
    next();
  };
}

export function requireAnyRole(roles) {
  const normalize = (r)=>{
    const raw = String(r||'').toUpperCase().replace(/[^A-Z0-9]/g,'')
    if(raw==='GENERALMANAGER' || raw==='GM') return 'GM'
    if(raw==='ACCOUNTANT') return 'ACCOUNTANT'
    if(raw==='MANAGER') return 'MANAGER'
    if(raw==='EMPLOYEE') return 'EMPLOYEE'
    if(raw==='ADMIN') return 'ADMIN'
    if(raw==='SUPERADMIN') return 'SUPER_ADMIN'
    return raw
  }
  const targets = (roles||[]).map(normalize)
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const current = normalize(req.user.role)
    if (current === 'SUPER_ADMIN') return next();
    if (!targets.includes(current)) return res.status(403).json({ error: 'Forbidden' });
    next();
  };
}

export function requireNotRole(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (req.user.role === role) return res.status(403).json({ error: 'Forbidden' });
    next();
  };
}

// Time-based edit/delete permissions
// Returns true if user with given role can edit/delete a record with ownerId at createdTs
export function canEditOrDelete(role, userId, ownerId, createdTs, now = Date.now()){
  const ageMs = Math.max(0, now - (createdTs || 0));
  const oneHour = 60 * 60 * 1000;
  const twelveHours = 12 * oneHour;
  switch(role){
    case 'SUPER_ADMIN':
    case 'ADMIN':
      // No time restriction
      return true;
    case 'GM':
      // Can edit any (deletes gated elsewhere per route permissions)
      return true;
    case 'ACCOUNTANT':
      // Can edit all data (delete restrictions handled elsewhere)
      return true;
    case 'MANAGER':
      // Can edit only their own within 12 hours
      return (userId === ownerId) && ageMs <= twelveHours;
    case 'EMPLOYEE':
      // Can edit only their own within 1 hour
      return (userId === ownerId) && ageMs <= oneHour;
    default:
      return false;
  }
}
