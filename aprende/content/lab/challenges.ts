/**
 * Retos del laboratorio SQL. Cada uno se califica ejecutando la consulta de la persona y la
 * solución sobre la base de la tienda (content/lab/tienda.ts) y comparando los resultados:
 * no importan los nombres ni el orden de las columnas, ni si escribes 1500 o 1500.00.
 *
 * - ordered: el orden de las filas importa (el reto lo pide). orderKey indica las columnas
 *   que definen ese orden; las pruebas verifican que no haya empates que lo vuelvan ambiguo.
 * - Para agregar un reto: copia uno, cambia el id (único) y corre `npm test`.
 */

export type LabLevel = 'basico' | 'intermedio' | 'avanzado'

export type LabChallenge = {
  id: string
  level: LabLevel
  title: string
  /** Enunciado (admite **negritas** y `código`). */
  prompt: string
  hint: string
  solution: string
  ordered: boolean
  orderKey?: number[]
  xp: number
  /** Texto inicial del editor. */
  starter: string
  concepts: string[]
}

export const LAB_LEVELS: { level: LabLevel; title: string; description: string }[] = [
  { level: 'basico', title: 'Básico', description: 'SELECT, WHERE, ORDER BY, DISTINCT y NULL' },
  { level: 'intermedio', title: 'Intermedio', description: 'Agregados, GROUP BY, HAVING y JOIN' },
  { level: 'avanzado', title: 'Avanzado', description: 'Funciones de ventana, CTE y análisis' },
]

