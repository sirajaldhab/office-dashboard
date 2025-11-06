export function role(user){ return user?.role || '' }
export function isAdmin(user){ return role(user)==='ADMIN' }
export function isGM(user){ return role(user)==='GM' }
export function isManager(user){ return role(user)==='MANAGER' }
export function isAccountant(user){ return role(user)==='ACCOUNTANT' }
export function isEmployee(user){ return role(user)==='EMPLOYEE' }
export function isSuperAdmin(user){ return role(user)==='SUPER_ADMIN' }

export function canSeeDocuments(user){ return isSuperAdmin(user) || !isEmployee(user) }
export function canSeeIncome(user){ return isSuperAdmin(user) || isAdmin(user) || isGM(user) || isManager(user) || isAccountant(user) }
export function canSeeProjects(user){ return isSuperAdmin(user) || !isEmployee(user) }
export function canSeeUsers(user){ return isSuperAdmin(user) || isAdmin(user) || isGM(user) }
export function canSeeActivity(user){ return isSuperAdmin(user) || isAdmin(user) || isGM(user) }
export function canSeeMaterialDelivery(user){ return isSuperAdmin(user) || isAdmin(user) || isAccountant(user) || isManager(user) || isGM(user) }
export function canModifyMaterials(user){ return isSuperAdmin(user) || isAdmin(user) || isAccountant(user) }
export function canSeeExpenseTotals(user){ return isSuperAdmin(user) || isAdmin(user) || isAccountant(user) || isManager(user) }
export function canCreateProject(user){ return isSuperAdmin(user) || isAdmin(user) || isAccountant(user) }
export function canAddIncome(user){ return isSuperAdmin(user) || isAdmin(user) || isManager(user) || isAccountant(user) }
export function canAddExpense(user){ return isSuperAdmin(user) || !isGM(user) /* GM read-only; others allowed per backend */ }

const ONE_HOUR = 60*60*1000
const TWELVE_HOURS = 12*ONE_HOUR
const DAY = 24*ONE_HOUR

export function canEdit(role, currentUserId, ownerId, createdTs){
  const age = Date.now() - (createdTs||0)
  switch(role){
    case 'SUPER_ADMIN': return true
    case 'ADMIN': return true
    case 'GM': return false
    case 'ACCOUNTANT': return true
    case 'MANAGER': return currentUserId===ownerId && age<=TWELVE_HOURS
    case 'EMPLOYEE': return currentUserId===ownerId && age<=ONE_HOUR
    default: return false
  }
}

export function canDelete(role, currentUserId, ownerId, createdTs){
  const age = Date.now() - (createdTs||0)
  switch(role){
    case 'SUPER_ADMIN': return true
    case 'ADMIN': return true
    case 'GM': return currentUserId===ownerId
    case 'ACCOUNTANT': return false
    case 'MANAGER': return false
    case 'EMPLOYEE': return false
    default: return false
  }
}
