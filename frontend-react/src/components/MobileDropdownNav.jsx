import React, { useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import useAuth from '../store/auth';
import { canSeeIncome, canSeeProjects, canSeeDocuments, canSeeActivity, canSeeMaterialDelivery, canSeeUsers, isSuperAdmin } from '../utils/rbac';

// Mobile/tablet dropdown navigation with glass overlay panel.
// - Top-right trigger button (3 dots by default)
// - Smooth open/close animation
// - Covers ~60-70% width and 50-70% height
// - Desktop remains unchanged (use parent to hide on md+)
export default function MobileDropdownNav(){
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);

  // Close when clicking outside the panel
  useEffect(() => {
    function onDocClick(e){
      if (!open) return;
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    }
    function onEsc(e){ if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  // Helper: close after navigating
  const linkProps = (to) => ({ to, onClick: () => setOpen(false), className: ({isActive}) => `block w-full text-left px-4 py-3 rounded-lg transition-colors ${isActive ? 'text-amber-400' : 'text-slate-200'} hover:bg-white/5`});

  return (
    <div className="relative">
      {/* Trigger button in top-right corner */}
      <button
        type="button"
        className="inline-grid place-items-center w-10 h-10 rounded-xl bg-white/10 text-slate-100 backdrop-blur hover:bg-white/15 active:scale-[.98] transition md:hidden"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen(v => !v)}
      >
        {/* 3 horizontal lines (hamburger) */}
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {/* Overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm animate-fadeIn md:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Panel */}
      <div
        ref={panelRef}
        className={`fixed right-3 top-16 z-50 w-[65vw] max-w-[380px] h-[60vh] md:hidden rounded-2xl border border-white/10 shadow-2xl overflow-auto
        ${open ? 'pointer-events-auto animate-slideInUp' : 'pointer-events-none opacity-0 translate-y-3'}
        ${'bg-slate-900/70 backdrop-blur'}
        `}
        role="dialog" aria-modal="true" aria-label="Navigation menu"
      >
        <div className="p-4">
          <div className="text-sm uppercase tracking-wide text-slate-300/80 mb-2">Navigation</div>
          <nav className="space-y-1 max-h-full overflow-y-auto pr-1">
            <NavLink {...linkProps('/')} end>🏠 Dashboard</NavLink>
            {canSeeIncome(user) && <NavLink {...linkProps('/income')}>💰 Income</NavLink>}
            <NavLink {...linkProps('/expenses')}>💳 Expenses</NavLink>
            {canSeeProjects(user) && <NavLink {...linkProps('/projects')}>📁 Projects</NavLink>}
            {canSeeMaterialDelivery(user) && <NavLink {...linkProps('/material-delivery')}>🚚 Material Delivery</NavLink>}
            {canSeeDocuments(user) && <NavLink {...linkProps('/documents')}>📄 Documents</NavLink>}
            {canSeeActivity(user) && <NavLink {...linkProps('/activity')}>📝 Activity</NavLink>}
            {canSeeUsers(user) && (
              <NavLink {...linkProps('/admin/users')}>👤 Users</NavLink>
            )}
            <NavLink {...linkProps('/account')}>🧑 My Account</NavLink>
            {isSuperAdmin(user) && <NavLink {...linkProps('/super-admin')}>🛡️ Super Admin</NavLink>}
          </nav>
        </div>
      </div>

      {/* Animations (scoped via utility classes) */}
      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideInUp { from { opacity:0; transform: translateY(12px) } to { opacity:1; transform: translateY(0) } }
        .animate-fadeIn{ animation: fadeIn .2s ease forwards }
        .animate-slideInUp{ animation: slideInUp .25s ease forwards }
      `}</style>
    </div>
  );
}
