import React from 'react'
import useAuth from '../store/auth'

export default function MyAccount(){
  const { user, logout } = useAuth()
  if (!user) return (
    <div className="max-w-md mx-auto card">
      <h1 className="text-xl font-semibold mb-2">My Account</h1>
      <div className="text-sm text-slate-500">You are not logged in.</div>
    </div>
  )

  return (
    <div className="max-w-md mx-auto card">
      <h1 className="text-xl font-semibold mb-4">My Account</h1>
      <div className="space-y-4">
        <div>
          <div className="label">User Name</div>
          <div className="input bg-transparent border-none p-0">{user.name || '-'}</div>
        </div>
        <div>
          <div className="label">Email ID</div>
          <div className="input bg-transparent border-none p-0">{user.email || '-'}</div>
        </div>
        <div>
          <div className="label">User Role</div>
          <div className="input bg-transparent border-none p-0 capitalize">{(user.role||'').toLowerCase()}</div>
        </div>
      </div>
      <div className="mt-6">
        <button className="btn w-full" onClick={logout}>Logout</button>
      </div>
    </div>
  )
}
