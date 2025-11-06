import React from 'react'
import { NavLink } from 'react-router-dom'
import useAuth from '../store/auth'
import { canSeeProjects } from '../utils/rbac'

// Mobile/tablet-only bottom navigation bar
export default function MobileFooterNav(){
  const { user } = useAuth()
  const linkCls = ({ isActive }) => `flex-1 flex flex-col items-center justify-center gap-1 py-2 text-xs ${isActive ? 'text-amber-400' : 'text-slate-300'}`
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-slate-900/80 backdrop-blur">
      <div className="max-w-screen-md mx-auto grid grid-cols-4">
        <NavLink to="/" end className={linkCls}>
          <span aria-hidden>🏠</span>
          <span>Home</span>
        </NavLink>
        {canSeeProjects(user) && (
          <NavLink to="/projects" className={linkCls}>
            <span aria-hidden>📁</span>
            <span>Projects</span>
          </NavLink>
        )}
        <NavLink to="/expenses" className={linkCls}>
          <span aria-hidden>💳</span>
          <span>Expenses</span>
        </NavLink>
        <NavLink to="/account" className={linkCls}>
          <span aria-hidden>🧑</span>
          <span>Account</span>
        </NavLink>
      </div>
    </nav>
  )
}
