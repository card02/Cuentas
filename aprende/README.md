# Aprende

App de aprendizaje estilo Duolingo para practicar **Power BI, consultas SQL, ETL, modelado dimensional, tableros, Claude, Claude Code y MCP** con lecciones cortas, diagramas y ejercicios interactivos. Está pensada primero para el **celular** (se puede instalar como app desde el navegador) y también se ve bien en la computadora.

Es un apartado propio dentro de este repositorio (`aprende/`), separado de *Mis Cuentas*, para que crezca poco a poco con más temas.

## Qué incluye

### Fase 3: crecer sin tocar código

- **Editor de contenido** dentro de la app (`/admin`, solo administradores): crea temas (área, icono, color), lecciones y sus pasos con un formulario para cada tipo de ejercicio, sube imágenes, reordena, publica o deja como borrador, mira la **vista previa** tal como la verá un alumno y **restaura** la versión original de una lección incluida en la app. Lo editado aquí se respeta aunque se recargue el contenido del código.
- **Iniciar sesión con Google** (o conectar Google a tu cuenta desde el perfil) y **recuperar la contraseña por correo** con un enlace de un solo uso.
- **Recordatorios de racha**: una notificación al día, a la hora que elijas, solo si ese día todavía no practicaste.
- **Modo sin conexión**: descarga un tema y practícalo sin internet (en el avión, en el metro). Tu avance se guarda en el teléfono y se suma a tu XP y racha al volver la conexión, contando el día en que lo hiciste.

### Fase 2: practicar más allá de las lecciones

- **Laboratorio SQL**: un Postgres de verdad corre dentro del navegador (también en el celular) con la base de una tienda (clientes, productos, ventas y su detalle). 18 retos en tres niveles, de `SELECT` a funciones de ventana y CTE, con pista, resultado esperado y solución después de dos intentos. Se califica comparando tu resultado con el de la solución, así que vale cualquier consulta correcta (sin importar el orden ni el nombre de las columnas). Los errores de Postgres se explican en español y hay una **consulta libre** donde puedes hacer lo que quieras: los cambios se deshacen solos.
- **Repaso inteligente** (repetición espaciada): cada ejercicio respondido entra a una "caja"; si lo fallas vuelve en el siguiente repaso y si lo aciertas vuelve cada vez más tarde (1, 3, 7, 14 y 30 días). Cuando estás al día puedes hacer **práctica extra** con lo que hace más tiempo no ves.
- **17 logros e insignias** (racha, lecciones perfectas, temas completos, XP, nivel, retos SQL y repasos) con su avance en el perfil y aviso al desbloquearlos.
- **Nueva sección Practicar** en el menú, aviso de repasos pendientes en el inicio. El XP, la racha y la meta diaria suman lecciones, repasos y retos.
- **Más lecciones**: DAX avanzado y Power Query paso a paso (Power BI), el tema nuevo **Modelado dimensional** (granularidad, SCD tipo 1 y 2, estrella vs. copo de nieve y otros patrones) y **Claude para análisis de datos**.
- **Pruebas de punta a punta** con Playwright en un celular emulado, también en CI.

### Fase 1: la base

- **Cuenta propia**: registro e inicio de sesión con usuario o correo, sesiones seguras de 30 días.
- **Perfil**: foto (se recorta y comprime en el celular antes de subirla), nombre, usuario, correo y "sobre mí"; cambio de contraseña, meta diaria, tema claro/oscuro y zona horaria.
- **8 temas, 31 lecciones y 240 pasos** con 20 diagramas propios:
  Power BI · Consultas SQL · ETL · Modelado dimensional · Tableros · Claude · Claude Code · MCP.
- **6 tipos de ejercicio**: opción múltiple, verdadero/falso, completar la consulta, ordenar pasos, emparejar conceptos y tarjetas de concepto con imagen o código.
- **Como Duolingo**: ruta de lecciones que se desbloquean en orden, los ejercicios fallados vuelven a salir al final de la lección, XP, niveles, racha diaria, meta diaria, actividad de la semana y celebración al terminar.
- **Glosario** con búsqueda de todos los conceptos vistos.
- Modo oscuro, se puede usar con teclado y está adaptada a pantallas desde 320 px.

