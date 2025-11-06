import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import MobileDropdownNav from './MobileDropdownNav.jsx';

export default function ResponsiveHeader(){
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('theme') || document.documentElement.getAttribute('data-theme') || 'dark';
    } catch {
      return document.documentElement.getAttribute('data-theme') || 'dark';
    }
  });
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('theme', theme) } catch {}
  }, [theme]);
  const toggleTheme = () => setTheme(t => (t === 'light' ? 'dark' : 'light'));
  return (
    <header className="md:hidden sticky top-0 z-40 bg-slate-900/70 backdrop-blur border-b border-slate-800">
      <div className="container h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <img src="/logo.png" alt="Logo" className="w-7 h-7 rounded" />
          <div className="font-semibold text-slate-100">Office Dashboard</div>
        </Link>
        {/* Mobile controls: theme toggle + dropdown */}
        <div className="flex items-center gap-2">
          <button
            className="inline-grid place-items-center w-10 h-10 rounded-xl bg-white/10 text-slate-100 backdrop-blur hover:bg-white/15 active:scale-[.98] transition"
            onClick={toggleTheme}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            <span aria-hidden>{theme === 'light' ? '🌙' : '☀️'}</span>
          </button>
          <MobileDropdownNav />
        </div>
      </div>
    </header>
  )
}
