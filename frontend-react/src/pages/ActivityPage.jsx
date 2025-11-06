import React, { useEffect, useMemo, useState } from 'react'
import useAuth from '../store/auth'

export default function ActivityPage(){
  const { token, user } = useAuth()
  const [items, setItems] = useState([])
  const [users, setUsers] = useState([])
  const [err, setErr] = useState('')
  const [filters, setFilters] = useState({ userId:'', action:'', from:'', to:'' })
  const [detail, setDetail] = useState(null)

  useEffect(()=>{
    if(!token) return
    ;(async()=>{
      try{
        setErr('')
        const actRes = await fetch((window.API_BASE||'') + '/activity', { headers: { 'Authorization':'Bearer '+token } })
        const actData = await actRes.json()
        if(!actRes.ok) throw new Error(actData?.error || 'Failed to load activity')
        setItems(actData||[])

        // Fetch users list separately; if it fails (e.g., permissions), continue with empty list
        try{
          const usersRes = await fetch((window.API_BASE||'') + '/users', { headers: { 'Authorization':'Bearer '+token } })
          if(usersRes.ok){
            const usersData = await usersRes.json()
            setUsers(usersData||[])
          } else {
            setUsers([])
          }
        }catch{ setUsers([]) }
      }catch(e){ setErr(e.message||'Failed to load') }
    })()
  },[token])

  const usersById = useMemo(()=>Object.fromEntries(users.map(u=>[u.id,u])),[users])
  const filtered = useMemo(()=>{
    let list = items.slice()
    if(filters.userId) list = list.filter(x=>x.userId===filters.userId)
    if(filters.action) list = list.filter(x=> (x.action||'').toLowerCase().includes(filters.action.toLowerCase()))
    if(filters.from){ const t=Date.parse(filters.from); if(!Number.isNaN(t)) list = list.filter(x=>x.ts>=t) }
    if(filters.to){ const t=Date.parse(filters.to); if(!Number.isNaN(t)) list = list.filter(x=>x.ts<=t+24*60*60*1000-1) }
    return list
  },[items, filters])

  function sectionFromAction(action=''){
    const base = String(action).split('_')[0] || ''
    return base.charAt(0).toUpperCase()+base.slice(1)
  }

  function recordIdFromMeta(meta){
    if(!meta||typeof meta!=='object') return ''
    const src = meta.new || meta.old || meta.deleted || meta
    const name = src.name || src.title
    const desc = src.description || src.note
    const amt = src.amount
    const parts = []
    if(name) parts.push(String(name))
    if(desc) parts.push(String(desc))
    if(amt!==undefined){
      const num = Number(amt); if(!Number.isNaN(num)) parts.push(num.toLocaleString(undefined,{ style:'currency', currency:'AED' }))
    }
    return parts.join(' — ')
  }

  function summarizeMeta(a){
    const m = a.meta || {}
    const isAdminView = (user?.role === 'ADMIN' || user?.role === 'GM')
    const action = String(a.action||'')

    function fmtVal(key, v){
      if(v===undefined || v===null) return '—'
      const k = String(key||'').toLowerCase()
      if(k.includes('amount')){
        const num = Number(v)
        if(!Number.isNaN(num)) return num.toLocaleString(undefined,{ style:'currency', currency:'AED' })
      }
      if(k.includes('date') || k==='ts' || k.endsWith('at')){
        const t = Date.parse(v)
        if(!Number.isNaN(t)) return new Date(t).toLocaleString()
      }
      return typeof v==='object' ? JSON.stringify(v) : String(v)
    }

    const showKey = (k)=>{
      const kl = String(k||'').toLowerCase()
      if(kl==='id' || kl.endsWith('id') || kl==='ts') return false
      return true
    }

    // Prefer detailed snapshots when present (projects currently log these)
    if(isAdminView){
      if(m.deleted){
        const del = m.deleted || {}
        const keys = Object.keys(del).filter(showKey)
        return (
          <div className="text-xs">
            <div className="text-red-700 font-semibold">Deleted</div>
            <div className="mt-1 space-y-1">
              {keys.length===0 ? <div className="text-red-700">(no details)</div> : keys.map(k=> (
                <div key={k} className="grid grid-cols-3 md:grid-cols-6 gap-2">
                  <div className="col-span-2 md:col-span-2 text-slate-600">{k}</div>
                  <div className="col-span-1 md:col-span-4 text-red-700">{fmtVal(k, del[k])}</div>
                </div>
              ))}
            </div>
          </div>
        )
      }
      if(m.old || m.new){
        const hasOld = !!m.old
        const hasNew = !!m.new
        const oldObj = m.old||{}
        const newObj = m.new||{}
        const allKeys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)])).filter(showKey).sort()

        // Create: only new present -> show compact list
        if(!hasOld && hasNew){
          return (
            <div className="text-xs">
              <div className="font-semibold">Added</div>
              <div className="mt-1 space-y-1">
                {allKeys.map(k=> (
                  <div key={k} className="grid grid-cols-3 md:grid-cols-6 gap-2">
                    <div className="col-span-2 md:col-span-2 text-slate-600">{k}</div>
                    <div className="col-span-1 md:col-span-4">{fmtVal(k, newObj[k])}</div>
                  </div>
                ))}
              </div>
            </div>
          )
        }

        // Update: show only changed keys with yellow highlight
        const changedKeys = allKeys.filter(k=> JSON.stringify(oldObj[k]) !== JSON.stringify(newObj[k]))
        return (
          <div className="text-xs space-y-1">
            {changedKeys.length===0 && <div className="text-slate-500">No changes</div>}
            {changedKeys.map(k=> (
              <div key={k}>
                <div className="font-medium">{k}</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-slate-500">Old</div>
                    <div className="overflow-auto text-yellow-700">{fmtVal(k, oldObj[k])}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">New</div>
                    <div className="overflow-auto text-yellow-700">{fmtVal(k, newObj[k])}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      }
    }
    // Fallback generic meta (or non-admin)
    return <span className="text-xs text-slate-600 truncate inline-block max-w-[420px] align-top">{JSON.stringify(m)}</span>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Activity Log</h1>
        <div className="text-sm text-slate-600">Total: {filtered.length}</div>
      </div>
      {err && <div className="text-sm text-red-600">{err}</div>}

      <div className="card grid md:grid-cols-4 gap-3">
        <div>
          <div className="label">User</div>
          <select className="input" value={filters.userId} onChange={e=>setFilters({...filters, userId:e.target.value})}>
            <option value="">All</option>
            {users.map(u=> <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
          </select>
        </div>
        <div>
          <div className="label">Action</div>
          <input className="input" placeholder="e.g. project_create" value={filters.action} onChange={e=>setFilters({...filters, action:e.target.value})}/>
        </div>
        <div>
          <div className="label">From</div>
          <input className="input" type="date" value={filters.from} onChange={e=>setFilters({...filters, from:e.target.value})}/>
        </div>
        <div>
          <div className="label">To</div>
          <input className="input" type="date" value={filters.to} onChange={e=>setFilters({...filters, to:e.target.value})}/>
        </div>
      </div>

      <div className="card overflow-auto">
        <table className="table min-w-[800px]">
          <thead>
            <tr>
              <th>Time</th>
              <th>User</th>
              <th>Action</th>
              <th>Section</th>
              <th>Record</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice().reverse().map(a=> {
              const section = sectionFromAction(a.action)
              const recId = recordIdFromMeta(a.meta)
              return (
                <tr key={a.id} className="cursor-pointer hover:bg-slate-50" onClick={()=>setDetail(a)}>
                  <td>{new Date(a.ts).toLocaleString(undefined,{ year:'numeric', month:'2-digit', day:'2-digit', hour:'numeric', minute:'2-digit', hour12:true })}</td>
                  <td>{usersById[a.userId]?.name || a.userId}</td>
                  <td>{a.action}</td>
                  <td>{section}</td>
                  <td className="align-top">{recId}</td>
                  <td className="align-top">{summarizeMeta(a)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {detail && (
        <div className="modal-backdrop" onClick={()=>setDetail(null)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="text-lg font-semibold">Activity Detail</div>
              <button className="btn btn-outline" onClick={()=>setDetail(null)}>Close</button>
            </div>
            <div className="modal-body space-y-2">
              <div><span className="label">Time</span><div>{new Date(detail.ts).toLocaleString(undefined,{ year:'numeric', month:'2-digit', day:'2-digit', hour:'numeric', minute:'2-digit', second:'2-digit', hour12:true })}</div></div>
              <div><span className="label">User</span><div>{usersById[detail.userId]?.name || detail.userId}</div></div>
              <div><span className="label">Action</span><div>{detail.action}</div></div>
              <div><span className="label">Section</span><div>{sectionFromAction(detail.action)}</div></div>
              <div><span className="label">Record</span><div>{recordIdFromMeta(detail.meta)}</div></div>
              <div>
                <div className="label">Details</div>
                <div className="space-y-2">
                  {summarizeMeta(detail)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
