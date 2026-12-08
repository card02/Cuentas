import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'

/** Carpeta donde el servidor de pruebas deja los correos (no hay proveedor configurado). */
export const E2E_OUTBOX = path.resolve('.data/e2e-outbox')

/** Espera el correo más reciente para `to` y lo devuelve. */
export async function waitForEmail(to: string, timeoutMs = 15_000) {
  const until = Date.now() + timeoutMs
  while (Date.now() < until) {
    const files = await readdir(E2E_OUTBOX).catch(() => [] as string[])
    for (const f of files.sort().reverse()) {
      const mail = JSON.parse(await readFile(path.join(E2E_OUTBOX, f), 'utf8')) as { to: string; subject: string; text: string }
      if (mail.to.toLowerCase() === to.toLowerCase()) return mail
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`No llegó ningún correo para ${to}`)
}