export const LAB_CHALLENGES: LabChallenge[] = [
  // ───────────── Básico ─────────────
  {
    id: 'todos-los-clientes',
    level: 'basico',
    title: 'Conoce a los clientes',
    prompt: 'Lista el **nombre** y la **ciudad** de todos los clientes.',
    hint: 'Escribe las columnas después de SELECT, separadas por una coma, y la tabla después de FROM.',
    solution: 'SELECT nombre, ciudad\nFROM clientes;',
    ordered: false,
    xp: 10,
    starter: 'SELECT \nFROM clientes;',
    concepts: ['SELECT', 'FROM'],
  },
  {
    id: 'productos-caros',
    level: 'basico',
    title: 'Productos de más de Q1,000',
    prompt: 'Muestra el **nombre** y el **precio** de los productos que cuestan **más de Q1,000**.',
    hint: 'Filtra con WHERE precio > 1000 (los números van sin comillas).',
    solution: 'SELECT nombre, precio\nFROM productos\nWHERE precio > 1000;',
    ordered: false,
    xp: 10,
    starter: 'SELECT nombre, precio\nFROM productos\n',
    concepts: ['WHERE'],
  },
  {
    id: 'clientes-guatemala',
    level: 'basico',
    title: 'Clientes de la capital',
    prompt: '¿Quiénes viven en la ciudad de **Guatemala**? Muestra solo su **nombre**.',
    hint: "El texto va entre comillas simples: WHERE ciudad = 'Guatemala'.",
    solution: "SELECT nombre\nFROM clientes\nWHERE ciudad = 'Guatemala';",
    ordered: false,
    xp: 10,
    starter: 'SELECT nombre\nFROM clientes\n',
    concepts: ['WHERE', 'texto'],
  },
  {
    id: 'top-5-productos',
    level: 'basico',
    title: 'Los 5 más caros',
    prompt: 'Muestra el **nombre** y el **precio** de los **5 productos más caros**, del más caro al más barato.',
    hint: 'Ordena con ORDER BY precio DESC y quédate con las primeras filas usando LIMIT 5.',
    solution: 'SELECT nombre, precio\nFROM productos\nORDER BY precio DESC\nLIMIT 5;',
    ordered: true,
    orderKey: [1],
    xp: 10,
    starter: 'SELECT nombre, precio\nFROM productos\n',
    concepts: ['ORDER BY', 'LIMIT'],
  },
  {
    id: 'ciudades',
    level: 'basico',
    title: 'Ciudades sin repetir',
    prompt: 'Lista las **ciudades** donde hay clientes, **sin repetir**, sin incluir a quienes no tienen ciudad registrada.',
    hint: 'DISTINCT elimina repetidos. Para excluir los vacíos usa WHERE ciudad IS NOT NULL.',
    solution: 'SELECT DISTINCT ciudad\nFROM clientes\nWHERE ciudad IS NOT NULL;',
    ordered: false,
    xp: 10,
    starter: 'SELECT \nFROM clientes\n',
    concepts: ['DISTINCT', 'NULL'],
  },
  {
    id: 'sin-ciudad',
    level: 'basico',
    title: 'Datos incompletos',
    prompt: 'Encuentra el **nombre** de los clientes que **no tienen ciudad** registrada.',
    hint: 'NULL no se compara con =. Usa WHERE ciudad IS NULL.',
    solution: 'SELECT nombre\nFROM clientes\nWHERE ciudad IS NULL;',
    ordered: false,
    xp: 10,
    starter: 'SELECT nombre\nFROM clientes\n',
    concepts: ['NULL'],
  },
  {
    id: 'ventas-marzo',
    level: 'basico',
    title: 'Ventas de marzo',
    prompt:
      'Muestra el **id**, la **fecha** y el **total** de las ventas de **marzo de 2026**, de la más antigua a la más reciente.',
    hint: "Las fechas van entre comillas: WHERE fecha BETWEEN '2026-03-01' AND '2026-03-31' y luego ORDER BY fecha.",
    solution: "SELECT id, fecha, total\nFROM ventas\nWHERE fecha BETWEEN '2026-03-01' AND '2026-03-31'\nORDER BY fecha;",
    ordered: true,
    orderKey: [1],
    xp: 10,
    starter: 'SELECT id, fecha, total\nFROM ventas\n',
    concepts: ['BETWEEN', 'fechas', 'ORDER BY'],
  },

  // ───────────── Intermedio ─────────────
  {
    id: 'clientes-por-ciudad',
    level: 'intermedio',
    title: 'Clientes por ciudad',
    prompt:
      '¿Cuántos clientes hay en cada ciudad? Muestra la **ciudad** y la **cantidad** de clientes. Incluye el grupo de los que no tienen ciudad.',
    hint: 'Agrupa con GROUP BY ciudad y cuenta con COUNT(*). Los NULL forman su propio grupo.',
    solution: 'SELECT ciudad, COUNT(*) AS clientes\nFROM clientes\nGROUP BY ciudad;',
    ordered: false,
    xp: 15,
    starter: 'SELECT ciudad, \nFROM clientes\n',
    concepts: ['GROUP BY', 'COUNT'],
  },
  {
    id: 'resumen-ventas',
    level: 'intermedio',
    title: 'Resumen del semestre',
    prompt:
      'En una sola fila, calcula el **número de ventas**, el **total vendido** y el **ticket promedio** (promedio del total por venta).',
    hint: 'Usa COUNT(*), SUM(total) y AVG(total). Puedes redondear con ROUND(AVG(total), 2).',
    solution: 'SELECT COUNT(*) AS ventas,\n       SUM(total) AS vendido,\n       ROUND(AVG(total), 2) AS ticket_promedio\nFROM ventas;',
    ordered: false,
    xp: 15,
    starter: 'SELECT \nFROM ventas;',
    concepts: ['COUNT', 'SUM', 'AVG'],
  },
  {
    id: 'ventas-con-cliente',
    level: 'intermedio',
    title: 'Ventas grandes con nombre',
    prompt:
      'Muestra el **id** de la venta, el **nombre del cliente** y el **total** de las ventas de **más de Q5,000**.',
    hint: 'Une las tablas: FROM ventas v JOIN clientes c ON c.id = v.cliente_id, y filtra con WHERE v.total > 5000.',
    solution: 'SELECT v.id, c.nombre, v.total\nFROM ventas v\nJOIN clientes c ON c.id = v.cliente_id\nWHERE v.total > 5000;',
    ordered: false,
    xp: 15,
    starter: 'SELECT v.id, c.nombre, v.total\nFROM ventas v\n',
    concepts: ['JOIN'],
  },
  {
    id: 'clientes-sin-compras',
    level: 'intermedio',
    title: 'Clientes que no han comprado',
    prompt: 'Encuentra el **nombre** de los clientes que **nunca han comprado**.',
    hint: 'Con LEFT JOIN ventas se conservan todos los clientes; los que no tienen ventas quedan con v.id IS NULL.',
    solution: 'SELECT c.nombre\nFROM clientes c\nLEFT JOIN ventas v ON v.cliente_id = c.id\nWHERE v.id IS NULL;',
    ordered: false,
    xp: 15,
    starter: 'SELECT c.nombre\nFROM clientes c\n',
    concepts: ['LEFT JOIN', 'NULL'],
  },
  {
    id: 'buenos-clientes',
    level: 'intermedio',
    title: 'Los mejores clientes',
    prompt: 'Muestra el **nombre** y el **total comprado** de los clientes que han gastado **más de Q9,000** en total.',
    hint: 'Agrupa por cliente con GROUP BY y filtra los grupos con HAVING SUM(v.total) > 9000 (WHERE no sirve para agregados).',
    solution:
      'SELECT c.nombre, SUM(v.total) AS comprado\nFROM clientes c\nJOIN ventas v ON v.cliente_id = c.id\nGROUP BY c.id, c.nombre\nHAVING SUM(v.total) > 9000;',
    ordered: false,
    xp: 15,
    starter: 'SELECT c.nombre, SUM(v.total) AS comprado\nFROM clientes c\nJOIN ventas v ON v.cliente_id = c.id\n',
    concepts: ['GROUP BY', 'HAVING'],
  },
  {
    id: 'vendido-por-categoria',
    level: 'intermedio',
    title: 'Ventas por categoría',
    prompt:
      '¿Cuánto se vendió en cada **categoría**? Muestra la **categoría** y el **total** (cantidad × precio_unitario), de mayor a menor.',
    hint: 'Une detalle_venta con productos, agrupa por p.categoria y suma d.cantidad * d.precio_unitario. Ordena con ORDER BY ... DESC.',
    solution:
      'SELECT p.categoria, SUM(d.cantidad * d.precio_unitario) AS vendido\nFROM detalle_venta d\nJOIN productos p ON p.id = d.producto_id\nGROUP BY p.categoria\nORDER BY vendido DESC;',
    ordered: true,
    orderKey: [1],
    xp: 15,
    starter: 'SELECT p.categoria, \nFROM detalle_venta d\nJOIN productos p ON p.id = d.producto_id\n',
    concepts: ['JOIN', 'GROUP BY', 'cálculos'],
  },
  {
    id: 'ventas-por-mes',
    level: 'intermedio',
    title: 'Ventas por mes',
    prompt: 'Muestra el **mes** (como número del 1 al 6) y el **total vendido** en cada mes, en orden de mes.',
    hint: 'EXTRACT(MONTH FROM fecha) devuelve el número del mes. Agrupa por ese valor y ordénalo.',
    solution:
      'SELECT EXTRACT(MONTH FROM fecha) AS mes, SUM(total) AS vendido\nFROM ventas\nGROUP BY mes\nORDER BY mes;',
    ordered: true,
    orderKey: [0],
    xp: 15,
    starter: 'SELECT EXTRACT(MONTH FROM fecha) AS mes, \nFROM ventas\n',
    concepts: ['fechas', 'GROUP BY'],
  },

  // ───────────── Avanzado ─────────────
  {
    id: 'producto-estrella',
    level: 'avanzado',
    title: 'El producto estrella',
    prompt: '¿Qué producto vendió más **unidades**? Muestra su **nombre** y el total de **unidades** vendidas.',
    hint: 'Suma d.cantidad por producto, ordena de mayor a menor y quédate con la primera fila (LIMIT 1).',
    solution:
      'SELECT p.nombre, SUM(d.cantidad) AS unidades\nFROM detalle_venta d\nJOIN productos p ON p.id = d.producto_id\nGROUP BY p.id, p.nombre\nORDER BY unidades DESC\nLIMIT 1;',
    ordered: false,
    xp: 20,
    starter: 'SELECT p.nombre, SUM(d.cantidad) AS unidades\nFROM detalle_venta d\n',
    concepts: ['JOIN', 'GROUP BY', 'LIMIT'],
  },
  {
    id: 'ranking-clientes',
    level: 'avanzado',
    title: 'Ranking de clientes',
    prompt:
      'Para los clientes con compras, muestra el **nombre**, su **total comprado** y su **posición** en el ranking (1 = quien más compró) usando una función de ventana.',
    hint: 'RANK() OVER (ORDER BY SUM(v.total) DESC) calcula la posición después de agrupar por cliente.',
    solution:
      'SELECT c.nombre,\n       SUM(v.total) AS comprado,\n       RANK() OVER (ORDER BY SUM(v.total) DESC) AS posicion\nFROM clientes c\nJOIN ventas v ON v.cliente_id = c.id\nGROUP BY c.id, c.nombre;',
    ordered: false,
    xp: 20,
    starter: 'SELECT c.nombre,\n       SUM(v.total) AS comprado,\n       \nFROM clientes c\nJOIN ventas v ON v.cliente_id = c.id\nGROUP BY c.id, c.nombre;',
    concepts: ['funciones de ventana', 'RANK'],
  },
  {
    id: 'acumulado-enero',
    level: 'avanzado',
    title: 'Ventas acumuladas',
    prompt:
      'Muestra cada venta de **enero de 2026** con su **fecha**, su **total** y el **acumulado** del mes hasta esa venta, en orden de fecha.',
    hint: 'SUM(total) OVER (ORDER BY fecha) va sumando fila por fila. Filtra enero con WHERE y ordena por fecha.',
    solution:
      "SELECT fecha, total,\n       SUM(total) OVER (ORDER BY fecha) AS acumulado\nFROM ventas\nWHERE fecha BETWEEN '2026-01-01' AND '2026-01-31'\nORDER BY fecha;",
    ordered: true,
    orderKey: [0],
    xp: 20,
    starter: "SELECT fecha, total,\n       \nFROM ventas\nWHERE fecha BETWEEN '2026-01-01' AND '2026-01-31'\nORDER BY fecha;",
    concepts: ['funciones de ventana', 'acumulados'],
  },
  {
    id: 'sobre-el-promedio',
    level: 'avanzado',
    title: 'Por encima del promedio',
    prompt:
      'Usando una CTE (`WITH`), muestra el **nombre** y el **total comprado** de los clientes cuyo total está **por encima del promedio** de los clientes que han comprado.',
    hint: 'Primero calcula el total por cliente en una CTE (WITH totales AS (...)) y luego filtra con WHERE comprado > (SELECT AVG(comprado) FROM totales).',
    solution:
      'WITH totales AS (\n  SELECT c.nombre, SUM(v.total) AS comprado\n  FROM clientes c\n  JOIN ventas v ON v.cliente_id = c.id\n  GROUP BY c.id, c.nombre\n)\nSELECT nombre, comprado\nFROM totales\nWHERE comprado > (SELECT AVG(comprado) FROM totales);',
    ordered: false,
    xp: 20,
    starter: 'WITH totales AS (\n  \n)\nSELECT nombre, comprado\nFROM totales\n',
    concepts: ['CTE', 'subconsultas'],
  },
]

export function getChallenge(id: string) {
  return LAB_CHALLENGES.find((c) => c.id === id) ?? null
}
