import { emailBackup } from '../utils/backup.js'
import { db } from '../data/store.js'

let timer = null
let lastRunDate = '' // yyyy-mm-dd

function nowLocalHHMM(){
  const d = new Date()
  const hh = String(d.getHours()).padStart(2,'0')
  const mm = String(d.getMinutes()).padStart(2,'0')
  return `${hh}:${mm}`
}

function todayKey(){ return new Date().toISOString().slice(0,10) }

export function startBackupScheduler(){
  if(timer) return
  timer = setInterval(async ()=>{
    try{
      const cfg = db.appControl?.backup || { enabled:false, time:'02:00', emails:[] }
      if(!cfg.enabled) return
      const key = todayKey()
      if(lastRunDate === key) return
      const hhmm = nowLocalHHMM()
      if(hhmm === (cfg.time||'02:00')){
        await emailBackup(db, cfg)
        lastRunDate = key
      }
    }catch(e){
      // swallow errors to avoid affecting app responsiveness
    }
  }, 60 * 1000) // check every minute
}

export function stopBackupScheduler(){
  if(timer){ clearInterval(timer); timer = null }
}
