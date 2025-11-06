import React, { useEffect, useState } from 'react'
import useAuth from '../store/auth'
import { AppControlAPI } from '../api'
import { isSuperAdmin } from '../utils/rbac'

export default function SuperAdminAppControl(){
  const { token, user } = useAuth()
  const [roles, setRoles] = useState({})
  const [cfg, setCfg] = useState(null)
  const [err, setErr] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const [toast, setToast] = useState('')
  const [backup, setBackup] = useState({ enabled:false, time:'02:00', emails:[] })
  const [savingBackup, setSavingBackup] = useState(false)

  async function refresh(){
    if(!token) return
    try{
      setErr('')
      const [rolesState, fullCfg, backupCfg] = await Promise.all([
        AppControlAPI.getRoles(token),
        AppControlAPI.get(token),
        AppControlAPI.getBackupConfig(token)
      ])
      setRoles(rolesState||{})
      setCfg(fullCfg||{})
      setBackup(backupCfg||{ enabled:false, time:'02:00', emails:[] })
    }catch(e){ setErr(e.message||'Failed to load') }
  }
  useEffect(()=>{ refresh() },[token])

  async function toggleRole(name){
    const v = !roles[name]
    const next = { ...roles, [name]: v }
    setRoles(next)
    try{ await AppControlAPI.setRoles(token, next) }catch(e){ setErr(e.message||'Failed to save') }
  }

  const rolesList = ['ADMIN','GM','ACCOUNTANT','MANAGER','EMPLOYEE']
  const wa = (cfg?.supportWhatsApp||'').replace(/\s+/g,'')
  const phone = (cfg?.supportPhone||'').replace(/\s+/g,'')
  const waLink = wa ? `https://wa.me/${wa.replace(/^\+/,'')}` : '#'
  const telLink = phone ? `tel:${phone}` : '#'

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">App Control</h1>
        <a className="btn btn-outline" href="/super-admin">Back</a>
      </div>
      {err && <div className="text-sm text-red-600">{err}</div>}
      <div className="grid md:grid-cols-3 gap-3">
        {rolesList.map(r=> (
          <div key={r} className="card">
            <div className="flex items-center justify-between">
              <div className="font-medium">{r}</div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={!!roles[r]} onChange={()=>toggleRole(r)} />
                <span className="text-sm">{roles[r] ? 'On' : 'Off'}</span>
              </label>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <a className="btn" href={telLink}>📞 {cfg?.supportPhone||'Call Support'}</a>
        <a className="btn btn-outline" href={waLink} target="_blank" rel="noreferrer">🟢 WhatsApp</a>
        <div className="text-sm text-slate-600">Status: {cfg?.serverStatus||'up'}</div>
      </div>

      {isSuperAdmin(user) && (
        <div className="card">
          <div className="font-medium mb-3">Daily Backup</div>
          <div className="grid md:grid-cols-3 gap-3 items-end">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={!!backup.enabled} onChange={(e)=>setBackup({ ...backup, enabled: e.target.checked })} />
              <span>Enable</span>
            </label>
            <label className="block">
              <div className="text-sm mb-1">Time</div>
              <input type="time" className="input" value={backup.time||'02:00'} onChange={e=>setBackup({ ...backup, time: e.target.value })} />
            </label>
            <label className="block md:col-span-3">
              <div className="text-sm mb-1">Emails (comma separated)</div>
              <input type="text" className="input w-full" value={(backup.emails||[]).join(', ')} onChange={e=>setBackup({ ...backup, emails: e.target.value.split(',').map(s=>s.trim()).filter(Boolean) })} placeholder="admin@example.com, owner@example.com" />
            </label>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button className="btn" disabled={savingBackup} onClick={async ()=>{
              try{
                setSavingBackup(true)
                const saved = await AppControlAPI.setBackupConfig(token, backup)
                setBackup(saved)
                setToast('Backup settings saved')
              }catch(e){ setErr(e.message||'Failed to save backup'); setToast('Failed to save backup') }
              finally{ setSavingBackup(false); setTimeout(()=>setToast(''), 2500) }
            }}>Save</button>
            <button className="btn btn-outline" onClick={async ()=>{
              try{
                const res = await AppControlAPI.runBackup(token)
                if(res?.ok || res?.info || res?.files){ setToast('Backup sent') } else if(res?.skipped){ setToast('No emails configured') } else { setToast('Backup completed') }
              }catch(e){ setErr(e.message||'Backup failed'); setToast('Backup failed') }
              finally{ setTimeout(()=>setToast(''), 2500) }
            }}>Run Now</button>
          </div>
        </div>
      )}

      {isSuperAdmin(user) && (
        <div className="mt-4">
          <button className="btn btn-outline" onClick={()=>setConfirmReset(true)}>Reset Demo Data</button>
        </div>
      )}

      {confirmReset && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-lg p-5 w-full max-w-sm shadow-xl">
            <div className="text-base font-medium mb-3">Are you sure you want to clear all demo/user-entered data?</div>
            <div className="flex items-center justify-end gap-2">
              <button className="btn btn-outline" onClick={()=>setConfirmReset(false)}>Cancel</button>
              <button className="btn" onClick={async ()=>{
                try{
                  await AppControlAPI.resetDemo(token)
                  setToast('Data reset successfully')
                }catch(e){
                  setErr(e.message||'Failed to reset data')
                  setToast('Failed to reset data')
                }finally{
                  setConfirmReset(false)
                  setTimeout(()=> setToast(''), 2500)
                }
              }}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed right-4 top-4 z-[1100] bg-black/80 text-white text-sm px-3 py-2 rounded">{toast}</div>
      )}
    </div>
  )
}
