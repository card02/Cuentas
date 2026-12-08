import type { TopicContent } from '../types'

export const claude: TopicContent = {
  slug: 'claude',
  area: 'ia',
  title: 'Claude',
  tagline: 'Tu colaborador de IA, bien aprovechado',
  description:
    'Conoce a Claude, el asistente de IA de Anthropic: sus modelos, cómo escribir buenas instrucciones (prompts) y cómo integrarlo en tus aplicaciones con la API y herramientas.',
  icon: 'sparkles',
  color: '#c2410c',
  lessons: [
    {
      slug: 'conoce-claude',
      title: 'Conoce a Claude',
      summary: 'Qué es, sus modelos, tokens y dónde usarlo.',
      steps: [
        {
          kind: 'concept',
          title: '¿Qué es Claude?',
          body: '**Claude** es una familia de modelos de IA creada por **Anthropic**. Puede leer y escribir texto, analizar documentos, PDF, imágenes y hojas de cálculo, programar y usar herramientas como búsqueda web o ejecución de código.\n\nLo puedes usar en **claude.ai** (web, escritorio y celular), mediante la **API** para tus propias apps, con **Claude Code** para programar, y en nubes como Amazon Bedrock, Google Cloud y Microsoft Foundry.',
        },
        {
          kind: 'concept',
          title: 'Los modelos',
          body: 'Anthropic publica modelos de distintos tamaños para equilibrar **capacidad, velocidad y costo**:\n\n- **Haiku**: el más rápido y económico; ideal para tareas simples y de gran volumen.\n- **Sonnet**: equilibrio entre capacidad y velocidad para el trabajo diario.\n- **Opus**: para tareas complejas, análisis profundos y agentes.\n- **Fable**: el más capaz, para el razonamiento más exigente (y el de mayor costo).\n\nLas versiones se renuevan seguido: revisa la documentación para elegir el modelo actual.',
          image: { src: '/ilustraciones/claude-modelos.svg', alt: 'Gráfico de capacidad contra velocidad: Haiku rápido, Sonnet equilibrado, Opus y Fable más capaces' },
        },
        {
          kind: 'match',
          prompt: 'Une cada modelo con su punto fuerte.',
          pairs: [
            ['Haiku', 'Rápido y económico'],
            ['Sonnet', 'Equilibrio para el día a día'],
            ['Opus', 'Tareas complejas y agentes'],
          ],
          explain: 'Elegir el modelo es un balance entre la dificultad de la tarea, la velocidad y el costo.',
        },
        {
          kind: 'choice',
          prompt: 'Necesitas clasificar 100,000 correos en "queja", "consulta" o "pedido", rápido y barato. ¿Qué modelo pruebas primero?',
          options: ['Haiku', 'El más grande disponible, siempre', 'Ninguno: la IA no puede clasificar', 'Uno distinto para cada correo'],
          answer: 0,
          explain: 'Para tareas sencillas y de mucho volumen, un modelo rápido suele bastar. Si la calidad no alcanza, sube de nivel.',
        },
        {
          kind: 'concept',
          title: 'Tokens y ventana de contexto',
          body: 'Los modelos procesan el texto en **tokens** (fragmentos de palabras). La **ventana de contexto** es cuánto texto puede considerar a la vez: instrucciones, documentos y conversación. Los modelos recientes manejan contextos muy grandes, de cientos de miles de tokens o más.\n\nEn la API se paga por tokens de **entrada** y de **salida**.',
        },
        {
          kind: 'truefalse',
          statement: 'Claude nunca se equivoca, así que no hace falta revisar sus respuestas.',
          answer: false,
          explain: 'Como todo modelo de IA puede cometer errores o inventar datos. Verifica cifras, fuentes y código importante.',
        },
        {
          kind: 'choice',
          prompt: '¿Qué es la **ventana de contexto**?',
          options: [
            'La cantidad de texto que el modelo puede considerar a la vez',
            'La pestaña del navegador donde se abre Claude',
            'El tiempo máximo de una conversación',
            'El número de usuarios conectados',
          ],
          answer: 0,
          explain: 'Incluye todo lo que el modelo "ve" en ese momento: instrucciones, archivos y mensajes previos.',
        },
      ],
    },
    {
      slug: 'prompts',
      title: 'Escribir buenos prompts',
      summary: 'Claridad, contexto, ejemplos, etiquetas XML y pasos.',
      steps: [
        {
          kind: 'concept',
          title: 'Trátalo como a un colega brillante y nuevo',
          body: 'Claude no conoce tu empresa ni tu proyecto: dale el contexto que le darías a una persona muy capaz en su primer día.\n\n- **Rol**: quién debe ser ("analista financiero").\n- **Contexto**: para qué es, quién lo leerá, qué datos hay.\n- **Tarea**: qué hacer, concreto y sin ambigüedad.\n- **Formato**: cómo entregar la respuesta (tabla, viñetas, JSON, extensión).',
          image: { src: '/ilustraciones/claude-prompt.svg', alt: 'Anatomía de un prompt: rol, contexto, tarea, formato y ejemplos' },
        },
        {
          kind: 'choice',
          prompt: '¿Cuál es el mejor prompt?',
          options: [
            'Eres analista de ventas. Con el CSV adjunto de noviembre, encuentra los 3 productos con mayor caída vs. octubre y explica posibles causas en una tabla de 3 columnas.',
            'Analiza esto.',
            'Dime algo interesante de las ventas.',
            'Hazme un informe muy bueno, por favor.',
          ],
          answer: 0,
          explain: 'Incluye rol, datos, tarea concreta, criterio y formato. Los demás obligan a Claude a adivinar.',
        },
        {
          kind: 'match',
          prompt: 'Une cada parte del prompt con su propósito.',
          pairs: [
            ['Rol', 'Quién debe ser Claude'],
            ['Contexto', 'Información de fondo y datos'],
            ['Ejemplos', 'Muestran el resultado esperado'],
            ['Formato', 'Cómo entregar la respuesta'],
          ],
          explain: 'No siempre necesitas todas, pero cada una reduce la ambigüedad.',
        },
        {
          kind: 'concept',
          title: 'Ejemplos y etiquetas XML',
          body: 'Dos técnicas muy efectivas:\n\n- **Ejemplos** (few-shot): muestra 1 a 3 ejemplos de la respuesta ideal. Claude imita el formato y el tono.\n- **Etiquetas XML**: separa instrucciones, datos y ejemplos para que no se mezclen.',
          code: {
            lang: 'text',
            text: 'Resume el contrato para el equipo comercial.\n\n<contrato>\n...texto del contrato...\n</contrato>\n\n<formato>\n5 viñetas con plazos, montos y penalidades.\n</formato>',
          },
        },
        {
          kind: 'truefalse',
          statement: 'Dar ejemplos de la respuesta esperada suele mejorar la consistencia del resultado.',
          answer: true,
          explain: 'Los ejemplos comunican el formato y el estilo mejor que una descripción larga.',
        },
        {
          kind: 'choice',
          prompt: '¿Para qué sirven las etiquetas XML como `<contrato>` en un prompt?',
          options: [
            'Para separar claramente instrucciones, datos y ejemplos',
            'Para que la respuesta salga en HTML',
            'Son obligatorias en todos los prompts',
            'Para cifrar la información',
          ],
          answer: 0,
          explain: 'Estructuran el prompt: Claude sabe qué es instrucción y qué es material de trabajo.',
        },
        {
          kind: 'concept',
          title: 'Tareas grandes: divide e itera',
          body: 'Para tareas complejas, **divide** el trabajo en pasos (primero extraer datos, luego analizar, luego redactar) y revisa cada resultado. Pide a Claude que **razone antes de responder** cuando el problema lo requiera.\n\nSi la respuesta no es la que querías, no empieces de cero: di qué cambiar ("más corto", "agrega una columna de %"). Iterar es parte del proceso.',
        },
        {
          kind: 'choice',
          prompt: 'Necesitas un informe de 30 páginas a partir de 10 documentos. ¿Qué estrategia funciona mejor?',
          options: [
            'Dividirlo en pasos: resumir cada documento, armar el esquema y redactar por secciones',
            'Pedir todo en un solo mensaje y aceptar lo que salga',
            'Pedirle que invente lo que falte',
            'No dar los documentos para ahorrar tokens',
          ],
          answer: 0,
          explain: 'Encadenar pasos te da control y permite corregir a tiempo.',
        },
      ],
    },
    {
      slug: 'api',
      title: 'Claude en tus apps',
      summary: 'API de Mensajes, uso de herramientas y costos.',
      xp: 15,
      minutes: 7,
      steps: [
        {
          kind: 'concept',
          title: 'La API de Mensajes',
          body: 'Para usar Claude desde tu propio software usas la **API de Mensajes** (Messages API). Una petición indica el **modelo**, el máximo de tokens de respuesta, unas instrucciones de **sistema** opcionales y la lista de **mensajes** con sus roles (`user` y `assistant`).\n\nLa API no recuerda conversaciones: en cada petición envías el historial que quieras que considere.',
          code: {
            lang: 'ts',
            text: 'import Anthropic from "@anthropic-ai/sdk";\n\nconst client = new Anthropic(); // lee ANTHROPIC_API_KEY\n\nconst msg = await client.messages.create({\n  model: "ID_DEL_MODELO", // cópialo de la lista de modelos en la documentación\n  max_tokens: 1024,\n  system: "Eres un analista de datos.",\n  messages: [{ role: "user", content: "Resume estas ventas: ..." }],\n});',
          },
        },
        {
          kind: 'fill',
          prompt: 'Completa el rol del mensaje que escribe la persona.',
          text: 'messages: [{ role: "___", content: "Hola, Claude" }]',
          answers: ['user'],
          distractors: ['admin', 'human', 'bot'],
          code: true,
          explain: 'Los roles de los mensajes son user (la persona) y assistant (Claude). Las instrucciones generales van en system.',
        },
        {
          kind: 'concept',
          title: 'Uso de herramientas (tool use)',
          body: 'Puedes darle a Claude **herramientas**: funciones de tu sistema descritas con un nombre, una descripción y un esquema JSON de parámetros.\n\nClaude decide cuándo usarlas y responde con un bloque `tool_use`. **Tu código** ejecuta la función y le devuelve el resultado en un `tool_result`. Con eso Claude continúa hasta dar la respuesta final. Así se construyen los **agentes**.',
        },
        {
          kind: 'order',
          prompt: 'Ordena el ciclo de uso de herramientas.',
          items: [
            'Defines las herramientas con su esquema',
            'Envías la pregunta del usuario',
            'Claude responde con un bloque tool_use',
            'Tu código ejecuta la herramienta',
            'Devuelves el resultado en un tool_result',
            'Claude redacta la respuesta final',
          ],
          explain: 'El ciclo puede repetirse varias veces si Claude necesita más de una herramienta.',
        },
        {
          kind: 'choice',
          prompt: 'Con herramientas definidas por ti, ¿quién **ejecuta** la función (por ejemplo, consultar tu base de datos)?',
          options: ['Tu aplicación', 'Claude, directamente en tu servidor', 'El navegador del usuario siempre', 'Nadie: Claude inventa el resultado'],
          answer: 0,
          explain: 'Claude solo pide la ejecución con los parámetros; tu código decide, ejecuta y devuelve el resultado.',
        },
        {
          kind: 'concept',
          title: 'Costos y buenas prácticas',
          body: '- **Prompt caching**: si repites el mismo inicio del prompt (instrucciones, documentos largos), puedes guardarlo en caché para reducir costo y latencia.\n- **Batches**: para trabajos que no son urgentes, el procesamiento por lotes cuesta menos.\n- **Seguridad**: guarda la clave de API en una variable de entorno o un gestor de secretos, nunca en el código ni en el repositorio.',
        },
        {
          kind: 'truefalse',
          statement: 'Con prompt caching, reutilizar el mismo inicio del prompt puede reducir el costo y la latencia.',
          answer: true,
          explain: 'La parte en caché se procesa más rápido y se cobra a una tarifa menor en las siguientes peticiones.',
        },
        {
          kind: 'match',
          prompt: 'Une cada parámetro o concepto de la API con su función.',
          pairs: [
            ['system', 'Instrucciones generales para Claude'],
            ['max_tokens', 'Límite de la respuesta'],
            ['tool_use', 'Claude pide usar una herramienta'],
            ['ANTHROPIC_API_KEY', 'Credencial secreta'],
          ],
          explain: 'Con estas piezas ya puedes leer la mayoría de los ejemplos de la documentación.',
        },
      ],
    },
  ],
}
