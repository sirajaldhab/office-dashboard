import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.resolve(__dirname, '../data/db.json');
const NEW_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'dashboard@siraj.com';
const NEW_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'superadmin321';

if (!fs.existsSync(DB_PATH)) {
  console.error('DB file not found at', DB_PATH);
  process.exit(1);
}

const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8') || '{}');
if (!Array.isArray(db.users)) db.users = [];
if (!Array.isArray(db.refreshTokens)) db.refreshTokens = [];

// Find existing Super Admin by role or by known emails
let user = db.users.find(u => (u.role === 'SUPER_ADMIN'))
  || db.users.find(u => String(u.email||'').toLowerCase() === 'sirajonlineae@gmail.com');

if (!user) {
  console.error('No SUPER_ADMIN user found. Please login once with the configured SUPER_ADMIN_EMAIL to auto-create it, then re-run.');
  process.exit(2);
}

// If email is changing, update it
user.email = NEW_EMAIL;
user.approved = true;
user.is_approved = true;
user.active = true;
user.password = bcrypt.hashSync(String(NEW_PASSWORD), 10);

// Invalidate existing refresh tokens for this user
if (user.id) {
  db.refreshTokens = db.refreshTokens.filter(rt => rt.userId !== user.id);
}

fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
console.log('✅ Super Admin credentials updated successfully');
console.log('Email:', NEW_EMAIL);
