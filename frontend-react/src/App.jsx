import React, { useEffect, useState } from 'react';
import { Routes, Route, Link, useNavigate, NavLink, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard.jsx';
import IncomePage from './pages/IncomePage.jsx';
import ExpensesPage from './pages/ExpensesPage.jsx';
import ProjectsPage from './pages/ProjectsPage.jsx';
import DocumentsPage from './pages/DocumentsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import UsersAdminPage from './pages/UsersAdminPage.jsx';
import ActivityPage from './pages/ActivityPage.jsx';
import ProjectsSummary from './pages/ProjectsSummary.jsx';
import ProjectDetails from './pages/ProjectDetails.jsx';
import MaterialDeliveryPage from './pages/MaterialDeliveryPage.jsx';
import ResponsiveHeader from './components/ResponsiveHeader.jsx';
import MobileFooterNav from './components/MobileFooterNav.jsx';
import AppControlOverlay from './components/AppControlOverlay.jsx';
import useAuth from './store/auth.js';
import { canSeeDocuments, canSeeIncome, canSeeProjects, canSeeUsers, canSeeActivity, canSeeMaterialDelivery, isSuperAdmin } from './utils/rbac.js'
import MyAccount from './pages/MyAccount.jsx';
import SuperAdminDashboard from './pages/SuperAdminDashboard.jsx';
import SuperAdminDeleted from './pages/SuperAdminDeleted.jsx';
import SuperAdminEdited from './pages/SuperAdminEdited.jsx';
import SuperAdminAppControl from './pages/SuperAdminAppControl.jsx';
// PWA install temporarily disabled

function Sidebar() {
  const { user } = useAuth();
  return (
    <aside className="sidebar">
      <NavLink to="/" className="brand">
        <img src="/logo.png" alt="Logo" className="h-8 w-8 object-contain rounded-sm" />
        <div className="font-semibold">Office Dashboard</div>
      </NavLink>
      <nav>
        {/* 1. Dashboard */}
        <NavLink to="/" end className={({ isActive }) => '' + (isActive ? 'active ' : '')}>🏠 Dashboard</NavLink>
        {/* 2. Income */}
        {canSeeIncome(user) && (
          <NavLink to="/income" className={({ isActive }) => '' + (isActive ? 'active ' : '')}>💰 Income</NavLink>
        )}
        {/* 3. Expenses */}
        <NavLink to="/expenses" className={({ isActive }) => '' + (isActive ? 'active ' : '')}>💳 Expenses</NavLink>
        {/* 4. Projects */}
        {canSeeProjects(user) && (
          <NavLink to="/projects" className={({ isActive }) => '' + (isActive ? 'active ' : '')}>📁 Projects</NavLink>
        )}
        {/* 5. Material Delivery */}
        {canSeeMaterialDelivery(user) && (
          <NavLink to="/material-delivery" className={({ isActive }) => '' + (isActive ? 'active ' : '')}>🚚 Material Delivery</NavLink>
        )}
        {/* 6. Documents */}
        {canSeeDocuments(user) && (
          <NavLink to="/documents" className={({ isActive }) => '' + (isActive ? 'active ' : '')}>📄 Documents</NavLink>
        )}
        {/* 7. My Account */}
        <NavLink to="/account" className={({ isActive }) => '' + (isActive ? 'active ' : '')}>🧑 My Account</NavLink>
        {/* 8. Users */}
        {canSeeUsers(user) && (
          <NavLink to="/admin/users" className={({ isActive }) => '' + (isActive ? 'active ' : '')}>👤 Users</NavLink>
        )}
        {/* 9. Activity */}
        {canSeeActivity(user) && (
          <NavLink to="/activity" className={({ isActive }) => '' + (isActive ? 'active ' : '')}>📝 Activity</NavLink>
        )}
        {isSuperAdmin(user) && (
          <NavLink to="/super-admin" className={({ isActive }) => '' + (isActive ? 'active ' : '')}>🛡️ Super Admin</NavLink>
        )}
      </nav>
    </aside>
  );
}

export default function App() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => {
    try {
      await logout();
    } catch (e) {
      // Graceful UX if API/state cleanup fails
      // eslint-disable-next-line no-console
      console.error('Logout failed', e);
      try{ alert('Logout failed. Please try again.'); }catch{}
    } finally {
      navigate('/login', { replace: true });
    }
  };
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('theme') || 'dark' } catch { return 'dark' }
  });
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('theme', theme) } catch {}
  }, [theme]);
  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  const authed = !!token;
  if (!authed) {
    return (
      <div className="container py-10">
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </div>
    );
  }
  return (
    <div className="shell">
      {/* Mobile sidebar toggle (CSS-only) */}
      <input id="nav-toggle" type="checkbox" className="nav-toggle" aria-hidden="true" />
      <Sidebar />
      {/* Click overlay to close on mobile/tablet */}
      <label htmlFor="nav-toggle" className="overlay" aria-hidden="true" />
      {/* Close button (shown when menu is open on mobile/tablet) */}
      <label htmlFor="nav-toggle" className="close-btn" aria-hidden="true">✕</label>
      <div className="flex flex-col min-h-screen">
        {/* Mobile-only header */}
        <ResponsiveHeader />
        <div className="topbar hidden md:block">
          <div className="inner">
            <div className="flex items-center gap-2">
              {/* Hamburger button (visible on mobile/tablet) */}
              <label htmlFor="nav-toggle" className="hamburger-btn" title="Open menu" aria-label="Open menu">
                <span aria-hidden>☰</span>
              </label>
              <div className="text-sm text-slate-500">{user?.name || 'User'}</div>
            </div>
            <div className="flex items-center gap-3">
              {/* PWA install button removed */}
              <button
                className="btn-outline rounded-full w-9 h-9 p-0 flex items-center justify-center"
                onClick={toggleTheme}
                title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              >
                <span aria-hidden>
                  {theme === 'light' ? '🌙' : '☀️'}
                </span>
              </button>
              <div className="text-sm text-slate-500">{new Date().toLocaleDateString()}</div>
              <button className="btn btn-outline" onClick={handleLogout}>Logout</button>
            </div>
          </div>
        </div>
        <main className="container py-6 pb-20 md:pb-6">
          <AppControlOverlay />
          <Routes>
            <Route path="/" element={<Dashboard />} />
            {canSeeIncome(user) && <Route path="/income" element={<IncomePage />} />}
            <Route path="/expenses" element={<ExpensesPage />} />
            {canSeeProjects(user) && <Route path="/projects" element={<ProjectsPage />} />}
            {canSeeProjects(user) && <Route path="/projects/summary" element={<ProjectsSummary />} />}
            {canSeeProjects(user) && <Route path="/projects/:id/details" element={<ProjectDetails />} />}
            {canSeeMaterialDelivery(user) && <Route path="/material-delivery" element={<MaterialDeliveryPage />} />}
            {canSeeDocuments(user) && <Route path="/documents" element={<DocumentsPage />} />}
            <Route path="/account" element={<MyAccount />} />
            {canSeeUsers(user) && <Route path="/admin/users" element={<UsersAdminPage />} />}
            {canSeeActivity(user) && <Route path="/activity" element={<ActivityPage />} />}
            {isSuperAdmin(user) && <Route path="/super-admin" element={<SuperAdminDashboard />} />}
            {isSuperAdmin(user) && <Route path="/super-admin/deleted" element={<SuperAdminDeleted />} />}
            {isSuperAdmin(user) && <Route path="/super-admin/edited" element={<SuperAdminEdited />} />}
            {isSuperAdmin(user) && <Route path="/super-admin/app-control" element={<SuperAdminAppControl />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {/* Mobile/tablet bottom nav */}
        <MobileFooterNav />
      </div>
    </div>
  );
}
