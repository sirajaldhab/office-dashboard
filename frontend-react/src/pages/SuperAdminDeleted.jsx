import React, { useEffect, useMemo, useState } from 'react'
import useAuth from '../store/auth'
import { ActivityAPI } from '../api'
import { isSuperAdmin } from '../utils/rbac'

export default function SuperAdminDeleted(){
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
  const deleted = useMemo(()=> (activity||[]).filter(a=> a?.meta && a.meta.deleted),[activity])
  async function doRevert(id){
    if(!token || !isSuperAdmin(user)) return
    try{
      await ActivityAPI.revert(token, id)
      // remove from local list immediately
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
        <h1 className="text-xl font-semibold">Deleted Data</h1>
        <a className="btn btn-outline" href="/super-admin">Back</a>
      </div>
      {err && <div className="text-sm text-red-600">{err}</div>}
      {deleted.length===0 && <div className="text-sm text-slate-500">No deleted entries</div>}
      <div className="grid gap-3">
        {deleted.slice().reverse().map(a=> (
          <div key={a.id} className="card">
            <div className="text-xs text-slate-500 mb-1">{new Date(a.ts).toLocaleString()}</div>
            <div className="text-red-700 font-semibold mb-1">{a.section||'Deleted'}</div>
            <pre className="text-sm whitespace-pre-wrap text-red-700 overflow-auto">{JSON.stringify(a.meta.deleted, null, 2)}</pre>
            {isSuperAdmin(user) && (
              <div className="mt-2 text-right">
                <button className="btn" onClick={()=>setConfirmId(a.id)}>Revert</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {/* Confirm Modal */}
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
      {/* Toast */}
      {toast && (
        <div className="fixed right-4 top-4 z-[1100] bg-black/80 text-white text-sm px-3 py-2 rounded">
          {toast}
        </div>
      )}
    </div>
  )
}
