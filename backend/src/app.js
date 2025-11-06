import express from 'express';
import cors from 'cors';
// import authRoutes from './routes/auth.js';
import authSimpleRoutes from './routes/authSimple.js';
import userRoutes from './routes/users.js';
import projectRoutes from './routes/projects.js';
import expenseRoutes from './routes/expenses.js';
import incomeRoutes from './routes/income.js';
import activityRoutes from './routes/activity.js';
import documentsRoutes from './routes/documents.js';
import materialsRoutes from './routes/materials.js';
import appControlRoutes from './routes/appControl.js';
import adminRoutes from './routes/admin.js';

const app = express();
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
// Dev-friendly CORS: reflect incoming origin, allow credentials and common headers/methods
const corsOptions = {
  origin: true,
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Replace legacy auth with simple username/password auth
app.use('/api', authSimpleRoutes);
app.use('/api/users', userRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/expense', expenseRoutes);
app.use('/api/income', incomeRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/materials', materialsRoutes);
app.use('/api/app-control', appControlRoutes);
app.use('/api/admin', adminRoutes);

export default app;
