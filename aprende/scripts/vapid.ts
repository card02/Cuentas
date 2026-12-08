/**
 * Genera las claves VAPID para las notificaciones push (se hace una sola vez).
 *
 *   npm run vapid
 *
 * Copia el resultado a tu .env.local (en local) o a las variables de entorno de Vercel.
 * La clave privada es secreta: no la subas al repositorio.
 */
import webpush from 'web-push'

const { publicKey, privateKey } = webpush.generateVAPIDKeys()
console.log(`VAPID_PUBLIC_KEY=${publicKey}`)
console.log(`VAPID_PRIVATE_KEY=${privateKey}`)
console.log('VAPID_SUBJECT=mailto:tu-correo@ejemplo.com')
