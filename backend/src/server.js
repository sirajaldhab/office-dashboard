import app from './app.js';
import usersRouter from './routes/users.js';
import materialsRouter from './routes/materials.js';
import { startBackupScheduler } from './scheduler/backupScheduler.js';

// Enable auth bypass by default in non-production to facilitate local testing
if (String(process.env.NODE_ENV||'').toLowerCase() !== 'production' && !('DISABLE_AUTH' in process.env)){
  process.env.DISABLE_AUTH = 'true';
}

const PORT = process.env.PORT || 3000;
app.use('/api/materials', materialsRouter);
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  try{ startBackupScheduler() }catch{}
});
