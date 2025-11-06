import nodemailer from 'nodemailer'
import { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM } from '../config/env.js'

let transporter = null

export function getTransporter(){
  if(!transporter){
    if(!SMTP_HOST || !SMTP_FROM){
      // Dev fallback: don't send real emails; log instead
      transporter = nodemailer.createTransport({ jsonTransport: true })
    } else {
      transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_SECURE,
        auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined
      })
    }
  }
  return transporter
}

export async function sendMail({ to, subject, html, text }){
  const t = getTransporter()
  const from = SMTP_FROM || 'no-reply@example.com'
  const info = await t.sendMail({ from, to, subject, html, text })
  if(process.env.NODE_ENV !== 'production'){
    // Log for local testing
    try{ console.log('[DEV EMAIL]', { to, subject, text }) }catch{}
  }
  return info
}
