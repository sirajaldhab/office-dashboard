import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExpensesAPI, ProjectsAPI, MaterialsAPI } from '../api'
import useAuth from '../store/auth'
import Modal from '../components/Modal'
import { canEdit, canDelete, canSeeExpenseTotals } from '../utils/rbac'

function useFilters(items) {
  const [mode, setMode] = useState('monthly');
  const [projectId, setProjectId] = useState('');
  const now = new Date();
  const filtered = useMemo(() => {
    if (mode === 'project' && projectId) return items.filter((x) => x.projectId === projectId);
    if (mode === 'daily') {
      const ymd = (d) => [d.getFullYear(), d.getMonth(), d.getDate()].join('-');
      return items.filter((x) => ymd(new Date(x.ts)) === ymd(now));
    }
    if (mode === 'monthly') {
      const ym = (d) => [d.getFullYear(), d.getMonth()].join('-');
      return items.filter((x) => ym(new Date(x.ts)) === ym(now));
    }
    return items;
  }, [items, mode, projectId]);
  return { mode, setMode, projectId, setProjectId, filtered };
}

export default function ExpensesPage(){
  const { token, user } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState([]);
  const [projects, setProjects] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showUpload, setShowUpload] = useState(false)
  const { mode, setMode, projectId, setProjectId, filtered } = useFilters(items);
  const [materialsGrandAll, setMaterialsGrandAll] = useState(0);
  const [materialsLoading, setMaterialsLoading] = useState(false);

  useEffect(() => {
    if (token) {
      ExpensesAPI.list(token).then(setItems);
      ProjectsAPI.list(token).then(setProjects);
    }
  }, [token]);

  // Fetch Materials Delivery totals across ALL projects and compute grand (incl. 5% VAT)
  useEffect(() => {
    async function loadAllMaterials() {
      if (!token) return;
      setMaterialsLoading(true);
      try {
        const list = await ProjectsAPI.list(token);
        const projIds = ['GENERAL', ...list.map(p => p.id)];
        let sumTotals = 0;
        for (const pid of projIds) {
          try {
            const mats = await MaterialsAPI.list(token, pid);
            sumTotals += mats.reduce((s, m) => s + (+m.total || 0), 0);
          } catch (_) { /* ignore per-project errors */ }
        }
        const vat = sumTotals * 0.05;
        setMaterialsGrandAll(sumTotals + vat);
      } finally {
        setMaterialsLoading(false);
      }
    }
    loadAllMaterials();
    function onFocus(){ loadAllMaterials(); }
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [token]);

  const total = filtered.reduce((s, x) => s + (+x.amount || 0), 0);
  const allProjects = [{ id: 'GENERAL', name: 'General' }, ...projects];
  const fmtCurrency = (n) => (Number(n) || 0).toLocaleString(undefined, { style: 'currency', currency: 'AED' });
  const fmtDate = (d) => new Date(d).toLocaleDateString();
  const mainTotal = materialsGrandAll + total;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Expenses</h1>
        <div className="flex items-center gap-2">
          {(user?.role==='ADMIN' || user?.role==='ACCOUNTANT') && (
            <button className="btn btn-outline" onClick={()=>setShowUpload(true)}>Upload General Expense</button>
          )}
          <button className="btn" onClick={() => setShowAdd(true)}>
            Add Expense
          </button>
        </div>
      </div>

      <div className="card flex flex-wrap gap-2 items-center">
        <span className="text-sm text-slate-600">Filters:</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMode('daily')}
            className={
              'btn btn-outline ' +
              (mode === 'daily' ? '!bg-blue-600 !text-white !border-blue-600' : '')
            }
          >
            Daily
          </button>
          <button
            onClick={() => setMode('monthly')}
            className={
              'btn btn-outline ' +
              (mode === 'monthly' ? '!bg-blue-600 !text-white !border-blue-600' : '')
            }
          >
            Monthly
          </button>
          <button
            onClick={() => setMode('project')}
            className={
              'btn btn-outline ' +
              (mode === 'project' ? '!bg-blue-600 !text-white !border-blue-600' : '')
            }
          >
            Project
          </button>
          {mode === 'project' && (
            <select
              className="input"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">Select project</option>
              {canSeeExpenseTotals(user) && (
                <option value="GENERAL">General</option>
              )}
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {canSeeExpenseTotals(user) && (
        <div className="grid md:grid-cols-3 gap-3">
          <button className="card text-left" onClick={()=>navigate('/material-delivery')}>
            <div className="text-sm text-slate-500">Materials Delivery Total Expense</div>
            <div className="text-xl font-semibold">{materialsLoading ? 'Loading…' : fmtCurrency(materialsGrandAll)}</div>
            <div className="text-xs text-blue-600 mt-1">Go to Material Delivery →</div>
          </button>
          <div className="card">
            <div className="text-sm text-slate-500">Expenses</div>
            <div className="text-xl font-semibold">{fmtCurrency(total)}</div>
          </div>
          <div className="card">
            <div className="text-sm text-slate-500">Main Total (Materials + Expenses)</div>
            <div className="text-xl font-semibold">{fmtCurrency(mainTotal)}</div>
          </div>
        </div>
      )}

      <div className="card overflow-auto">
        <table className="table min-w-[720px]">
          <thead>
            <tr>
              <th>Expense Date</th>
              <th>Project</th>
              <th>Amount</th>
              <th>Description</th>
              <th>Created By</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const p = r.projectId === 'GENERAL' ? { name: 'General' } : projects.find((x) => x.id === r.projectId);
              return (
                <tr key={r.id}>
                  <td>{r.expenseDate ? fmtDate(r.expenseDate) : fmtDate(r.ts)}</td>
                  <td>{p ? p.name : r.projectId}</td>
                  <td>{fmtCurrency(r.amount)}</td>
                  <td>{r.description || ''}</td>
                  <td>{r.createdBy || r.userId || ''}</td>
                  <td className="text-right">
                    {canEdit(user?.role, user?.id, r.userId, r.ts) && (
                      <button className="btn btn-outline mr-2" onClick={() => setEditing(r)}>Edit</button>
                    )}
                    {canDelete(user?.role, user?.id, r.userId, r.ts) && (
                      <button
                        className="btn btn-outline"
                        onClick={async () => {
                          if (confirm('Delete expense?')) {
                            await ExpensesAPI.remove(token, r.id);
                            setItems(await ExpensesAPI.list(token));
                          }
                        }}
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <AddExpenseModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        onSaved={async () => {
          setItems(await ExpensesAPI.list(token));
          setShowAdd(false);
        }}
        projects={projects}
      />
      <UploadGeneralExpenseModal
        open={showUpload}
        onClose={()=>setShowUpload(false)}
        onUploaded={async ()=>{
          setItems(await ExpensesAPI.list(token))
          setShowUpload(false)
        }}
      />
      <EditExpenseModal
        open={!!editing}
        onClose={() => setEditing(null)}
        onSaved={async () => {
          setItems(await ExpensesAPI.list(token));
          setEditing(null);
        }}
        item={editing}
        projects={projects}
      />
    </div>
  );
}

function AddExpenseModal({ open, onClose, onSaved, projects }) {
  const { token } = useAuth();
  const [form, setForm] = useState({ projectId: '', amount: '', expenseDate: '', description: '' });
  const [errors, setErrors] = useState({});
  function validate() {
    const e = {};
    if (!form.projectId) e.projectId = 'Required';
    if (!form.amount || +form.amount <= 0) e.amount = 'Enter a valid amount';
    if (!form.expenseDate) e.expenseDate = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }
  async function submit(e) {
    e.preventDefault();
    if (!validate()) return;
    await ExpensesAPI.create(token, {
      projectId: form.projectId,
      amount: +form.amount,
      expenseDate: form.expenseDate,
      description: form.description,
    });
    onSaved?.();
  }
  return (
    <Modal open={open} onClose={onClose} title="Add Expense">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <div className="label">Project</div>
          <select
            className="input"
            value={form.projectId}
            onChange={(e) => setForm({ ...form, projectId: e.target.value })}
          >
            <option value="">Select project</option>
            <option value="GENERAL">General</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {errors.projectId && <div className="text-xs text-red-600 mt-1">{errors.projectId}</div>}
        </div>
        <div>
          <div className="label">Amount</div>
          <input
            className="input"
            type="number"
            step="0.01"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
          />
          {errors.amount && <div className="text-xs text-red-600 mt-1">{errors.amount}</div>}
        </div>
        <div>
          <div className="label">Expense Date</div>
          <input
            className="input"
            type="date"
            value={form.expenseDate}
            onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
          />
          {errors.expenseDate && <div className="text-xs text-red-600 mt-1">{errors.expenseDate}</div>}
        </div>
        <div>
          <div className="label">Description</div>
          <input
            className="input"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" type="submit">
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}

function UploadGeneralExpenseModal({ open, onClose, onUploaded }){
  const { token, user } = useAuth()
  const [rows, setRows] = useState([])
  const [issues, setIssues] = useState([])
  const [busy, setBusy] = useState(false)
  useEffect(()=>{ if(!open){ setRows([]); setIssues([]); setBusy(false) } },[open])
  if(!(user?.role==='ADMIN' || user?.role==='ACCOUNTANT')) return null

  function normalizeHeader(h){
    return String(h||'').toLowerCase().replace(/[^a-z0-9]+/g,'').trim()
  }
  function parseFile(file){
    return new Promise((resolve,reject)=>{
      const reader = new FileReader()
      reader.onload = e => {
        try{
          const data = new Uint8Array(e.target.result)
          const wb = window.XLSX.read(data, { type: 'array' })
          const ws = wb.Sheets[wb.SheetNames[0]]
          const json = window.XLSX.utils.sheet_to_json(ws, { header:1 })
          if(!json.length) return resolve([])
          const header = (json[0]||[]).map(normalizeHeader)
          const idx = {
            expenseDate: header.indexOf('expensedate') !== -1 ? header.indexOf('expensedate') : header.indexOf('date'),
            amount: header.indexOf('amount'),
            description: header.indexOf('description')
          }
          const out = []
          for(let i=1;i<json.length;i++){
            const r = json[i]||[]
            const row = {
              expenseDate: r[idx.expenseDate],
              amount: r[idx.amount],
              description: r[idx.description]
            }
            out.push(row)
          }
          resolve(out)
        }catch(err){ reject(err) }
      }
      reader.onerror = reject
      reader.readAsArrayBuffer(file)
    })
  }

  function toYMD(v){
    if(!v) return ''
    if(v instanceof Date) return v.toISOString().slice(0,10)
    if(typeof v==='number' && window.XLSX && window.XLSX.SSF && window.XLSX.SSF.parse_date_code){
      const d = window.XLSX.SSF.parse_date_code(v)
      if(d){ const dt = new Date(Date.UTC(d.y, d.m-1, d.d)); return dt.toISOString().slice(0,10) }
    }
    const s = String(v).trim()
    const t = Date.parse(s)
    if(!Number.isNaN(t)) return new Date(t).toISOString().slice(0,10)
    return ''
  }

  function validate(all){
    const errs = []
    const prepared = []
    for(let i=0;i<all.length;i++){
      const r = all[i]||{}
      const e = {}
      const amount = Number(r.amount)
      const ymd = toYMD(r.expenseDate)
      if(!ymd) e.expenseDate = 'Invalid date'
      if(!Number.isFinite(amount) || amount<=0) e.amount = 'Amount must be > 0'
      if(!r.description) e.description = 'Required'
      if(Object.keys(e).length){ errs.push({ index:i, errors:e }) }
      else prepared.push({ expenseDate: ymd, amount, description: String(r.description||'') })
    }
    setIssues(errs)
    setRows(prepared)
  }

  async function onChooseFile(e){
    const f = e.target.files && e.target.files[0]
    if(!f) return
    try{
      const parsed = await parseFile(f)
      validate(parsed)
    }catch(err){ alert('Failed to parse file') }
  }

  async function confirmUpload(){
    if(!rows.length) return
    setBusy(true)
    try{
      await ExpensesAPI.bulkGeneral(token, rows)
      onUploaded?.()
    }catch(err){ alert(err.message||'Upload failed') }
    finally{ setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title="Upload General Expense (Excel)">
      <div className="space-y-3">
        <input type="file" accept=".xlsx,.xls" onChange={onChooseFile} />
        <div className="text-sm text-slate-600">Required columns: Expense Date, Amount, Description</div>
        <div className="grid md:grid-cols-2 gap-3">
          <div className="card overflow-auto">
            <div className="font-medium mb-2">Valid rows ({rows.length})</div>
            <table className="table min-w-[520px]">
              <thead>
                <tr><th>Date</th><th>Amount</th><th>Description</th></tr>
              </thead>
              <tbody>
                {rows.map((r,idx)=> (
                  <tr key={idx}><td>{r.expenseDate}</td><td>{r.amount}</td><td>{r.description}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card overflow-auto">
            <div className="font-medium mb-2">Errors ({issues.length})</div>
            <table className="table min-w-[520px]">
              <thead>
                <tr><th>Row</th><th>Field</th><th>Issue</th></tr>
              </thead>
              <tbody>
                {issues.map((it, i)=> Object.entries(it.errors||{}).map(([k,v],j)=>(
                  <tr key={i+'-'+j}><td>{it.index+2}</td><td>{k}</td><td>{v}</td></tr>
                )))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={!rows.length || busy} onClick={confirmUpload}>Confirm Upload</button>
        </div>
      </div>
    </Modal>
  )
}

function EditExpenseModal({ open, onClose, onSaved, item, projects }) {
  const { token } = useAuth();
  const [form, setForm] = useState(item || {});
  useEffect(() => {
    setForm(item || {});
  }, [item]);
  async function submit(e) {
    e.preventDefault();
    await ExpensesAPI.update(token, item.id, {
      projectId: form.projectId,
      amount: +form.amount,
      description: form.description,
      expenseDate: form.expenseDate,
    });
    onSaved?.();
  }
  if (!item) return null;
  return (
    <Modal open={open} onClose={onClose} title="Edit Expense">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <div className="label">Project</div>
          <select
            className="input"
            value={form.projectId || ''}
            onChange={(e) => setForm({ ...form, projectId: e.target.value })}
          >
            <option value="">Select project</option>
            <option value="GENERAL">General</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <div className="label">Amount</div>
          <input
            className="input"
            type="number"
            step="0.01"
            value={form.amount || ''}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
          />
        </div>
        <div>
          <div className="label">Expense Date</div>
          <input
            className="input"
            type="date"
            value={form.expenseDate || ''}
            onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
          />
        </div>
        <div>
          <div className="label">Description</div>
          <input
            className="input"
            value={form.description || ''}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" type="submit">
            Update
          </button>
        </div>
      </form>
    </Modal>
  );
}
