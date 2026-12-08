/**
 * Base de datos de ejemplo del laboratorio SQL: la tienda de tecnología "La Esquina".
 * Se carga en el navegador (PGlite) y en las pruebas, que ejecutan la solución de cada reto.
 * Datos ficticios. 14 clientes (2 sin ciudad y 3 que nunca han comprado), 12 productos,
 * 32 ventas de enero a junio de 2026 y su detalle.
 */

export type LabColumn = { name: string; type: string; note?: string }
export type LabTable = { name: string; description: string; columns: LabColumn[] }

export const TIENDA_TABLES: LabTable[] = [
  {
    name: 'clientes',
    description: 'Personas que se registraron en la tienda.',
    columns: [
      { name: 'id', type: 'integer', note: 'clave primaria' },
      { name: 'nombre', type: 'text' },
      { name: 'ciudad', type: 'text', note: 'puede ser NULL' },
      { name: 'fecha_registro', type: 'date' },
    ],
  },
  {
    name: 'productos',
    description: 'Catálogo con su categoría y precio en quetzales.',
    columns: [
      { name: 'id', type: 'integer', note: 'clave primaria' },
      { name: 'nombre', type: 'text' },
      { name: 'categoria', type: 'text' },
      { name: 'precio', type: 'numeric' },
    ],
  },
  {
    name: 'ventas',
    description: 'Cada compra: quién compró, cuándo y el total.',
    columns: [
      { name: 'id', type: 'integer', note: 'clave primaria' },
      { name: 'cliente_id', type: 'integer', note: '→ clientes.id' },
      { name: 'fecha', type: 'date' },
      { name: 'total', type: 'numeric' },
    ],
  },
  {
    name: 'detalle_venta',
    description: 'Los productos de cada venta (una fila por producto).',
    columns: [
      { name: 'id', type: 'integer', note: 'clave primaria' },
      { name: 'venta_id', type: 'integer', note: '→ ventas.id' },
      { name: 'producto_id', type: 'integer', note: '→ productos.id' },
      { name: 'cantidad', type: 'integer' },
      { name: 'precio_unitario', type: 'numeric' },
    ],
  },
]

