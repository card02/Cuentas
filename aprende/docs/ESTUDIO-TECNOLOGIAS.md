# Estudio de tecnologías y plan por fases

Este documento explica qué se eligió para **Aprende** y por qué, qué alternativas se compararon y cómo seguirá creciendo la app.

## 1. Qué necesitábamos

| Necesidad | Qué implica |
|---|---|
| Usarla en el celular, práctica y fácil | Diseño *mobile-first*, botones grandes, que cargue rápido y se pueda instalar como app |
| Entrar con mi usuario y mi foto | Cuentas propias, sesiones seguras, subir y guardar imágenes |
| Base de datos, backend y frontend con framework | Un servidor con API, base relacional y una interfaz moderna |
| Que crezca poco a poco con otros temas | Contenido separado del código de la interfaz, fácil de agregar y revisar |
| Empezar sin gastar | Opciones con plan gratis para publicarla |
| Mantenerla una sola persona | Pocas piezas, un solo lenguaje (TypeScript) en todo el proyecto |

## 2. Comparación y decisiones

### Framework (frontend + backend)

| Opción | A favor | En contra |
|---|---|---|
| **Next.js (App Router)** ✅ | Frontend y API en un solo proyecto y un solo despliegue; páginas renderizadas en el servidor (rápidas en celular); React, igual que *Mis Cuentas*; el más usado y documentado | Más conceptos que un SPA simple |
| Vite (SPA) + API aparte (Express/Fastify/Hono) | Muy simple de entender | Dos proyectos, dos despliegues, CORS y sesiones entre dominios |
| React Router 7 / Remix | Muy buen manejo de formularios | Ecosistema y hosting algo menos directos |
| Nuxt (Vue) / SvelteKit | Excelentes y livianos | Otro lenguaje de componentes distinto al que ya usas |
| App nativa (Flutter / React Native) | Experiencia 100 % nativa | Publicar en tiendas, dos plataformas, más trabajo; no hace falta para lecciones e imágenes |

**Decisión:** Next.js 16 con TypeScript. Para el celular, la app es una **PWA** (se instala desde el navegador, ícono en la pantalla de inicio y pantalla completa). Si algún día se quiere en las tiendas, se puede empaquetar con Capacitor sin reescribirla.

### Base de datos

| Opción | A favor | En contra |
|---|---|---|
| **PostgreSQL** ✅ | Relacional (usuarios, progreso, lecciones se relacionan entre sí), JSONB para ejercicios flexibles, transacciones, gratis en varios proveedores | Requiere un servidor (resuelto con PGlite en local y Neon en la nube) |
| SQLite / Turso | Muy liviano | Menos opciones de hosting gratuito con escritura concurrente |
| MongoDB | Flexible | El progreso y las relaciones encajan mejor en SQL |
| Firebase / Supabase (BaaS) | Auth y storage incluidos | Más dependencia de un proveedor; menos control del backend |

**Decisión:** PostgreSQL. En tu computadora se usa **PGlite** (Postgres real compilado a WebAssembly) para no instalar nada: `npm run dev` crea la base solo. En producción, **Neon** (Postgres administrado con plan gratis que se "apaga" cuando no se usa). Además, como la app enseña SQL, el propio proyecto sirve de ejemplo real.

### ORM

| Opción | A favor | En contra |
|---|---|---|
| **Drizzle ORM** ✅ | Se escribe casi como SQL, tipos automáticos, liviano, migraciones en SQL legible, funciona con PGlite y con `pg` | Menos "magia" que Prisma |
| Prisma | Muy popular, buen tooling | Generación de cliente y motor adicional; más pesado en serverless |
| SQL directo | Control total | Sin tipos ni migraciones organizadas |

### Autenticación

| Opción | A favor | En contra |
|---|---|---|
| **Sesiones propias** ✅ | Simple, sin servicios externos, datos en tu base, fácil de revisar (≈150 líneas) | Login con Google y recuperación por correo hay que agregarlos después |
| Auth.js / Better Auth | Proveedores sociales listos | Más configuración para un solo método (usuario + contraseña) |
| Clerk / Auth0 / Supabase Auth | Todo hecho | Servicio externo, límites del plan, los usuarios viven fuera de tu base |

