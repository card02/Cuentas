import type { TopicContent } from '../types'

export const modelado: TopicContent = {
  slug: 'modelado',
  area: 'datos',
  title: 'Modelado dimensional',
  tagline: 'Diseña modelos que respondan preguntas',
  description:
    'Aprende a diseñar tablas de hechos y dimensiones como en un almacén de datos: granularidad, tipos de medidas, claves sustitutas, dimensiones que cambian con el tiempo y los patrones más usados.',
  icon: 'boxes',
  color: '#0f766e',
  lessons: [
    {
      slug: 'fundamentos',
      title: 'Hechos, dimensiones y granularidad',
      summary: 'Los cuatro pasos del diseño y los tipos de medidas.',
      steps: [
        {
          kind: 'concept',
          title: '¿Qué es el modelado dimensional?',
          body: 'Es una forma de organizar los datos para **analizarlos**, popularizada por Ralph Kimball. Separa lo que se **mide** (los hechos: montos, cantidades) de lo que lo **describe** (las dimensiones: fecha, producto, cliente, tienda).\n\nEl resultado es fácil de entender para el negocio y rápido de consultar. Es la base de los almacenes de datos (data warehouses) y de los modelos de Power BI.',
        },
        {
          kind: 'concept',
          title: 'Los cuatro pasos del diseño',
          body: '1. **Elegir el proceso de negocio** que quieres medir: ventas, inventario, pedidos…\n2. **Declarar la granularidad**: qué representa exactamente una fila.\n3. **Identificar las dimensiones**: con qué vas a filtrar y agrupar.\n4. **Identificar los hechos**: los números que se miden en cada fila.',
          image: {
            src: '/ilustraciones/modelado-pasos.svg',
            alt: 'Cuatro pasos: proceso de negocio (ventas en tienda), granularidad (una fila es un producto en un ticket), dimensiones (fecha, producto, tienda, cliente) y hechos (cantidad, monto, descuento)',
          },
        },
        {
          kind: 'order',
          prompt: 'Ordena los pasos del diseño dimensional.',
          items: [
            'Elegir el proceso de negocio',
            'Declarar la granularidad',
            'Identificar las dimensiones',
            'Identificar los hechos',
          ],
          explain: 'La granularidad va antes que todo lo demás: define qué dimensiones y hechos tienen sentido en cada fila.',
        },
        {
          kind: 'concept',
          title: 'La granularidad (grain)',
          body: 'Es la promesa de qué significa **una fila**: por ejemplo, "un producto dentro de un ticket de venta".\n\n- Mientras más detallada (atómica), más preguntas puedes responder después.\n- **No mezcles granularidades** en la misma tabla: las ventas por ticket y las metas mensuales por tienda van en tablas de hechos separadas.',
        },
        {
          kind: 'choice',
          prompt: 'Una tabla de hechos tiene una fila por cada producto vendido en cada ticket. ¿Cuál es su granularidad?',
          options: ['Una línea de ticket (producto por venta)', 'Un día por tienda', 'Un cliente', 'Un mes por producto'],
          answer: 0,
          explain: 'Cada fila es un producto dentro de una venta: esa es la granularidad atómica de las ventas.',
        },
        {
          kind: 'concept',
          title: 'Tipos de medidas',
          body: '- **Aditivas**: se pueden sumar en cualquier dimensión. Monto vendido, unidades.\n- **Semiaditivas**: se suman en algunas dimensiones pero **no a lo largo del tiempo**. El saldo de inventario o de una cuenta: se suma entre productos, pero en el tiempo se toma el último valor o el promedio.\n- **No aditivas**: no se suman nunca. Porcentajes, márgenes o precios unitarios: se recalculan a partir de sus componentes (ganancia ÷ ventas).',
        },
        {
          kind: 'match',
          prompt: 'Une cada medida con su tipo.',
          pairs: [
            ['Monto vendido', 'Aditiva'],
            ['Saldo de inventario', 'Semiaditiva'],
            ['Margen %', 'No aditiva'],
          ],
          explain: 'Saber el tipo te dice cómo agregarla: sumar, tomar el último valor o recalcular.',
        },
        {
          kind: 'truefalse',
          statement: 'Para saber el inventario del año, puedes sumar el saldo de inventario de cada mes.',
          answer: false,
          explain: 'El saldo es semiaditivo: sumarlo en el tiempo cuenta las mismas unidades varias veces. Se usa el saldo al cierre o el promedio.',
        },
        {
          kind: 'choice',
          prompt: 'Las metas de venta son mensuales por tienda y tus ventas están por línea de ticket. ¿Qué haces?',
          options: [
            'Crear otra tabla de hechos para las metas, con su propia granularidad',
            'Repetir la meta del mes en cada línea de ticket',
            'Guardar la meta como una columna del producto',
            'Borrar el detalle de las ventas para que coincidan',
          ],
          answer: 0,
          explain: 'Cada tabla de hechos tiene una sola granularidad. Ambas comparten las dimensiones Tienda y Fecha (a nivel mes) para compararlas.',
        },
      ],
    },
    {
      slug: 'claves-scd',
      title: 'Claves y dimensiones que cambian',
      summary: 'Claves naturales y sustitutas, SCD tipo 1 y tipo 2.',
      xp: 15,
      minutes: 6,
      steps: [
        {
          kind: 'concept',
          title: 'Claves naturales y sustitutas',
          body: '- **Clave natural**: la que viene del sistema origen, como el código de cliente "C-1042".\n- **Clave sustituta** (surrogate key): un número entero **sin significado de negocio** que genera el almacén de datos (1, 2, 3…).\n\nLas sustitutas te independizan del sistema origen, permiten unir clientes de varios sistemas, hacen las uniones más rápidas y, sobre todo, permiten **guardar la historia** de una dimensión.',
        },
        {
          kind: 'choice',
          prompt: '¿Qué es una clave sustituta?',
          options: [
            'Un entero sin significado de negocio que genera el almacén de datos',
            'El código que usa el sistema de ventas',
            'El nombre del cliente en mayúsculas',
            'Una contraseña para acceder a la tabla',
          ],
          answer: 0,
          explain: 'La clave natural (C-1042) se conserva como columna, pero las relaciones se hacen con la sustituta.',
        },
        {
          kind: 'concept',
          title: 'Dimensiones lentamente cambiantes (SCD)',
          body: 'Ana vivía en Antigua y se mudó a Guatemala. ¿En qué ciudad deben aparecer sus compras del año pasado?\n\n- **Tipo 1, sobrescribir**: se reemplaza la ciudad. Es simple, pero se pierde la historia: todas sus compras pasan a "Guatemala".\n- **Tipo 2, nueva fila**: se agrega otra fila con **nueva clave sustituta** y fechas de vigencia. Las ventas antiguas siguen apuntando a la fila de Antigua.',
          image: {
            src: '/ilustraciones/modelado-scd.svg',
            alt: 'SCD tipo 1 reemplaza Antigua por Guatemala en la misma fila; SCD tipo 2 conserva la fila de Antigua con key 17 y agrega la fila vigente de Guatemala con key 58',
          },
        },
        {
          kind: 'truefalse',
          statement: 'Con SCD tipo 1, las ventas antiguas del cliente siguen mostrando su ciudad anterior.',
          answer: false,
          explain: 'El tipo 1 sobrescribe el valor: todas las ventas, viejas y nuevas, muestran la ciudad actual.',
        },
        {
          kind: 'choice',
          prompt: 'Quieres analizar las ventas según la región donde vivía el cliente **al momento de comprar**. ¿Qué tipo de SCD usas?',
          options: ['Tipo 2', 'Tipo 1', 'Ninguno: no se puede', 'Borrar y recargar la dimensión'],
          answer: 0,
          explain: 'El tipo 2 conserva cada versión del cliente; cada venta queda ligada a la versión vigente en su fecha.',
        },
        {
          kind: 'concept',
          title: 'Las columnas de una dimensión tipo 2',
          body: 'Además de la clave sustituta y la natural, una dimensión tipo 2 lleva **desde cuándo** y **hasta cuándo** es válida cada versión, y una marca para encontrar rápido la versión actual.',
          code: {
            lang: 'sql',
            text: "CREATE TABLE dim_cliente (\n  cliente_key   INT PRIMARY KEY,  -- clave sustituta\n  cliente_id    VARCHAR(10),      -- clave natural\n  nombre        VARCHAR(100),\n  ciudad        VARCHAR(60),\n  valido_desde  DATE,\n  valido_hasta  DATE,             -- 9999-12-31 si está vigente\n  es_actual     BOOLEAN\n);",
          },
        },
        {
          kind: 'fill',
          prompt: 'Completa la consulta para ver solo la versión vigente de cada cliente.',
          text: 'SELECT * FROM dim_cliente WHERE ___ = TRUE;',
          answers: ['es_actual'],
          distractors: ['valido_desde', 'cliente_key', 'ciudad'],
          code: true,
          explain: 'La marca es_actual identifica la fila vigente. También podrías filtrar por valido_hasta = 9999-12-31.',
        },
        {
          kind: 'match',
          prompt: 'Une cada concepto con su descripción.',
          pairs: [
            ['Clave natural', 'Viene del sistema origen, como C-1042'],
            ['Clave sustituta', 'Entero que genera el almacén'],
            ['SCD tipo 1', 'Sobrescribe el valor'],
            ['SCD tipo 2', 'Agrega una fila con vigencia'],
          ],
          explain: 'Elige el tipo por atributo: corregir un error de escritura suele ser tipo 1; un cambio de ciudad o de segmento, tipo 2.',
        },
      ],
    },
    {
      slug: 'patrones',
      title: 'Estrella, copo de nieve y más patrones',
      summary: 'Copo de nieve, dimensiones de rol, degeneradas y basura.',
      xp: 15,
      minutes: 6,
      steps: [
        {
          kind: 'concept',
          title: 'Estrella vs. copo de nieve',
          body: '- **Estrella**: cada dimensión es una sola tabla, aunque repita datos (Producto incluye su categoría y su marca).\n- **Copo de nieve** (snowflake): las dimensiones se normalizan en varias tablas (Producto → Subcategoría → Categoría).\n\nEl copo de nieve ahorra algo de espacio, pero agrega relaciones y complica las consultas. Para análisis, y especialmente en Power BI, se recomienda la **estrella**.',
        },
        {
          kind: 'choice',
          prompt: 'En tu modelo, Producto se relaciona con Subcategoría y esta con Categoría. ¿Qué esquema es?',
          options: ['Copo de nieve', 'Estrella', 'Tabla plana', 'Dimensión degenerada'],
          answer: 0,
          explain: 'Una dimensión partida en varias tablas encadenadas es un copo de nieve. En Power Query puedes combinarlas en una sola dimensión Producto.',
        },
        {
          kind: 'concept',
          title: 'Dimensiones de rol',
          body: 'Una misma dimensión puede cumplir **varios papeles**: en un pedido hay fecha de pedido, fecha de envío y fecha de entrega, y todas apuntan al mismo Calendario.\n\nEn Power BI solo **una** relación entre dos tablas puede estar activa; las demás quedan inactivas y se activan en una medida con `USERELATIONSHIP` (o duplicas la tabla de fechas).',
          code: {
            lang: 'dax',
            text: "Ventas por fecha de envío =\nCALCULATE (\n    [Ventas Totales],\n    USERELATIONSHIP ( Ventas[FechaEnvio], 'Calendario'[Fecha] )\n)",
          },
        },
        {
          kind: 'truefalse',
          statement: 'En Power BI pueden estar activas al mismo tiempo dos relaciones entre Ventas y Calendario.',
          answer: false,
          explain: 'Solo una puede estar activa. Las otras se usan con USERELATIONSHIP dentro de CALCULATE.',
        },
        {
          kind: 'concept',
          title: 'Dimensiones degeneradas y de basura',
          body: '- **Degenerada**: un identificador que vive en la tabla de hechos sin tabla propia, como el **número de factura**. Sirve para agrupar las líneas de un mismo ticket.\n- **Basura** (junk): reúne banderas y códigos sueltos de baja cardinalidad (método de pago, ¿fue en línea?, ¿tuvo descuento?) en una pequeña dimensión, en lugar de llenar la tabla de hechos de columnas de texto.',
        },
        {
          kind: 'match',
          prompt: 'Une cada patrón con su ejemplo.',
          pairs: [
            ['Dimensión degenerada', 'Número de factura en la tabla de hechos'],
            ['Dimensión de rol', 'Calendario como fecha de pedido y de envío'],
            ['Dimensión basura', 'Banderas sueltas en una tabla pequeña'],
            ['Copo de nieve', 'Dimensión partida en varias tablas'],
          ],
          explain: 'Reconocer estos patrones te ayuda a leer y diseñar modelos de cualquier empresa.',
        },
        {
          kind: 'concept',
          title: 'Consultar una estrella',
          body: 'Las consultas sobre una estrella siempre se parecen: la tabla de hechos al centro, un `JOIN` por cada dimensión que necesitas y un `GROUP BY` por sus atributos.',
          code: {
            lang: 'sql',
            text: 'SELECT d.anio, p.categoria, SUM(f.monto) AS ventas\nFROM fact_ventas f\nJOIN dim_fecha    d ON d.fecha_key    = f.fecha_key\nJOIN dim_producto p ON p.producto_key = f.producto_key\nWHERE d.anio = 2026\nGROUP BY d.anio, p.categoria;',
          },
        },
        {
          kind: 'fill',
          prompt: 'Completa la unión entre la tabla de hechos y la dimensión de producto.',
          text: 'JOIN dim_producto p ON p.producto_key = f.___',
          answers: ['producto_key'],
          distractors: ['categoria', 'monto', 'fecha_key'],
          code: true,
          explain: 'La tabla de hechos guarda la clave sustituta de cada dimensión; por ella se hace la unión.',
        },
        {
          kind: 'choice',
          prompt: '¿Por qué se recomienda el esquema en estrella para Power BI?',
          options: [
            'Menos relaciones, fórmulas DAX más simples y mejor rendimiento',
            'Porque ocupa menos espacio que cualquier otro diseño',
            'Porque no necesita tabla de hechos',
            'Porque permite relaciones de muchos a muchos sin control',
          ],
          answer: 0,
          explain: 'Los filtros fluyen directo de cada dimensión a los hechos, y el motor de Power BI está optimizado para ese diseño.',
        },
      ],
    },
  ],
}
