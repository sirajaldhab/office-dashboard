import React, { useEffect, useMemo, useState } from 'react'
import useAuth from '../store/auth'
import { ActivityAPI, AppControlAPI } from '../api'
import { Link, useNavigate } from 'react-router-dom'

export default function SuperAdminDashboard(){
  const { token } = useAuth()
  const nav = useNavigate()
  const [activity, setActivity] = useState([])
  const [roles, setRoles] = useState({})
  const [cfg, setCfg] = useState(null)
  const [err, setErr] = useState('')

  async function refresh(){
    if(!token) return
    try{
      setErr('')
      const [acts, rolesState, fullCfg] = await Promise.all([
        ActivityAPI.list(token),
        AppControlAPI.getRoles(token),
        AppControlAPI.get(token)
      ])
      setActivity(acts||[])
      setRoles(rolesState||{})
      setCfg(fullCfg||{})
    }catch(e){ setErr(e.message||'Failed to load') }
  }
  useEffect(()=>{ refresh() },[token])

  const deleted = useMemo(()=> (activity||[]).filter(a=> a?.meta && a.meta.deleted),[activity])
  const edited = useMemo(()=> (activity||[]).filter(a=> a?.meta && a.meta.old && a.meta.new),[activity])

  // Revert actions are now available only in dedicated pages

  // App Control toggles moved to dedicated page

  const rolesList = ['ADMIN','GM','ACCOUNTANT','MANAGER','EMPLOYEE']
  const wa = (cfg?.supportWhatsApp||'').replace(/\s+/g,'')
  const phone = (cfg?.supportPhone||'').replace(/\s+/g,'')
  const waLink = wa ? `https://wa.me/${wa.replace(/^\+/,'')}` : '#'
  const telLink = phone ? `tel:${phone}` : '#'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Super Admin</h1>
        <button className="btn btn-outline" onClick={refresh}>Refresh</button>
      </div>
      {err && <div className="text-sm text-red-600">{err}</div>}

      {/* App Control (first) */}
      <div className="card cursor-pointer" onClick={()=>nav('/super-admin/app-control')} role="button" tabIndex={0}
           onKeyDown={e=>{ if(e.key==='Enter'||e.key===' ') nav('/super-admin/app-control') }}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold">App Control</h2>
          <Link to="/super-admin/app-control" className="btn btn-outline">Open</Link>
        </div>
        <div className="text-sm text-slate-500">Open to manage role access and support details.</div>
        <div className="mt-3 flex items-center gap-3">
          <a className="btn" href={telLink}>📞 {cfg?.supportPhone||'Call Support'}</a>
          <a className="btn btn-outline" href={waLink} target="_blank" rel="noreferrer">🟢 WhatsApp</a>
          <div className="text-sm text-slate-600">Status: {cfg?.serverStatus||'up'}</div>
        </div>
      </div>

      {/* Deleted Data (second) */}
      <div className="card cursor-pointer" onClick={()=>nav('/super-admin/deleted')} role="button" tabIndex={0}
           onKeyDown={e=>{ if(e.key==='Enter'||e.key===' ') nav('/super-admin/deleted') }}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold">Deleted Data</h2>
          <Link to="/super-admin/deleted" className="btn btn-outline">View all</Link>
        </div>
        <div className="space-y-4">
          {deleted.length===0 && <div className="text-sm text-slate-500">No deleted entries</div>}
          {deleted.slice().reverse().map(a=> (
            <div key={a.id} className="border rounded p-3">
              <div className="text-xs text-slate-500 mb-1">{new Date(a.ts).toLocaleString()}</div>
              <div className="text-red-700 font-semibold mb-1">Deleted</div>
              <pre className="text-sm whitespace-pre-wrap text-red-700 overflow-auto">{JSON.stringify(a.meta.deleted, null, 2)}</pre>
            </div>
          ))}
        </div>
      </div>

      {/* Edited Data (third) */}
      <div className="card cursor-pointer" onClick={()=>nav('/super-admin/edited')} role="button" tabIndex={0}
           onKeyDown={e=>{ if(e.key==='Enter'||e.key===' ') nav('/super-admin/edited') }}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold">Edited Data</h2>
          <Link to="/super-admin/edited" className="btn btn-outline">View all</Link>
        </div>
        <div className="space-y-4">
          {edited.length===0 && <div className="text-sm text-slate-500">No edited entries</div>}
          {edited.slice().reverse().map(a=> (
            <div key={a.id} className="border rounded p-3">
              <div className="text-xs text-slate-500 mb-1">{new Date(a.ts).toLocaleString()}</div>
              <div className="font-semibold mb-1 text-yellow-700">Edited</div>
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <div className="text-slate-500">Old</div>
                  <pre className="text-sm whitespace-pre-wrap text-yellow-700 overflow-auto">{JSON.stringify(a.meta.old, null, 2)}</pre>
                </div>
                <div>
                  <div className="text-slate-500">New</div>
                  <pre className="text-sm whitespace-pre-wrap text-yellow-700 overflow-auto">{JSON.stringify(a.meta.new, null, 2)}</pre>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
