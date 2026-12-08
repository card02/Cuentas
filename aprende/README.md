# Aprende

App de aprendizaje estilo Duolingo para practicar **Power BI, consultas SQL, ETL, modelado dimensional, tableros, Claude, Claude Code y MCP** con lecciones cortas, diagramas y ejercicios interactivos. Está pensada primero para el **celular** (se puede instalar como app desde el navegador) y también se ve bien en la computadora.

Es un apartado propio dentro de este repositorio (`aprende/`), separado de *Mis Cuentas*, para que crezca poco a poco con más temas.

## Qué incluye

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
├── scripts/db-setup.ts    Migraciones + carga de contenido
├── src/
│   ├── app/               Páginas (landing, login, aprende, lección, practicar, repaso, laboratorio, glosario, perfil) y API REST (/api/...)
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
