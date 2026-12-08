import type { TopicContent } from '../types'

export const tableros: TopicContent = {
  slug: 'tableros',
  area: 'datos',
  title: 'Tableros',
  tagline: 'Diseña dashboards que se entienden',
  description:
    'Aprende a diseñar tableros (dashboards) útiles: definir KPI, elegir el gráfico correcto, ordenar la información y contar una historia con los datos.',
  icon: 'layout-dashboard',
  color: '#7c3aed',
  lessons: [
    {
      slug: 'principios',
      title: 'Principios y KPI',
      summary: 'Tipos de tablero, audiencia y buenos indicadores.',
      steps: [
        {
          kind: 'concept',
          title: '¿Qué es un tablero?',
          body: 'Un **tablero** (dashboard) muestra en una sola vista la información más importante para **tomar una decisión** o **vigilar** algo. No es un depósito de todos los datos: es una respuesta a preguntas concretas.\n\nAntes de diseñar, responde: **¿quién lo va a usar?, ¿qué decisión tomará?, ¿cada cuánto lo verá?**',
        },
        {
          kind: 'match',
          prompt: 'Une cada tipo de tablero con su uso.',
          pairs: [
            ['Estratégico', 'Metas de la dirección, visión mensual'],
            ['Operativo', 'Monitoreo diario o en tiempo real'],
            ['Analítico', 'Explorar datos y encontrar causas'],
          ],
          explain: 'El tipo define el nivel de detalle, la frecuencia de actualización y la interactividad.',
        },
        {
          kind: 'choice',
          prompt: '¿Cuál es el **primer** paso al diseñar un tablero?',
          options: [
            'Definir quién lo usará y qué decisiones tomará',
            'Elegir la paleta de colores',
            'Agregar todos los gráficos posibles',
            'Escoger el tipo de letra',
          ],
          answer: 0,
          explain: 'La audiencia y las preguntas de negocio determinan qué indicadores y gráficos necesitas.',
        },
        {
          kind: 'concept',
          title: 'Indicadores clave (KPI)',
          body: 'Un **KPI** mide el avance hacia un objetivo. Un número solo dice poco; un buen KPI tiene **contexto**:\n\n- **Valor actual**: Q115,200 en ventas.\n- **Meta o comparación**: vs. meta de Q120,000 (96%) o vs. el mes anterior (+8%).\n- **Tendencia**: ¿va subiendo o bajando?\n\nMenos es más: un tablero suele funcionar mejor con 5 a 9 elementos principales.',
        },
        {
          kind: 'choice',
          prompt: '¿Cuál es el KPI mejor presentado?',
          options: [
            'Ventas del mes: Q115,200 — 96% de la meta, +8% vs. mes anterior',
            'Ventas: muchas',
            'Ventas: 115200',
            'Una tabla con las 3,000 ventas del mes',
          ],
          answer: 0,
          explain: 'Tiene valor, comparación con la meta y tendencia: se entiende en segundos.',
        },
        {
          kind: 'truefalse',
          statement: 'Un buen tablero muestra todos los datos disponibles para que nadie se pierda nada.',
          answer: false,
          explain: 'Demasiada información esconde lo importante. Prioriza; el detalle puede ir en otra página o con filtros.',
        },
      ],
    },
    {
      slug: 'graficos',
      title: 'El gráfico correcto',
      summary: 'Qué visual usar para comparar, ver tendencias o relaciones.',
      steps: [
        {
          kind: 'concept',
          title: 'Elige según la pregunta',
          body: '- **Comparar categorías** → barras (horizontales si los nombres son largos).\n- **Tendencia en el tiempo** → líneas.\n- **Composición** (partes de un todo) → barras apiladas; un anillo solo con 2 a 4 partes.\n- **Distribución** → histograma.\n- **Relación entre dos variables** → dispersión.\n- **Un solo número importante** → tarjeta KPI.',
          image: { src: '/ilustraciones/tablero-graficos.svg', alt: 'Guía de gráficos: barras para comparar, líneas para tendencias, apiladas para composición, histograma para distribución, dispersión para relación y tarjeta para un KPI' },
        },
        {
          kind: 'match',
          prompt: 'Une cada pregunta con el gráfico ideal.',
          pairs: [
            ['¿Cómo evolucionó en el tiempo?', 'Gráfico de líneas'],
            ['¿Qué categoría vende más?', 'Gráfico de barras'],
            ['¿Se relacionan precio y cantidad?', 'Dispersión'],
            ['¿Cómo se reparten los montos?', 'Histograma'],
          ],
          explain: 'Primero la pregunta, después el gráfico.',
        },
        {
          kind: 'choice',
          prompt: 'Quieres mostrar las ventas de cada mes de los últimos 2 años. ¿Qué gráfico usas?',
          options: ['Líneas', 'Pastel', 'Dispersión', 'Tarjeta'],
          answer: 0,
          explain: 'Las líneas muestran tendencias y estacionalidad a lo largo del tiempo.',
        },
        {
          kind: 'truefalse',
          statement: 'Un gráfico de pastel con 12 categorías es fácil de leer.',
          answer: false,
          explain: 'Al ojo le cuesta comparar ángulos. Con más de 4 partes, unas barras ordenadas se leen mucho mejor.',
        },
        {
          kind: 'concept',
          title: 'Que el gráfico no mienta',
          body: '- En gráficos de **barras**, el eje Y debe empezar en **cero**.\n- **Ordena** las barras de mayor a menor (salvo que el orden sea natural, como los meses).\n- Usa **etiquetas directas** en lugar de leyendas lejanas.\n- Evita 3D, sombras y adornos que no aportan.',
        },
        {
          kind: 'choice',
          prompt: '¿Qué hace **engañoso** un gráfico de barras?',
          options: [
            'Que el eje Y no empiece en cero',
            'Que las barras estén ordenadas',
            'Que tenga etiquetas con los valores',
            'Que use un solo color',
          ],
          answer: 0,
          explain: 'Cortar el eje exagera las diferencias: una barra puede parecer el doble de alta sin serlo.',
        },
      ],
    },
    {
      slug: 'diseno',
      title: 'Diseño e historia',
      summary: 'Distribución, color con intención y títulos que cuentan.',
      steps: [
        {
          kind: 'concept',
          title: 'Distribución en la página',
          body: 'La gente lee en forma de **Z** o de **F**: empieza arriba a la izquierda. Aprovéchalo:\n\n- Arriba: título, filtros y las **tarjetas KPI**.\n- En medio: la **tendencia** principal.\n- Abajo: **desgloses** y la tabla de **detalle**.\n\nAlinea los elementos y deja espacio en blanco: un tablero ordenado transmite confianza.',
          image: { src: '/ilustraciones/tablero-layout.svg', alt: 'Boceto de tablero: KPI arriba, tendencia en medio, desgloses y detalle abajo, con el recorrido de lectura en Z' },
        },
        {
          kind: 'order',
          prompt: 'Ordena los bloques del tablero de arriba hacia abajo.',
          items: ['Título y filtros', 'Tarjetas KPI', 'Tendencia principal', 'Desglose por categoría', 'Tabla de detalle'],
          explain: 'De lo general a lo particular: primero el resumen, al final el detalle.',
        },
        {
          kind: 'concept',
          title: 'Color con intención',
          body: 'Usa el color para **resaltar**, no para decorar: elementos en gris y un solo color fuerte para lo que importa (por ejemplo, lo que está bajo la meta).\n\nCerca del 8% de los hombres tiene algún tipo de daltonismo: no dependas solo de rojo y verde; acompaña con iconos, etiquetas o símbolos (▲ ▼).',
        },
        {
          kind: 'choice',
          prompt: 'Quieres destacar las regiones que están **bajo la meta**. ¿Qué haces?',
          options: [
            'Todo en gris y un solo color de alerta para las que están bajo la meta',
            'Un color distinto para cada región',
            'Colores neón para todas las regiones',
            'Quitar las regiones bajo la meta del gráfico',
          ],
          answer: 0,
          explain: 'El contraste dirige la mirada justo a lo que requiere acción.',
        },
        {
          kind: 'truefalse',
          statement: 'Usar solo rojo y verde garantiza que todas las personas entiendan el semáforo.',
          answer: false,
          explain: 'Las personas con daltonismo pueden no distinguirlos. Agrega iconos, texto o patrones.',
        },
        {
          kind: 'concept',
          title: 'Cuenta una historia',
          body: 'Un buen tablero responde **¿qué pasó?, ¿por qué? y ¿qué hago?** Usa títulos que digan el hallazgo, no solo el tema:\n\n- Débil: "Ventas por región".\n- Fuerte: "El occidente cayó 12% por falta de inventario".\n\nY piensa en el celular: Power BI permite crear una **vista móvil** con los elementos clave en una columna.',
        },
        {
          kind: 'choice',
          prompt: '¿Cuál es el mejor título para un gráfico?',
          options: [
            'Las ventas en línea crecieron 25% tras la campaña de noviembre',
            'Gráfico 3',
            'Ventas',
            'Datos de ventas por canal por mes por año',
          ],
          answer: 0,
          explain: 'Un título con el hallazgo le ahorra a la audiencia el trabajo de interpretar.',
        },
      ],
    },
  ],
}