export const TIENDA_SQL = `CREATE TABLE clientes (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL,
  ciudad TEXT,
  fecha_registro DATE NOT NULL
);

CREATE TABLE productos (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL,
  categoria TEXT NOT NULL,
  precio NUMERIC(10, 2) NOT NULL
);

CREATE TABLE ventas (
  id INTEGER PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes (id),
  fecha DATE NOT NULL,
  total NUMERIC(10, 2) NOT NULL
);

CREATE TABLE detalle_venta (
  id INTEGER PRIMARY KEY,
  venta_id INTEGER NOT NULL REFERENCES ventas (id),
  producto_id INTEGER NOT NULL REFERENCES productos (id),
  cantidad INTEGER NOT NULL,
  precio_unitario NUMERIC(10, 2) NOT NULL
);

INSERT INTO clientes (id, nombre, ciudad, fecha_registro) VALUES
  (1, 'Ana López', 'Guatemala', '2025-03-14'),
  (2, 'Luis Pérez', 'Antigua', '2025-05-02'),
  (3, 'Sofía Ruiz', 'Cobán', '2025-06-21'),
  (4, 'Carlos Méndez', 'Guatemala', '2025-07-09'),
  (5, 'María García', 'Quetzaltenango', '2025-08-30'),
  (6, 'Jorge Castillo', 'Escuintla', '2025-09-12'),
  (7, 'Lucía Morales', 'Guatemala', '2025-10-05'),
  (8, 'Diego Herrera', 'Antigua', '2025-11-18'),
  (9, 'Valeria Cruz', 'Quetzaltenango', '2025-12-01'),
  (10, 'Andrés Ramírez', NULL, '2026-01-20'),
  (11, 'Paola Díaz', 'Cobán', '2026-02-03'),
  (12, 'Fernando Rojas', 'Guatemala', '2026-02-27'),
  (13, 'Gabriela Ortiz', NULL, '2026-04-11'),
  (14, 'Ricardo Flores', 'Escuintla', '2026-05-30');

INSERT INTO productos (id, nombre, categoria, precio) VALUES
  (1, 'Laptop 14"', 'Computación', 6500.00),
  (2, 'Mouse inalámbrico', 'Accesorios', 150.00),
  (3, 'Teclado mecánico', 'Accesorios', 450.00),
  (4, 'Monitor 24"', 'Computación', 1800.00),
  (5, 'Audífonos Bluetooth', 'Audio', 600.00),
  (6, 'Bocina portátil', 'Audio', 850.00),
  (7, 'Disco SSD 1 TB', 'Almacenamiento', 900.00),
  (8, 'Memoria USB 64 GB', 'Almacenamiento', 90.00),
  (9, 'Silla ergonómica', 'Oficina', 2200.00),
  (10, 'Escritorio', 'Oficina', 1500.00),
  (11, 'Cámara web HD', 'Accesorios', 400.00),
  (12, 'Tableta 10"', 'Computación', 2900.00);

INSERT INTO ventas (id, cliente_id, fecha, total) VALUES
  (1, 5, '2026-01-03', 450.00),
  (2, 9, '2026-01-06', 2050.00),
  (3, 2, '2026-01-15', 3450.00),
  (4, 7, '2026-01-17', 400.00),
  (5, 7, '2026-01-23', 1320.00),
  (6, 5, '2026-01-30', 7300.00),
  (7, 11, '2026-02-02', 2830.00),
  (8, 4, '2026-02-02', 1700.00),
  (9, 6, '2026-02-03', 3500.00),
  (10, 11, '2026-02-05', 2100.00),
  (11, 9, '2026-02-14', 450.00),
  (12, 5, '2026-02-24', 1800.00),
  (13, 3, '2026-03-02', 1800.00),
  (14, 7, '2026-03-03', 6500.00),
  (15, 9, '2026-03-05', 1400.00),
  (16, 6, '2026-03-14', 3150.00),
  (17, 9, '2026-03-15', 3600.00),
  (18, 12, '2026-03-19', 1800.00),
  (19, 7, '2026-03-29', 2070.00),
  (20, 1, '2026-03-30', 1350.00),
  (21, 6, '2026-04-01', 3170.00),
  (22, 8, '2026-04-18', 3700.00),
  (23, 1, '2026-04-22', 2900.00),
  (24, 7, '2026-05-02', 4000.00),
  (25, 12, '2026-05-04', 6680.00),
  (26, 12, '2026-05-10', 1650.00),
  (27, 3, '2026-05-20', 1970.00),
  (28, 9, '2026-05-24', 150.00),
  (29, 12, '2026-05-27', 1500.00),
  (30, 4, '2026-05-27', 1500.00),
  (31, 12, '2026-06-04', 2000.00),
  (32, 2, '2026-06-21', 3200.00);

INSERT INTO detalle_venta (id, venta_id, producto_id, cantidad, precio_unitario) VALUES
  (1, 1, 3, 1, 450.00),
  (2, 2, 5, 2, 600.00),
  (3, 2, 6, 1, 850.00),
  (4, 3, 6, 3, 850.00),
  (5, 3, 3, 2, 450.00),
  (6, 4, 11, 1, 400.00),
  (7, 5, 3, 2, 450.00),
  (8, 5, 8, 3, 90.00),
  (9, 5, 2, 1, 150.00),
  (10, 6, 11, 2, 400.00),
  (11, 6, 1, 1, 6500.00),
  (12, 7, 8, 2, 90.00),
  (13, 7, 9, 1, 2200.00),
  (14, 7, 3, 1, 450.00),
  (15, 8, 6, 2, 850.00),
  (16, 9, 2, 1, 150.00),
  (17, 9, 3, 1, 450.00),
  (18, 9, 12, 1, 2900.00),
  (19, 10, 7, 2, 900.00),
  (20, 10, 2, 2, 150.00),
  (21, 11, 8, 5, 90.00),
  (22, 12, 4, 1, 1800.00),
  (23, 13, 11, 3, 400.00),
  (24, 13, 5, 1, 600.00),
  (25, 14, 1, 1, 6500.00),
  (26, 15, 11, 2, 400.00),
  (27, 15, 5, 1, 600.00),
  (28, 16, 7, 1, 900.00),
  (29, 16, 4, 1, 1800.00),
  (30, 16, 3, 1, 450.00),
  (31, 17, 7, 2, 900.00),
  (32, 17, 4, 1, 1800.00),
  (33, 18, 4, 1, 1800.00),
  (34, 19, 5, 3, 600.00),
  (35, 19, 8, 3, 90.00),
  (36, 20, 2, 1, 150.00),
  (37, 20, 5, 2, 600.00),
  (38, 21, 12, 1, 2900.00),
  (39, 21, 8, 3, 90.00),
  (40, 22, 12, 1, 2900.00),
  (41, 22, 11, 2, 400.00),
  (42, 23, 6, 2, 850.00),
  (43, 23, 5, 2, 600.00),
  (44, 24, 3, 3, 450.00),
  (45, 24, 4, 1, 1800.00),
  (46, 24, 6, 1, 850.00),
  (47, 25, 8, 2, 90.00),
  (48, 25, 1, 1, 6500.00),
  (49, 26, 10, 1, 1500.00),
  (50, 26, 2, 1, 150.00),
  (51, 27, 6, 2, 850.00),
  (52, 27, 8, 3, 90.00),
  (53, 28, 2, 1, 150.00),
  (54, 29, 10, 1, 1500.00),
  (55, 30, 10, 1, 1500.00),
  (56, 31, 11, 2, 400.00),
  (57, 31, 5, 2, 600.00),
  (58, 32, 2, 2, 150.00),
  (59, 32, 12, 1, 2900.00);
`
