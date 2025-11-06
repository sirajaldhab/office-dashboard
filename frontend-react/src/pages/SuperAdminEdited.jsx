import React, { useEffect, useMemo, useState } from 'react'
import useAuth from '../store/auth'
import { ActivityAPI } from '../api'
import { isSuperAdmin } from '../utils/rbac'

export default function SuperAdminEdited(){
  const { token, user } = useAuth()
  const [activity, setActivity] = useState([])
  const [err, setErr] = useState('')
  const [confirmId, setConfirmId] = useState(null)
  const [toast, setToast] = useState('')
  useEffect(()=>{
    let mounted = true
    async function run(){
      if(!token) return
      try{ const acts = await ActivityAPI.list(token); if(mounted) setActivity(acts||[]) }
      catch(e){ if(mounted) setErr(e.message||'Failed to load') }
    }
    run()
    return ()=>{ mounted=false }
  },[token])
  const edited = useMemo(()=> (activity||[]).filter(a=> a?.meta && a.meta.old && a.meta.new),[activity])
  async function doRevert(id){
    if(!token || !isSuperAdmin(user)) return
    try{
      await ActivityAPI.revert(token, id)
      setActivity(prev => (prev||[]).filter(a => a.id !== id))
      setToast('Record successfully restored')
      setTimeout(()=> setToast(''), 2000)
    }catch(e){
      setErr(e.message||'Unable to restore record. Please try again.')
      setToast('Unable to restore record. Please try again.')
      setTimeout(()=> setToast(''), 2500)
    } finally {
      setConfirmId(null)
    }
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Edited Data</h1>
        <a className="btn btn-outline" href="/super-admin">Back</a>
      </div>
      {err && <div className="text-sm text-red-600">{err}</div>}
      {edited.length===0 && <div className="text-sm text-slate-500">No edited entries</div>}
      <div className="grid gap-3">
        {edited.slice().reverse().map(a=> (
          <div key={a.id} className="card">
            <div className="text-xs text-slate-500 mb-1">{new Date(a.ts).toLocaleString()}</div>
            <div className="font-semibold mb-1 text-yellow-700">{a.section||'Edited'}</div>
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
            {isSuperAdmin(user) && (
              <div className="mt-2 text-right">
                <button className="btn" onClick={()=>setConfirmId(a.id)}>Revert</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {confirmId && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-lg p-5 w-full max-w-sm shadow-xl">
            <div className="text-base font-medium mb-3">Are you sure you want to restore this record?</div>
            <div className="flex items-center justify-end gap-2">
              <button className="btn btn-outline" onClick={()=>setConfirmId(null)}>Cancel</button>
              <button className="btn" onClick={()=>doRevert(confirmId)}>Confirm</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="fixed right-4 top-4 z-[1100] bg-black/80 text-white text-sm px-3 py-2 rounded">
          {toast}
        </div>
      )}
    </div>
  )
}
