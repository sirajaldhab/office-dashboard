import fs from 'fs'
import path from 'path'
import { paths } from '../data/persist.js'
import { logActivity } from '../data/store.js'
import { getTransporter } from '../utils/mailer.js'

function ensureDir(p){ if(!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true }) }

function toCSV(rows, headers){
  const cols = headers || (rows.length ? Object.keys(rows[0]) : [])
  const esc = v => {
    if (v===null || v===undefined) return ''
    const s = String(v)
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g,'""') + '"'
    return s
  }
  const out = []
  out.push(cols.join(','))
  for(const r of rows){ out.push(cols.map(c=>esc(r[c])).join(',')) }
  return out.join('\n')
}

function formatDatePart(d){ return d.toISOString().slice(0,10) }

export function buildBackupPayload(db){
  // Flatten materials: nested by projectId
  const materialRows = []
  const mat = db.materials || {}
  for(const projectId of Object.keys(mat)){
    for(const item of mat[projectId]){
      materialRows.push({ projectId, ...item })
    }
  }
  // Prepare datasets (exclude sensitive/internal)
  const datasets = {
    Projects: db.projects || [],
    Expenses: db.expenses || [],
    Incomes: db.incomes || [],
    Materials: materialRows,
    Activity: db.activity || [],
    AccountRequests: db.accountRequests || [],
    DocumentsIndex: Object.keys(db.documents||{}).map(k=>({ key:k }))
  }
  return datasets
}

export function writeBackupFiles(db){
  const datasets = buildBackupPayload(db)
  const today = formatDatePart(new Date())
  const dir = path.join(paths.DATA_DIR, 'backups', today)
  ensureDir(dir)
  const written = []
  for(const [key, rows] of Object.entries(datasets)){
    const csv = toCSV(rows)
    const file = path.join(dir, `${key}.csv`)
    fs.writeFileSync(file, csv)
    written.push(file)
  }
  return { dir, files: written }
}

function xmlEscape(s){
  if(s===null || s===undefined) return ''
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
}

function toSpreadsheetML(nameRowsMap){
  const header = `<?xml version="1.0"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">`
  const footer = `</Workbook>`
  const sheets = []
  for(const [sheetName, rows] of Object.entries(nameRowsMap)){
    const safeName = xmlEscape(sheetName).slice(0,31) || 'Sheet'
    const cols = rows.length ? Object.keys(rows[0]) : []
    const rowXml = []
    // header row
    if(cols.length){
      rowXml.push(`<Row>` + cols.map(c=>`<Cell><Data ss:Type="String">${xmlEscape(c)}</Data></Cell>`).join('') + `</Row>`)
    }
    for(const r of rows){
      const cells = cols.map(c=>{
        const v = r[c]
        if(typeof v === 'number') return `<Cell><Data ss:Type="Number">${v}</Data></Cell>`
        return `<Cell><Data ss:Type="String">${xmlEscape(v)}</Data></Cell>`
      }).join('')
      rowXml.push(`<Row>${cells}</Row>`)
    }
    sheets.push(`<Worksheet ss:Name="${safeName}"><Table>${rowXml.join('')}</Table></Worksheet>`)
  }
  return header + sheets.join('') + footer
}

export function writeWorkbookFile(db){
  const datasets = buildBackupPayload(db)
  const today = formatDatePart(new Date())
  const dir = path.join(paths.DATA_DIR, 'backups', today)
  ensureDir(dir)
  const xml = toSpreadsheetML(datasets)
  const file = path.join(dir, `DailyBackup-${today}.xls`)
  fs.writeFileSync(file, xml, 'utf-8')
  return { dir, file }
}

export async function emailBackup(db, cfg){
  const emails = (cfg?.emails || []).filter(Boolean)
  if(!emails.length) return { skipped: true, reason: 'no_emails' }
  // Persist CSVs for server-side archival
  writeBackupFiles(db)
  // Generate single Excel workbook for email
  const wb = writeWorkbookFile(db)
  const attachments = [{ filename: path.basename(wb.file), path: wb.file }]
  const today = formatDatePart(new Date())
  const t = getTransporter()
  const info = await t.sendMail({
    to: emails.join(','),
    subject: `Daily Backup - ${today}`,
    text: `Attached is the daily backup Excel workbook for ${today} with multiple sheets (Projects, Expenses, Incomes, Materials, Activity, AccountRequests, DocumentsIndex).`,
    attachments
  })
  logActivity('system', 'backup_email_sent', { date: today, recipients: emails, workbook: path.basename(wb.file) })
  return { ok: true, workbook: wb.file, info }
}
