# Aprende

App de aprendizaje estilo Duolingo para practicar **Power BI, consultas SQL, ETL, tableros, Claude, Claude Code y MCP** con lecciones cortas, diagramas y ejercicios interactivos. Está pensada primero para el **celular** (se puede instalar como app desde el navegador) y también se ve bien en la computadora.

Es un apartado propio dentro de este repositorio (`aprende/`), separado de *Mis Cuentas*, para que crezca poco a poco con más temas.

## Qué incluye (Fase 1)

- **Cuenta propia**: registro e inicio de sesión con usuario o correo, sesiones seguras de 30 días.
- **Perfil**: foto (se recorta y comprime en el celular antes de subirla), nombre, usuario, correo y "sobre mí"; cambio de contraseña, meta diaria, tema claro/oscuro y zona horaria.
- **7 temas, 25 lecciones y 182 pasos** con 15 diagramas propios:
  Power BI · Consultas SQL · ETL · Tableros · Claude · Claude Code · MCP.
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
| Autenticación | Sesiones propias: contraseña con scrypt, cookie httpOnly, token guardado como hash |
| Pruebas | Vitest (lógica, contenido y backend sobre Postgres en memoria) |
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
| `npm run typecheck` | Revisión de tipos |
| `npm run build` y `npm start` | Versión de producción |
| `npm run db:setup` | Aplica migraciones y recarga las lecciones (lo hace solo `npm run dev`) |
| `npm run db:generate` | Genera una migración nueva después de cambiar `src/server/db/schema.ts` |
| `npm run db:studio` | Explorador visual de la base (Drizzle Studio) |

## Publicarla en internet (Vercel + Neon, plan gratis)

1. **Base de datos en Neon** — crea una cuenta en <https://neon.com>, un proyecto (elige la región más cercana, por ejemplo *AWS US East*) y copia la *connection string* (`postgresql://...?sslmode=require`).
2. **App en Vercel** — en <https://vercel.com> elige *Add New → Project* e importa este repositorio de GitHub.
   - **Root Directory**: `aprende` (importante, porque el repositorio también tiene *Mis Cuentas*).
   - **Environment Variables**: `DATABASE_URL` = la connection string de Neon. Opcional: `DEFAULT_TIMEZONE` (por defecto `America/Guatemala`).
3. **Deploy**. Al compilar se aplican las migraciones y se cargan las lecciones automáticamente. Cada vez que hagas *push* a `main`, Vercel publica la nueva versión.

Recomendación: define `DATABASE_URL` solo para el entorno **Production** en Vercel. Si quieres probar ramas (*Preview*), crea una rama de base de datos en Neon y úsala en ese entorno para no mezclar datos de prueba con los tuyos.

Cualquier otro Postgres (Supabase, Render, Railway o uno propio) funciona igual: solo cambia `DATABASE_URL`.

## Agregar o editar lecciones

Las lecciones viven como código en `content/` (con tipos y revisadas por las pruebas), y se cargan a la base al iniciar en local o al desplegar.

1. Copia un tema existente de `content/topics/` (por ejemplo `etl.ts`) y edítalo.
2. Agrégalo a la lista `topics` de `content/index.ts`. Para un área nueva (por ejemplo *Python*), agrégala a `areas`.
3. Si usa imágenes, guárdalas en `public/ilustraciones/` (SVG recomendado).
4. Corre `npm test`: avisa si falta una imagen, si una respuesta no coincide con las opciones, etc.

Tipos de paso disponibles: `concept`, `choice`, `truefalse`, `fill` (usa `___` para cada espacio), `order` y `match`. Los ejemplos de cada uno están en `content/topics/sql.ts`.

## Estructura

```
aprende/
├── content/               Lecciones (temas, pasos, ejercicios) — se cargan a la base
├── drizzle/               Migraciones SQL generadas
├── public/ilustraciones/  Diagramas SVG de las lecciones
├── scripts/db-setup.ts    Migraciones + carga de contenido
├── src/
│   ├── app/               Páginas (landing, login, aprende, lección, glosario, perfil) y API REST (/api/...)
│   ├── components/        UI: botones, tarjetas, reproductor de lecciones, perfil, navegación
│   ├── lib/               Lógica compartida: calificación de ejercicios, XP, rachas, validaciones
│   └── server/            Base de datos (esquema Drizzle), autenticación y servicios
└── tests/                 Pruebas del backend
```

## Seguridad y privacidad

- Contraseñas con scrypt y sal aleatoria; nunca se guardan en texto plano.
- La cookie de sesión es `httpOnly`, `SameSite=Lax` y `Secure` en producción; en la base solo se guarda el hash del token.
- Las peticiones que modifican datos verifican el origen (protección CSRF).
- La foto de perfil se valida por su contenido real (JPEG, PNG o WebP, máx. 512 KB) y solo la ven usuarios con sesión.
- El XP lo calcula el servidor recalificando las respuestas, no el navegador.
