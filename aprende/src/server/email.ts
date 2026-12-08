import 'server-only'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

export type Email = { to: string; subject: string; text: string; html: string }

/** Últimos correos "enviados" sin proveedor (los leen las pruebas). */
export const sentEmails: (Email & { at: Date })[] = []

/**
 * Envía un correo.
 * - Con RESEND_API_KEY usa Resend (https://resend.com), con EMAIL_FROM como remitente.
 * - Sin proveedor, fuera de producción lo muestra en la consola y lo deja en una bandeja local
 *   (EMAIL_OUTBOX_DIR, por defecto .data/outbox): útil para desarrollar y para las pruebas.
 *   En producción solo se escribe en la bandeja si EMAIL_OUTBOX_DIR está definido.
 */
export async function sendEmail(msg: Email) {
  const key = process.env.RESEND_API_KEY
  if (key) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'Aprende <onboarding@resend.dev>',
        to: [msg.to],
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      }),
    })
    if (!res.ok) throw new Error(`Resend respondió ${res.status}: ${(await res.text()).slice(0, 300)}`)
    return
  }

  sentEmails.push({ ...msg, at: new Date() })
  if (sentEmails.length > 50) sentEmails.shift()
  if (process.env.NODE_ENV === 'production') {
    console.warn('[correo] No hay proveedor configurado (RESEND_API_KEY): el correo no salió del servidor.')
  } else {
    console.info(`[correo] Para: ${msg.to}\n[correo] Asunto: ${msg.subject}\n${msg.text}`)
  }
  // La bandeja en disco guarda enlaces de un solo uso: en producción solo se usa si se pide explícitamente.
  const dir = process.env.EMAIL_OUTBOX_DIR || (process.env.NODE_ENV === 'production' ? '' : path.resolve('.data/outbox'))
  if (!dir) return
  try {
    await mkdir(dir, { recursive: true })
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`
    await writeFile(path.join(dir, name), JSON.stringify({ ...msg, at: new Date().toISOString() }, null, 2))
  } catch {
    // Sin disco con escritura (p. ej. en Vercel): no pasa nada.
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Plantilla simple con un botón, legible también como texto plano. */
export function buttonEmail(opts: { to: string; subject: string; intro: string; button: string; url: string; outro: string }): Email {
  const text = `${opts.intro}\n\n${opts.button}: ${opts.url}\n\n${opts.outro}\n\n— Aprende`
  const html = `<!doctype html><html><body style="margin:0;background:#f5f5fb;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1f1d2e">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:480px;background:#fff;border-radius:20px;padding:28px" cellpadding="0" cellspacing="0"><tr><td>
<p style="font-size:22px;font-weight:800;margin:0 0 16px">Aprende</p>
<p style="font-size:16px;line-height:1.5;margin:0 0 24px">${esc(opts.intro)}</p>
<p style="margin:0 0 24px"><a href="${esc(opts.url)}" style="display:inline-block;background:#6a4ce6;color:#fff;text-decoration:none;font-weight:800;padding:14px 22px;border-radius:14px">${esc(opts.button)}</a></p>
<p style="font-size:14px;line-height:1.5;color:#6b6880;margin:0">${esc(opts.outro)}</p>
</td></tr></table></td></tr></table></body></html>`
  return { to: opts.to, subject: opts.subject, text, html }
}