**Cómo quedó:** contraseña con *scrypt* y sal aleatoria, token aleatorio en cookie `httpOnly` + `SameSite=Lax` (+ `Secure` en producción), en la base solo el hash del token, sesiones de 30 días que se renuevan solas, verificación de origen en cada cambio (CSRF) y un inicio de sesión que no revela si un correo está registrado.

**Fase 3 — Google y recuperación por correo.** Se volvió a comparar contra Auth.js y Better Auth: ambos resuelven Google, pero obligan a migrar usuarios y sesiones a sus tablas y a su forma de manejar cookies. Como solo hacía falta *un* proveedor, se agregó a las sesiones propias con el flujo estándar de OpenID Connect (*authorization code* + PKCE, `state` en cookie `httpOnly`), sin dependencias nuevas. El `id_token` llega directo de Google por HTTPS, así que basta validar emisor, audiencia, vencimiento y correo verificado. Para los correos se eligió **Resend** (API HTTP simple, plan gratis de 3 000 correos al mes y 100 al día); sin clave, en local los correos salen en la consola. Se agregó la idea de **correo comprobado**: Google o un enlace de recuperación lo confirman, y solo entonces una cuenta de Google se une sola a una cuenta existente.

### Foto de perfil

| Opción | A favor | En contra |
|---|---|---|
| **En la base (bytea)** ✅ | Sin servicios extra; el celular recorta y comprime la foto a 320×320 WebP (≈5–40 KB) antes de subirla | No escala a miles de imágenes grandes |
| Almacenamiento de objetos (Vercel Blob, S3, R2) | Ideal a gran escala | Otro servicio, llaves y permisos que administrar |

El servidor valida el tipo real del archivo (no solo la extensión) y limita el tamaño a 512 KB. Si la app crece mucho, se migra a Vercel Blob o R2 sin cambiar la interfaz.

### Diseño (plantilla)

| Opción | A favor | En contra |
|---|---|---|
| **Tailwind CSS 4 + shadcn/ui** ✅ | Componentes accesibles (Radix UI) que se copian al proyecto y se adaptan; licencia MIT; los *blocks* oficiales (login, tableros, perfiles) sirven de plantilla para todo el sitio | Hay que darles personalidad propia |
| Material UI | Muy completo | Se ve "a Google", más pesado |
| Chakra / Mantine | Buenos componentes | Estilo menos flexible para algo tipo juego |