## Tecnologías

| Capa | Elección |
|---|---|
| Framework (frontend + backend) | **Next.js 16** (App Router, React 19, TypeScript) |
| Diseño | **Tailwind CSS 4** + componentes estilo **shadcn/ui** (Radix UI), íconos Lucide, fuente Nunito |
| Base de datos | **PostgreSQL** con **Drizzle ORM** (en tu computadora: **PGlite**, un Postgres embebido sin instalar nada) |
| Laboratorio SQL | **PGlite** (Postgres compilado a WebAssembly) dentro de un **Web Worker** del navegador |
| Autenticación | Sesiones propias: contraseña con scrypt, cookie httpOnly, token guardado como hash |
| Pruebas | **Vitest** (lógica, contenido, retos SQL y backend sobre Postgres en memoria) y **Playwright** (de punta a punta en un celular emulado) |
| Publicación sugerida | **Vercel** (app) + **Neon** (Postgres gratis) |

El porqué de cada elección está en [docs/ESTUDIO-TECNOLOGIAS.md](docs/ESTUDIO-TECNOLOGIAS.md), junto con las fases siguientes.

## Usarla en tu computadora

Requisitos: Node.js 22 o más reciente.

```bash
cd aprende
npm install
npm run dev
```

Abre <http://localhost:3000>, crea tu cuenta y listo. La primera vez se crea la base local en `aprende/.data/` (no se sube a GitHub) y se cargan las lecciones. Para probarla desde tu celular en la misma red wifi, deja corriendo `npm run dev` y abre `http://<IP-de-tu-computadora>:3000` (por ejemplo `http://192.168.1.50:3000`). Si tu red usa otra IP, agrégala en `ALLOWED_DEV_ORIGINS` dentro de `.env.local` (copia `.env.example`).

Otros comandos:

| Comando | Para qué |
|---|---|
| `npm test` | Pruebas (contenido, calificación de ejercicios, XP/rachas y API con base en memoria) |
| `npm run e2e` | Pruebas de punta a punta en un celular emulado (compila antes con `npm run build`; la primera vez instala el navegador con `npx playwright install chromium`) |
| `npm run typecheck` | Revisión de tipos |
| `npm run build` y `npm start` | Versión de producción |
| `npm run db:setup` | Aplica migraciones y recarga las lecciones (lo hace solo `npm run dev`) |
| `npm run db:generate` | Genera una migración nueva después de cambiar `src/server/db/schema.ts` |
| `npm run db:studio` | Explorador visual de la base (Drizzle Studio) |
| `npm run admin -- <usuario o correo>` | Da el rol de administrador (editor de contenido). Con `--quitar` lo quita. Con la base local, detén `npm run dev` antes |
| `npm run vapid` | Genera las claves para las notificaciones push (una sola vez) |

En tu computadora, sin configurar nada más: los correos (recuperar contraseña) aparecen en la consola de `npm run dev` y en `.data/outbox/`; el botón de Google y los recordatorios se muestran cuando agregas sus variables en `.env.local` (están explicadas en `.env.example`).

## Publicarla en internet (Vercel + Neon, plan gratis)

1. **Base de datos en Neon** — crea una cuenta en <https://neon.com>, un proyecto (elige la región más cercana, por ejemplo *AWS US East*) y copia la *connection string* (`postgresql://...?sslmode=require`).
2. **App en Vercel** — en <https://vercel.com> elige *Add New → Project* e importa este repositorio de GitHub.
   - **Root Directory**: `aprende` (importante, porque el repositorio también tiene *Mis Cuentas*).
   - **Environment Variables**: `DATABASE_URL` = la connection string de Neon. Opcional: `DEFAULT_TIMEZONE` (por defecto `America/Guatemala`).
3. **Deploy**. Al compilar se aplican las migraciones y se cargan las lecciones automáticamente. Cada vez que hagas *push* a `main`, Vercel publica la nueva versión.
4. **Hazte administrador**: crea tu cuenta en la app y, desde tu computadora, corre `DATABASE_URL="<la de Neon>" npm run admin -- tu-usuario`. En tu perfil aparece **Editor de contenido**.

### Funciones de la fase 3 (opcionales)

