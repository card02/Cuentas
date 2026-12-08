import type { TopicContent } from '../types'

export const etl: TopicContent = {
  slug: 'etl',
  area: 'datos',
  title: 'ETL',
  tagline: 'Extraer, transformar y cargar datos',
  description:
    'Entiende cómo se mueven los datos desde los sistemas de origen hasta el análisis: procesos ETL y ELT, calidad de datos, historial, cargas incrementales y orquestación.',
  icon: 'workflow',
  color: '#0891b2',
  lessons: [
    {
      slug: 'que-es-etl',
      title: '¿Qué es ETL?',
      summary: 'Las tres etapas, el staging y el almacén de datos.',
      steps: [
        {
          kind: 'concept',
          title: 'Extraer, Transformar, Cargar',
          body: 'Un proceso **ETL** mueve datos desde donde nacen hasta donde se analizan:\n\n- **Extraer**: obtener los datos de los orígenes (sistema de ventas, Excel, APIs, ERP).\n- **Transformar**: limpiarlos, unirlos, calcular y darles el formato del destino.\n- **Cargar**: guardarlos en el destino, normalmente un **almacén de datos** (data warehouse).',
          image: { src: '/ilustraciones/etl-pipeline.svg', alt: 'Pipeline ETL: orígenes (base de datos, archivos, API) pasan por extraer, transformar y cargar hacia un almacén de datos y luego a tableros' },
        },
        {
          kind: 'match',
          prompt: 'Une cada etapa con lo que hace.',
          pairs: [
            ['Extraer', 'Obtener datos de los orígenes'],
            ['Transformar', 'Limpiar, unir y calcular'],
            ['Cargar', 'Guardar en el destino'],
            ['Staging', 'Zona intermedia de trabajo'],
          ],
          explain: 'El staging es un área temporal donde aterrizan los datos crudos antes de transformarlos.',
        },
        {
          kind: 'concept',
          title: 'Almacén de datos y staging',
          body: 'Un **data warehouse** es una base de datos central pensada para **análisis**: integra varias fuentes, guarda historia y está organizada para consultas rápidas (por ejemplo, en esquema estrella).\n\nNo se recomienda transformar directamente sobre el sistema de producción: se extrae a un **staging**, se trabaja ahí y luego se carga el resultado.',
        },
        {
          kind: 'choice',
          prompt: '¿Qué es un data warehouse?',
          options: [
            'Una base central optimizada para análisis, con datos integrados e históricos',
            'El sistema donde se registran las ventas en caja',
            'Una carpeta compartida con archivos de Excel',
            'Un tipo de gráfico de Power BI',
          ],
          answer: 0,
          explain: 'Los sistemas de operación registran el día a día; el almacén integra y conserva la historia para analizarla.',
        },
        {
          kind: 'truefalse',
          statement: 'Lo ideal es hacer las transformaciones pesadas directamente sobre la base de datos de producción del sistema de ventas.',
          answer: false,
          explain: 'Eso puede volver lento el sistema que usa el negocio. Se extrae a un staging y se transforma ahí.',
        },
        {
          kind: 'order',
          prompt: 'Ordena este proceso ETL nocturno.',
          items: [
            'Descargar las ventas del día del sistema',
            'Copiarlas a la zona de staging',
            'Quitar duplicados y corregir formatos',
            'Unirlas con el catálogo de productos',
            'Cargar la tabla de hechos del almacén',
            'Actualizar el tablero',
          ],
          explain: 'Extraer → staging → transformar → cargar → consumir.',
        },
      ],
    },
    {
      slug: 'calidad',
      title: 'Transformar con calidad',
      summary: 'Limpieza, validación, enriquecimiento e historial (SCD).',
      steps: [
        {
          kind: 'concept',
          title: 'Limpieza de datos',
          body: 'Los datos reales vienen sucios. Las tareas más comunes:\n\n- **Deduplicar**: quitar registros repetidos.\n- **Estandarizar**: mismos formatos de fecha, mayúsculas, códigos ("GT", "Guate" → "Guatemala").\n- **Tratar nulos**: decidir si se rellenan, se marcan o se descartan.\n- **Validar**: rangos lógicos (no hay ventas con cantidad negativa) y reglas del negocio.',
        },
        {
          kind: 'choice',
          prompt: 'Tu columna de fechas trae "05/03/2026" y "2026-03-05" mezcladas. ¿Qué haces?',
          options: [
            'Convertir todo a un tipo fecha con un solo formato estándar',
            'Dejarlas como texto para no perder información',
            'Borrar las filas con formato distinto',
            'Ordenarlas alfabéticamente',
          ],
          answer: 0,
          explain: 'Convertir a tipo fecha (o a ISO AAAA-MM-DD) permite filtrar, ordenar y comparar correctamente. Ojo: "05/03" puede ser 5 de marzo o 3 de mayo; confirma el formato del origen.',
        },
        {
          kind: 'fill',
          prompt: 'Obtén una sola fila por cada combinación de cliente y correo en la tabla de staging.',
          text: 'SELECT ___ cliente_id, correo\nFROM staging_clientes;',
          answers: ['DISTINCT'],
          distractors: ['UNIQUE ROWS', 'ONLY', 'GROUP'],
          code: true,
          explain: 'SELECT DISTINCT elimina las filas duplicadas del resultado.',
        },
        {
          kind: 'concept',
          title: 'Historial: dimensiones lentamente cambiantes',
          body: '¿Qué pasa si un cliente se muda de ciudad? Las **SCD** (Slowly Changing Dimensions) definen cómo guardarlo:\n\n- **Tipo 1**: se sobrescribe el valor. Simple, pero se pierde la historia.\n- **Tipo 2**: se agrega una fila nueva con fechas de vigencia. Las ventas antiguas siguen asociadas a la ciudad anterior.\n\nPor eso los almacenes usan **claves sustitutas** (un id interno) en lugar del código del sistema de origen.',
        },
        {
          kind: 'match',
          prompt: 'Une cada técnica con su efecto.',
          pairs: [
            ['SCD tipo 1', 'Sobrescribe el valor'],
            ['SCD tipo 2', 'Agrega fila y guarda historial'],
            ['Deduplicar', 'Elimina registros repetidos'],
            ['Enriquecer', 'Agrega datos de otra fuente'],
          ],
          explain: 'Elige tipo 2 cuando necesites analizar el pasado tal como era.',
        },
        {
          kind: 'truefalse',
          statement: 'Comparar conteos y totales entre el origen y el destino ayuda a detectar errores de carga.',
          answer: true,
          explain: 'Es una validación sencilla y muy efectiva: si el origen tiene 10,000 ventas por Q1.2 M, el destino debe cuadrar.',
        },
        {
          kind: 'choice',
          prompt: 'Un cliente cambió de segmento "Pyme" a "Corporativo". Quieres que los informes del año pasado lo sigan mostrando como Pyme. ¿Qué usas?',
          options: ['SCD tipo 2', 'SCD tipo 1', 'Borrar al cliente y crearlo de nuevo', 'Un gráfico de pastel'],
          answer: 0,
          explain: 'Con tipo 2 cada versión del cliente tiene su vigencia, así que la historia se conserva.',
        },
      ],
    },
    {
      slug: 'cargas',
      title: 'Cargas, ELT y orquestación',
      summary: 'Completa vs. incremental, idempotencia, ELT y herramientas.',
      steps: [
        {
          kind: 'concept',
          title: 'Carga completa vs. incremental',
          body: '- **Completa**: se borra y se vuelve a cargar todo. Simple, pero lenta con muchos datos.\n- **Incremental**: solo se cargan los registros nuevos o modificados desde la última vez. Se suele usar una **marca de agua** (watermark): por ejemplo, la fecha de modificación más reciente ya cargada.',
          code: { lang: 'sql', text: "SELECT *\nFROM ventas\nWHERE actualizado_en > :ultima_carga;" },
        },
        {
          kind: 'choice',
          prompt: 'Tu tabla de ventas tiene 50 millones de filas y crece cada día. ¿Qué tipo de carga conviene?',
          options: ['Incremental', 'Completa cada hora', 'Manual desde Excel', 'Ninguna: consultar el origen directo siempre'],
          answer: 0,
          explain: 'Cargar solo lo nuevo reduce el tiempo y el costo del proceso.',
        },
        {
          kind: 'concept',
          title: 'Idempotencia',
          body: 'Un proceso es **idempotente** si correrlo dos veces deja el mismo resultado que correrlo una vez. Es clave porque los procesos fallan y se reintentan.\n\nSe logra, por ejemplo, con `MERGE`/upsert por clave, o borrando y recargando la partición del día antes de insertarla.',
        },
        {
          kind: 'truefalse',
          statement: 'Un proceso idempotente puede ejecutarse dos veces seguidas sin duplicar los datos.',
          answer: true,
          explain: 'Esa es justamente la definición. Así reintentar después de un error es seguro.',
        },
        {
          kind: 'concept',
          title: 'ETL vs. ELT',
          body: 'En **ELT** el orden cambia: primero se **cargan** los datos crudos al almacén en la nube y luego se **transforman ahí** con SQL, aprovechando su potencia (Snowflake, BigQuery, Fabric, Databricks).\n\nETL clásico transforma antes de cargar, en un servidor intermedio.',
          image: { src: '/ilustraciones/etl-vs-elt.svg', alt: 'Comparación: en ETL se transforma antes de cargar; en ELT se carga primero y se transforma dentro del almacén' },
        },
        {
          kind: 'choice',
          prompt: 'En un enfoque **ELT**, ¿dónde se transforman los datos?',
          options: [
            'Dentro del almacén de destino, después de cargarlos',
            'En el sistema de origen, antes de extraerlos',
            'En el celular de cada usuario',
            'No se transforman nunca',
          ],
          answer: 0,
          explain: 'ELT = Extraer, Cargar (Load) y luego Transformar dentro del destino.',
        },
        {
          kind: 'match',
          prompt: 'Une cada herramienta con su uso principal.',
          pairs: [
            ['Power Query', 'Transformar en Power BI y Excel'],
            ['Apache Airflow', 'Orquestar y programar flujos'],
            ['dbt', 'Transformar con SQL en el almacén'],
            ['Azure Data Factory', 'Mover datos entre servicios en la nube'],
          ],
          explain: 'La orquestación decide cuándo corre cada paso, en qué orden y qué hacer si algo falla.',
        },
      ],
    },
  ],
}
