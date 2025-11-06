const API_BASE = window.API_BASE || 'http://localhost:3000/api';

async function api(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  let res;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'include'
    });
  } catch (e) {
    throw new Error('Network error. Is the backend running?');
  }
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const serverMsg = data && data.error ? data.error : (typeof data === 'string' ? data : 'Request failed');
    throw new Error(`${res.status} ${res.statusText}: ${serverMsg}`);
  }
  return data;
}

export const MaterialsAPI = {
  list(token, projectId){ return api(`/materials?projectId=${encodeURIComponent(projectId)}`, { token }); },
  create(token, projectId, payload){ return api(`/materials/${projectId}`, { method:'POST', body: payload, token }); },
  bulk(token, projectId, items){ return api(`/materials/${projectId}/bulk`, { method:'POST', body: { items }, token }); },
  update(token, projectId, id, payload){ return api(`/materials/${projectId}/${id}`, { method:'PATCH', body: payload, token }); },
  remove(token, projectId, id){ return api(`/materials/${projectId}/${id}`, { method:'DELETE', token }); },
  purge(token){ return api('/materials', { method:'DELETE', token }); }
}

export const AuthAPI = {
  async login(identifier, password) {
    const isEmail = typeof identifier === 'string' && identifier.includes('@');
    const body = isEmail ? { email: identifier, password } : { username: identifier, password };
    return api('/login', { method: 'POST', body });
  },
  logout(){
    return api('/logout', { method:'POST' })
  },
  async requestAccount(name, email, username, requestedRole, password){
    // Map requestedRole -> role
    return api('/signup', { method: 'POST', body: { name, email, username, role: requestedRole, password } })
  }
};

export const UsersAPI = {
  list(token) {
    return api('/users', { token });
  },
  listPending(token){ return api('/admin/pending-approvals', { token }) },
  approve(token, id, payload){ return api(`/admin/approve-user/${id}`, { method:'POST', token, body: payload }) },
  reject(token, id){ return api(`/admin/reject-user/${id}`, { method:'POST', token }) },
  create(token, payload){ return api('/users', { method:'POST', body: payload, token }) },
  update(token, id, payload){ return api(`/users/${id}`, { method:'PATCH', body: payload, token }) },
  remove(token, id){ return api(`/users/${id}`, { method:'DELETE', token }) },
};

export const ProjectsAPI = {
  list(token) {
    return api('/projects', { token });
  },
  create(token, payload) {
    return api('/projects', { method: 'POST', body: payload, token });
  },
  update(token, id, payload) {
    return api(`/projects/${id}`, { method: 'PATCH', body: payload, token });
  },
  remove(token, id) {
    return api(`/projects/${id}`, { method: 'DELETE', token });
  },
};

export const ExpensesAPI = {
  list(token) {
    return api('/expenses', { token });
  },
  create(token, payload) {
    return api('/expenses', { method: 'POST', body: payload, token });
  },
  update(token, id, payload) {
    return api(`/expenses/${id}`, { method: 'PATCH', body: payload, token });
  },
  remove(token, id) {
    return api(`/expenses/${id}`, { method: 'DELETE', token });
  },
  bulkGeneral(token, rows){
    return api('/expenses/bulk-general', { method:'POST', body:{ rows }, token })
  }
}


export const IncomeAPI = {
  list(token){ return api('/income', { token }); },
  create(token, payload){ return api('/income', { method: 'POST', body: payload, token }); },
  update(token, id, payload){ return api(`/income/${id}`, { method: 'PATCH', body: payload, token }); },
  remove(token, id){ return api(`/income/${id}`, { method: 'DELETE', token }); }
}

export const DocumentsAPI = {
  list(token){ return api('/documents', { token }); },
  meta(token, key){ return api(`/documents/${key}`, { token }); },
  downloadUrl(token, key){
    const q = token ? `?token=${encodeURIComponent(token)}` : '';
    return `${API_BASE}/documents/${key}/download${q}`;
  },
  async downloadBlob(token, key){
    const res = await fetch(`${API_BASE}/documents/${key}/download`, {
      method: 'GET',
      headers: token ? { 'Authorization': 'Bearer '+token } : {}
    })
    if (!res.ok) throw new Error('Download failed')
    return await res.blob()
  },
  async upload(token, key, { name, dataUrl }){
    return api(`/documents/${key}`, { method: 'POST', body: { name, dataUrl }, token });
  },
  remove(token, key){ return api(`/documents/${key}`, { method:'DELETE', token }) }
}

// Super Admin helpers
export const AppControlAPI = {
  get(token){ return api('/app-control', { token }) },
  getRoles(token){ return api('/app-control/roles', { token }) },
  setRoles(token, roles){ return api('/app-control/roles', { method:'POST', body:{ roles }, token }) },
  setConfig(token, config){ return api('/app-control/config', { method:'POST', body: config, token }) },
  resetDemo(token){ return api('/app-control/reset-demo', { method:'POST', token }) },
  getBackupConfig(token){ return api('/app-control/backup-config', { token }) },
  setBackupConfig(token, payload){ return api('/app-control/backup-config', { method:'POST', body: payload, token }) },
  runBackup(token){ return api('/app-control/backup-run', { method:'POST', token }) }
}

export const ActivityAPI = {
  list(token){ return api('/activity', { token }) },
  revert(token, id){ return api(`/activity/revert/${id}`, { method:'POST', token }) }
}
