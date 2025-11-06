import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { loadDB, saveDB } from './persist.js';

export const ROLES = {
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  ACCOUNTANT: 'ACCOUNTANT',
  EMPLOYEE: 'EMPLOYEE',
  GM: 'GM',
  SUPER_ADMIN: 'SUPER_ADMIN'
};

const adminId = uuid();
const adminPassword = bcrypt.hashSync('admin123', 10);
const sirajId = uuid();
const sirajPassword = bcrypt.hashSync('siraj123', 10);
const defaults = {
  users: [
    { id: adminId, name: 'Admin', email: 'admin@company.com', role: ROLES.ADMIN, active: true, approved: true, password: adminPassword },
    { id: sirajId, name: 'Siraj', email: 'sirajaldhab@gmail.com', role: ROLES.ADMIN, active: true, approved: true, password: sirajPassword }
  ],
  accountRequests: [],
  projects: [],
  expenses: [],
  incomes: [],
  activity: [],
  documents: {},
  appControl: {
    roles: { ADMIN:true, GM:true, ACCOUNTANT:true, MANAGER:true, EMPLOYEE:true },
    serverStatus: 'up',
    supportPhone: '+971 502998275',
    supportWhatsApp: '+971 502998275'
  },
  otp: [], // { email, hash, exp, purpose, attempts }
  refreshTokens: [] // { token, userId, exp }
};

export const db = loadDB(defaults);

export function logActivity(userId, action, meta = {}) {
  db.activity.push({ id: uuid(), userId, action, meta, ts: Date.now() });
  saveDB(db);
}

export function findUserByEmail(email) {
  const e = String(email||'').toLowerCase().trim();
  return db.users.find(u => (u.email||'').toLowerCase() === e);
}

export function ensureId() {
  return uuid();
}

export function sanitizeEmail(s){ return String(s||'').trim().toLowerCase() }

// Ensure main owner account exists even if db.json was created before defaults were updated
const ownerEmail = 'sirajaldhab@gmail.com';
if (!findUserByEmail(ownerEmail)) {
  const owner = { id: sirajId, name: 'Siraj', email: ownerEmail, role: ROLES.ADMIN, active: true, approved: true, password: sirajPassword };
  db.users.push(owner);
  saveDB(db);
}
