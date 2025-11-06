import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useAuth from '../store/auth'

export default function LoginPage(){
  const nav = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(e){
    e.preventDefault(); setError('')
    const id = String(form.identifier||'').trim()
    const pw = String(form.password||'')
    if(id.length < 3){ setError('Enter your username or email'); return }
    if(pw.length < 6){ setError('Password must be at least 6 characters'); return }
    try{
      setSubmitting(true)
      await login(id, pw)
      nav('/')
    }catch(err){
      const msg = String(err.message||'')
      if(msg.toLowerCase().includes('awaiting admin approval')) setError('Awaiting admin approval')
      else if(msg.toLowerCase().includes('invalid credentials')) setError('Invalid username/email or password')
      else setError(msg || 'Login failed')
    }finally{ setSubmitting(false) }
  }

  return (
    <div className="max-w-md mx-auto card">
      <h1 className="text-xl font-semibold mb-4">Sign in</h1>
      <form onSubmit={onSubmit} className="space-y-3">
        <div>
          <div className="label">Username or Email</div>
          <input className="input" value={form.identifier} onChange={e=>setForm({...form, identifier:e.target.value})} />
        </div>
        <div>
          <div className="label">Password</div>
          <input className="input" type="password" value={form.password} onChange={e=>setForm({...form, password:e.target.value})} />
        </div>
        {error && <div className="text-sm text-red-600">{error}</div>}
        <div className="flex items-center justify-between">
          <Link className="text-sm text-blue-600" to="/signup">Create an account</Link>
          <button className="btn" type="submit" disabled={submitting}>{submitting? 'Signing in...' : 'Sign in'}</button>
        </div>
      </form>
    </div>
  )
}