**Plantilla elegida:** la base de componentes y los *blocks* de [shadcn/ui](https://ui.shadcn.com/blocks) (MIT) para formularios, tarjetas, diálogos y navegación, con un estilo propio de app de práctica: botones 3D, ruta de lecciones en zigzag, colores por tema, fuente redondeada Nunito, rachas, XP y celebración al terminar. Todo el arte (íconos, diagramas e ilustraciones) es original o de Lucide (licencia ISC).

### Contenido

Las lecciones se escriben en archivos TypeScript dentro de `content/`: tienen tipos (el editor avisa si falta algo), quedan versionadas en GitHub y las pruebas revisan que cada ejercicio esté bien armado. Al iniciar en local o al desplegar se copian a la base de datos, que es de donde la app las lee. Así, en la Fase 3 un editor web puede escribir directo en la base sin cambiar el resto.

**Fase 3 — Editor de contenido.** Cada tema y lección guarda su origen (`code` o `editor`). La recarga del contenido del código solo pisa lo que sigue siendo `code`; lo que se tocó en el editor se respeta, y se puede *restaurar* la versión del código. Los pasos editados conservan su identificador para no perder el repaso de quien ya los practicó. Las imágenes subidas se guardan en la misma base (tabla `media`, máx. 1 MB) para no depender de otro servicio de archivos; si un día crecen mucho, se pueden mover a un almacenamiento como Vercel Blob o S3 sin cambiar las lecciones (solo la ruta `/api/media/<id>`). Las mismas reglas de validación (zod) corren en el navegador, para avisar mientras se escribe, y en el servidor, antes de guardar.

### Laboratorio SQL (Fase 2)

| Opción | A favor | En contra |
|---|---|---|
| **PGlite en un Web Worker** ✅ | Postgres real (el mismo dialecto que la app) compilado a WebAssembly; corre en el celular sin servidor ni costo; cada persona tiene su copia y no puede dañar nada | La primera vez descarga unos 5 MB comprimidos (después quedan en la caché del navegador) y tarda ~3 s en arrancar |
| SQLite en el navegador (sql.js) | Más liviano | Otro dialecto: lo aprendido no coincide del todo con Postgres |
| Ejecutar en el servidor | Sin descarga extra | Hay que aislar cada consulta (seguridad), limita usuarios a la vez y cuesta dinero |

**Cómo quedó:** el motor corre en un *Web Worker* para no congelar la pantalla. Cada consulta se ejecuta dentro de `BEGIN … ROLLBACK`, con límite de tiempo (si se pasa, se reinicia el motor). Para calificar se ejecuta también la solución y se comparan los resultados como conjuntos de filas: no importa el nombre ni el orden de las columnas, `1500` y `1500.00` cuentan igual y el orden de las filas solo se exige cuando el reto lo pide. Los mensajes de error más comunes de Postgres se traducen al español.

### Repaso inteligente (Fase 2)

Se eligió el sistema **Leitner** (cajas) por ser simple de explicar y de calcular: cada ejercicio respondido guarda su caja; si se acierta sube de caja y vuelve en 1, 3, 7, 14 o 30 días; si se falla vuelve a la caja 0 y sale en el siguiente repaso. Algoritmos como SM‑2 o FSRS ajustan mejor los intervalos, pero necesitan más historia por ejercicio; se pueden adoptar después sin cambiar las tablas (solo la función que calcula la próxima fecha).

### Recordatorios y modo sin conexión (Fase 3)

| Opción | A favor | En contra |
|---|---|---|
| **Web Push estándar (VAPID) + service worker propio** ✅ | Funciona en Android, computadora y iPhone (con la app en la pantalla de inicio, iOS 16.4+); sin servicios de terceros; la librería `web-push` es pequeña | Hay que programar un cron que lo dispare cada hora |
| Firebase Cloud Messaging / OneSignal | Paneles y estadísticas | Otro servicio y otra cuenta; datos de los usuarios fuera de tu base |
| Serwist / next-pwa para el service worker | Estrategias de caché listas | Se integra con el empaquetador (webpack) y Next 16 usa Turbopack; para lo que se necesita, un `sw.js` de ~150 líneas es más fácil de entender |

**Cómo quedó:** un cron llama cada hora a `/api/cron/recordatorios` (protegido con `CRON_SECRET`); a quien ya pasó su hora, en su zona horaria, no practicó ese día y no recibió aviso, se le manda una notificación a cada dispositivo. Las suscripciones que ya no existen se borran solas. El cron puede ser GitHub Actions (incluido) o Vercel Cron (cada hora requiere el plan Pro; el gratuito solo permite una vez al día).

Para el modo sin conexión, el service worker guarda los archivos de la app (*cache first*, porque su nombre cambia con cada versión), las ilustraciones (*stale-while-revalidate*) y una página estática `/sin-conexion`, que se muestra cuando una navegación falla. Los temas descargados y las lecciones terminadas sin internet viven en **IndexedDB**. Al volver la conexión se envían en orden; el servidor las vuelve a calificar y acepta la hora en que se hicieron (hasta 3 días atrás) para que cuenten en la racha de ese día.

### Publicación

| Opción | A favor | En contra |
|---|---|---|
| **Vercel + Neon** ✅ | Creado por los autores de Next.js; despliegue en cada *push*; ambos con plan gratis; Neon tiene ramas de base de datos para probar | Límites del plan gratis (de sobra para uso personal) |
| Render / Railway / Fly.io | Servidor tradicional siempre encendido | Los planes gratis se duermen o tienen crédito limitado |
| Supabase (solo la base) | Postgres + extras | Igual de válido: basta cambiar `DATABASE_URL` |

### Calidad

- **Vitest**: pruebas de calificación de ejercicios, XP, niveles y rachas; validación de todo el contenido; y pruebas del backend (registro, login, sesiones, perfil, foto, desbloqueo de lecciones) sobre un Postgres en memoria.
- **Playwright**: pruebas de punta a punta en un celular emulado (`e2e/`): lección con un error y su repaso, retos del laboratorio SQL, consulta libre, perfil, cerrar y volver a entrar, recuperar la contraseña con el enlace del correo, crear y publicar una lección en el editor, practicar un tema descargado sin internet y sincronizarlo, y que ninguna página se salga de la pantalla a 320 px de ancho.
- **GitHub Actions**: `aprende-ci.yml` revisa tipos, corre las pruebas, compila y ejecuta las pruebas de punta a punta en cada cambio dentro de `aprende/`.

## 3. Fases

### Fase 1 — Base (lista)

- Cuentas, sesiones, perfil con foto, preferencias.
- 7 temas, 25 lecciones, 6 tipos de ejercicio, 15 diagramas.
- Ruta de lecciones, XP, niveles, racha, meta diaria, actividad semanal, glosario.
- PWA instalable, modo oscuro, diseño para celular y escritorio.
- Pruebas, CI y guía de despliegue.

### Fase 2 — Práctica real (lista)

- **Laboratorio SQL en el navegador**: 18 retos en tres niveles y consulta libre contra la base de una tienda (PGlite en el celular, sin servidor), calificados comparando el resultado con el esperado.
- **Repaso inteligente** con repetición espaciada: vuelven los ejercicios fallados y los que tocan según su caja; práctica extra con los que hace más tiempo no se ven.
- **17 logros e insignias** (primera lección, lecciones perfectas, rachas, temas completos, XP, nivel, retos SQL y repasos).
- Más lecciones: DAX avanzado, Power Query paso a paso, el tema nuevo de modelado dimensional (3 lecciones) y Claude para análisis de datos. En total 8 temas, 31 lecciones y 20 diagramas.
- Pruebas de punta a punta con Playwright en CI.

### Fase 3 — Administración y comodidad (lista)

- **Editor de contenido** dentro de la app (rol administrador): temas, lecciones, pasos de los 6 tipos, imágenes, orden, borradores, vista previa y restaurar la versión original.
- **Login con Google** (y conectar Google desde el perfil) y **recuperación de contraseña por correo**.
- **Recordatorios de racha** con notificaciones push, a la hora que cada quien elige.
- **Modo sin conexión**: descargar temas, practicarlos sin internet y sincronizar el avance al volver.

### Fase 4 — Nuevas áreas (siguiente)

- Nuevas áreas, por ejemplo: Python para datos, Excel avanzado, estadística, nube (Azure/Fabric), finanzas personales (conectando con *Mis Cuentas*).
- Estadísticas de aprendizaje más detalladas y exportación del progreso.
- Si hace falta, versión para tiendas de apps con Capacitor.

## 4. Fuentes consultadas

- shadcn/ui — componentes y *blocks*: <https://ui.shadcn.com> · <https://ui.shadcn.com/blocks>
- Next.js — documentación: <https://nextjs.org/docs>
- Web Push en Safari/iPhone (iOS 16.4+): <https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/>
- Librería `web-push`: <https://github.com/web-push-libs/web-push>
- Google — OpenID Connect: <https://developers.google.com/identity/openid-connect/openid-connect>
- Resend: <https://resend.com/docs>
- Vercel Cron Jobs (límites por plan): <https://vercel.com/docs/cron-jobs/usage-and-pricing>
- Drizzle ORM: <https://orm.drizzle.team>
- PGlite: <https://pglite.dev>
- Neon — planes y precios: <https://neon.com/pricing>
- Vercel — documentación: <https://vercel.com/docs>
