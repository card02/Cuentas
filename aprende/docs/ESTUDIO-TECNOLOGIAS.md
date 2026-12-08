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

**Cómo quedó:** contraseña con *scrypt* y sal aleatoria, token aleatorio en cookie `httpOnly` + `SameSite=Lax` (+ `Secure` en producción), en la base solo el hash del token, sesiones de 30 días que se renuevan solas, verificación de origen en cada cambio (CSRF) y un inicio de sesión que no revela si un correo está registrado. Para la Fase 3 se puede sumar Better Auth o Auth.js si se quiere login con Google.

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

### Laboratorio SQL (Fase 2)

| Opción | A favor | En contra |
|---|---|---|
| **PGlite en un Web Worker** ✅ | Postgres real (el mismo dialecto que la app) compilado a WebAssembly; corre en el celular sin servidor ni costo; cada persona tiene su copia y no puede dañar nada | La primera vez descarga unos 5 MB comprimidos (después quedan en la caché del navegador) y tarda ~3 s en arrancar |
| SQLite en el navegador (sql.js) | Más liviano | Otro dialecto: lo aprendido no coincide del todo con Postgres |
| Ejecutar en el servidor | Sin descarga extra | Hay que aislar cada consulta (seguridad), limita usuarios a la vez y cuesta dinero |

**Cómo quedó:** el motor corre en un *Web Worker* para no congelar la pantalla. Cada consulta se ejecuta dentro de `BEGIN … ROLLBACK`, con límite de tiempo (si se pasa, se reinicia el motor). Para calificar se ejecuta también la solución y se comparan los resultados como conjuntos de filas: no importa el nombre ni el orden de las columnas, `1500` y `1500.00` cuentan igual y el orden de las filas solo se exige cuando el reto lo pide. Los mensajes de error más comunes de Postgres se traducen al español.

### Repaso inteligente (Fase 2)

Se eligió el sistema **Leitner** (cajas) por ser simple de explicar y de calcular: cada ejercicio respondido guarda su caja; si se acierta sube de caja y vuelve en 1, 3, 7, 14 o 30 días; si se falla vuelve a la caja 0 y sale en el siguiente repaso. Algoritmos como SM‑2 o FSRS ajustan mejor los intervalos, pero necesitan más historia por ejercicio; se pueden adoptar después sin cambiar las tablas (solo la función que calcula la próxima fecha).

### Publicación

| Opción | A favor | En contra |
|---|---|---|
| **Vercel + Neon** ✅ | Creado por los autores de Next.js; despliegue en cada *push*; ambos con plan gratis; Neon tiene ramas de base de datos para probar | Límites del plan gratis (de sobra para uso personal) |
| Render / Railway / Fly.io | Servidor tradicional siempre encendido | Los planes gratis se duermen o tienen crédito limitado |
| Supabase (solo la base) | Postgres + extras | Igual de válido: basta cambiar `DATABASE_URL` |

### Calidad

- **Vitest**: pruebas de calificación de ejercicios, XP, niveles y rachas; validación de todo el contenido; y pruebas del backend (registro, login, sesiones, perfil, foto, desbloqueo de lecciones) sobre un Postgres en memoria.
- **Playwright**: pruebas de punta a punta en un celular emulado (`e2e/`): lección con un error y su repaso, retos del laboratorio SQL, consulta libre, perfil, cerrar y volver a entrar, y que ninguna página se salga de la pantalla a 320 px de ancho.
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

### Fase 3 — Administración y comodidad

- **Editor de contenido** dentro de la app (rol administrador) para crear temas, lecciones e imágenes sin tocar código.
- Login con Google y recuperación de contraseña por correo.
- Recordatorios para no perder la racha (notificaciones push de la PWA).
- Modo sin conexión: descargar lecciones para practicar sin internet.

### Fase 4 — Nuevas áreas

- Nuevas áreas, por ejemplo: Python para datos, Excel avanzado, estadística, nube (Azure/Fabric), finanzas personales (conectando con *Mis Cuentas*).
- Estadísticas de aprendizaje más detalladas y exportación del progreso.
- Si hace falta, versión para tiendas de apps con Capacitor.

## 4. Fuentes consultadas

- shadcn/ui — componentes y *blocks*: <https://ui.shadcn.com> · <https://ui.shadcn.com/blocks>
- Next.js — documentación: <https://nextjs.org/docs>
- Drizzle ORM: <https://orm.drizzle.team>
- PGlite: <https://pglite.dev>
- Neon — planes y precios: <https://neon.com/pricing>
- Vercel — documentación: <https://vercel.com/docs>
