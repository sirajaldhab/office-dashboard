import React, { useEffect, useState } from 'react'
import { AppControlAPI } from '../api'
import useAuth from '../store/auth'
import { isSuperAdmin } from '../utils/rbac'

export default function AppControlOverlay(){
  const { user, token } = useAuth()
  const [cfg, setCfg] = useState(null)
  const [err, setErr] = useState('')
  useEffect(()=>{
    let mounted = true
    if(!token){ setCfg(null); return }
    AppControlAPI.get(token).then(d=>{ if(mounted) setCfg(d) }).catch(e=>{ if(mounted) setErr(String(e.message||e)) })
    return ()=>{ mounted = false }
  },[token])
  if(!cfg) return null
  if(isSuperAdmin(user)) return null
  const enabled = (cfg.roles||{})[user?.role||'']
  if(enabled !== false) return null
  const phone = (cfg.supportPhone||'').replace(/\s+/g,'')
  const wa = (cfg.supportWhatsApp||'').replace(/\s+/g,'')
  const waLink = wa ? `https://wa.me/${wa.replace(/^\+/, '').replace(/\s+/g,'')}` : '#'
  const telLink = phone ? `tel:${phone.replace(/\s+/g,'')}` : '#'
  const status = cfg.serverStatus||'up'
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4 text-center">
      <div className="bg-white dark:bg-slate-900 rounded-lg p-6 max-w-md w-full shadow-xl">
        <div className="text-lg font-semibold mb-2">Having trouble? Reach out to support.</div>
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-3">
            <a className="btn" href={telLink}>📞 {cfg.supportPhone||'Call'}</a>
            <a className="btn btn-outline" href={waLink} target="_blank" rel="noreferrer">🟢 WhatsApp</a>
          </div>
          <div className="text-sm text-slate-600">
            {status==='maintenance' && 'Server in maintenance'}
            {status==='down' && 'Server down'}
            {status==='up' && 'Server online'}
          </div>
        </div>
      </div>
    </div>
  )
}