Todas se activan con variables de entorno en Vercel (*Settings → Environment Variables*); sin ellas la app funciona igual y simplemente no muestra esa opción.

| Función | Qué configurar |
|---|---|
| Enlaces correctos en correos y Google | `APP_URL` = tu dirección pública, p. ej. `https://aprende.vercel.app` (en Vercel, si falta, se usa el dominio de producción) |
| Recuperar contraseña | Crea una cuenta en [Resend](https://resend.com), verifica tu dominio y define `RESEND_API_KEY` y `EMAIL_FROM` |
| Iniciar sesión con Google | En [Google Cloud](https://console.cloud.google.com) → *APIs y servicios → Credenciales* crea un **ID de cliente de OAuth** (aplicación web) con el URI de redirección `<APP_URL>/api/auth/google/callback`. Define `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` |
| Recordatorios | Corre `npm run vapid` y copia `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT`. Define también `CRON_SECRET` (un valor largo y aleatorio) |

**Cron de los recordatorios**: algo debe llamar cada hora a `/api/cron/recordatorios` con el encabezado `Authorization: Bearer <CRON_SECRET>`. Ya viene un workflow de GitHub Actions (`.github/workflows/aprende-recordatorios.yml`): en el repositorio, en *Settings → Secrets and variables → Actions*, crea la variable `APRENDE_URL` (tu dirección) y el secreto `APRENDE_CRON_SECRET` (el mismo `CRON_SECRET`). Si usas Vercel Pro, también puedes usar *Vercel Cron* con esa ruta.

En el iPhone, las notificaciones funcionan cuando la app está agregada a la pantalla de inicio (Compartir → Agregar a inicio).

Recomendación: define `DATABASE_URL` solo para el entorno **Production** en Vercel. Si quieres probar ramas (*Preview*), crea una rama de base de datos en Neon y úsala en ese entorno para no mezclar datos de prueba con los tuyos.

Cualquier otro Postgres (Supabase, Render, Railway o uno propio) funciona igual: solo cambia `DATABASE_URL`.

## Agregar o editar lecciones

La forma más fácil es el **editor de contenido** de la app (`/admin`): ahí creas temas y lecciones, eliges el tipo de cada paso, subes imágenes (PNG, JPG, WebP o SVG de hasta 1 MB) y publicas cuando esté lista. Las lecciones nuevas nacen como borrador y solo las ves tú; para publicarlas necesitan al menos un ejercicio y que todos los pasos estén completos.

Las lecciones incluidas en la app viven como código en `content/` (con tipos y revisadas por las pruebas), y se cargan a la base al iniciar en local o al desplegar. Si editas una de ellas en el editor, se queda tu versión (hasta que pulses *Restaurar original*); si cambias el orden o agregas lecciones a un tema, ese tema conserva el orden del editor y las lecciones nuevas del código se agregan al final.

Para agregar lecciones como código:

1. Copia un tema existente de `content/topics/` (por ejemplo `etl.ts`) y edítalo.
2. Agrégalo a la lista `topics` de `content/index.ts`. Para un área nueva (por ejemplo *Python*), agrégala a `areas`.
3. Si usa imágenes, guárdalas en `public/ilustraciones/` (SVG recomendado).
4. Corre `npm test`: avisa si falta una imagen, si una respuesta no coincide con las opciones, etc.

Tipos de paso disponibles: `concept`, `choice`, `truefalse`, `fill` (usa `___` para cada espacio), `order` y `match`. Los ejemplos de cada uno están en `content/topics/sql.ts`. En los textos puedes usar `**negrita**`, `` `código` ``, viñetas con `- ` y listas numeradas con `1. `.

Las tarjetas de concepto aparecen solas en el **glosario** y los ejercicios entran al **repaso inteligente** en cuanto alguien completa la lección.

## Agregar retos al laboratorio SQL

- La base de la tienda (tablas y datos) está en `content/lab/tienda.ts`.
- Los retos están en `content/lab/challenges.ts`: cada uno tiene enunciado, pista, solución y XP. Si el orden de las filas importa, marca `ordered: true` e indica en `orderKey` las columnas que definen ese orden.
- `npm test` ejecuta cada solución sobre la base, revisa que el orden no sea ambiguo y que una consulta cualquiera no la apruebe por accidente.

## Estructura

```
aprende/
├── content/               Lecciones (temas, pasos, ejercicios) — se cargan a la base
│   └── lab/               Base de la tienda y retos del laboratorio SQL
├── drizzle/               Migraciones SQL generadas
├── e2e/                   Pruebas de punta a punta (Playwright)
├── public/ilustraciones/  Diagramas SVG de las lecciones
├── public/sw.js           Service worker: notificaciones y modo sin conexión
├── scripts/               db-setup (migraciones + contenido), admin (rol de editor), vapid (claves push)
├── src/
│   ├── app/               Páginas (landing, login, aprende, lección, practicar, repaso, laboratorio, glosario, perfil, sin-conexion, admin) y API REST (/api/...)
│   ├── components/        UI: botones, tarjetas, reproductor de lecciones, perfil, navegación
│   ├── lib/               Lógica compartida: calificación de ejercicios, XP, rachas, repaso, logros, motor SQL del navegador
│   └── server/            Base de datos (esquema Drizzle), autenticación y servicios
└── tests/                 Pruebas del backend
```

## Seguridad y privacidad

- Contraseñas con scrypt y sal aleatoria; nunca se guardan en texto plano.
- La cookie de sesión es `httpOnly`, `SameSite=Lax` y `Secure` en producción; en la base solo se guarda el hash del token.
- Las peticiones que modifican datos verifican el origen (protección CSRF).
- La foto de perfil se valida por su contenido real (JPEG, PNG o WebP, máx. 512 KB) y solo la ven usuarios con sesión.
- El XP de lecciones y repasos lo calcula el servidor recalificando las respuestas, no el navegador.
- El laboratorio SQL corre completo en tu navegador: tus consultas no llegan al servidor ni tocan la base real, y cada una se ejecuta dentro de una transacción que se deshace. Al resolver un reto, el servidor guarda tu consulta y da el XP una sola vez por reto (como la calificación ocurre en el navegador, alguien con conocimientos técnicos podría hacer trampa con esos pocos XP; para una app de estudio personal es un intercambio razonable).
- **Google**: flujo OAuth con PKCE y `state` en una cookie `httpOnly` de 10 minutos; el `id_token` se valida (emisor, audiencia, vencimiento y correo verificado). Una cuenta de Google solo se une sola a una cuenta existente si ese correo ya se comprobó (por Google o con un enlace de recuperación); si no, hay que entrar con contraseña y conectarla desde el perfil. Así nadie puede registrar un correo ajeno y quedarse con la cuenta de quien luego entre con Google.
- **Recuperar contraseña**: el enlace usa un token aleatorio de 256 bits del que solo se guarda el hash, vence en 60 minutos, sirve una sola vez, deja de servir si cambias tu correo y al usarlo se cierran todas tus sesiones. La respuesta es la misma exista o no el correo, y hay que esperar un minuto entre envíos. Los enlaces usan `APP_URL`, no el encabezado `Host` de la petición.
- **Administradores**: el rol solo se da con `npm run admin` (o SQL), nunca desde la app. Todas las rutas `/api/admin` lo verifican en el servidor y las páginas `/admin` responden "no encontrado" a los demás.
- **Imágenes del editor**: se acepta el tipo real del archivo (no el que dice el navegador), máximo 1 MB, y se sirven con `Content-Security-Policy: sandbox` y `nosniff`, así que un SVG no puede ejecutar código. Los pasos solo pueden usar imágenes de la propia app.
- **Notificaciones**: solo se aceptan suscripciones de los servicios de push de los navegadores (Google, Mozilla, Microsoft y Apple), para que el servidor no pueda ser usado para llamar a otros sitios. El cron exige `CRON_SECRET`.
- **Sin conexión**: el service worker guarda solo los archivos de la app, las ilustraciones y la página `/sin-conexion`; nunca las respuestas de la API ni páginas con tus datos. Las lecciones descargadas quedan en el almacenamiento del navegador de ese teléfono. Al sincronizar, el servidor vuelve a calificar las respuestas y solo acepta fechas de hasta 3 días atrás.
