import type { TopicContent } from '../types'

export const mcp: TopicContent = {
  slug: 'mcp',
  area: 'ia',
  title: 'MCP',
  tagline: 'Conecta la IA con tus herramientas y datos',
  description:
    'El Model Context Protocol (MCP) es el estándar abierto para que las aplicaciones de IA usen herramientas y datos externos. Aprende su arquitectura, sus piezas y cómo conectar o crear un servidor.',
  icon: 'plug',
  color: '#4f46e5',
  lessons: [
    {
      slug: 'que-es-mcp',
      title: '¿Qué es MCP?',
      summary: 'El problema que resuelve y su arquitectura host–cliente–servidor.',
      steps: [
        {
          kind: 'concept',
          title: 'Un "puerto USB-C" para la IA',
          body: 'El **Model Context Protocol (MCP)** es un **estándar abierto**, presentado por Anthropic en noviembre de 2024, para conectar aplicaciones de IA con sistemas externos: bases de datos, archivos, GitHub, Slack, tu CRM…\n\nAntes, cada app de IA necesitaba una integración a la medida para cada herramienta (N apps × M herramientas). Con MCP, una herramienta se expone **una vez** como servidor MCP y cualquier app compatible puede usarla.',
        },
        {
          kind: 'choice',
          prompt: '¿Qué problema resuelve principalmente MCP?',
          options: [
            'Evita crear una integración distinta para cada combinación de app de IA y herramienta',
            'Hace que los modelos de IA sean más pequeños',
            'Reemplaza a las bases de datos',
            'Traduce automáticamente entre idiomas',
          ],
          answer: 0,
          explain: 'MCP estandariza la conexión: un servidor sirve para muchas apps y una app puede usar muchos servidores.',
        },
        {
          kind: 'concept',
          title: 'Host, cliente y servidor',
          body: '- **Host**: la aplicación de IA que usas (Claude Desktop, Claude Code, un IDE…).\n- **Cliente MCP**: componente dentro del host que mantiene la conexión con **un** servidor (relación 1 a 1).\n- **Servidor MCP**: programa que expone capacidades de un sistema (por ejemplo, consultar tu base de ventas).\n\nUn host puede tener varios clientes conectados a varios servidores a la vez, locales o remotos.',
          image: { src: '/ilustraciones/mcp-arquitectura.svg', alt: 'Host con Claude y tres clientes MCP, cada uno conectado a un servidor: archivos locales por stdio, base de datos y GitHub por HTTP' },
        },
        {
          kind: 'match',
          prompt: 'Une cada pieza de MCP con su papel.',
          pairs: [
            ['Host', 'La app de IA que usa la persona'],
            ['Cliente', 'Mantiene la conexión con un servidor'],
            ['Servidor', 'Expone herramientas y datos'],
            ['Protocolo', 'Reglas comunes para comunicarse'],
          ],
          explain: 'El host coordina; cada cliente habla con un servidor usando el protocolo.',
        },
        {
          kind: 'truefalse',
          statement: 'MCP solo funciona con los modelos de Anthropic.',
          answer: false,
          explain: 'Es un estándar abierto: lo han adoptado muchas aplicaciones, empresas y herramientas de desarrollo.',
        },
        {
          kind: 'choice',
          prompt: '¿Cómo es la relación entre un cliente MCP y un servidor MCP?',
          options: ['1 a 1: cada cliente se conecta con un solo servidor', 'Un cliente controla todos los servidores', 'Los servidores se conectan entre sí', 'No hay conexión: se intercambian archivos'],
          answer: 0,
          explain: 'Para usar tres servidores, el host crea tres clientes.',
        },
      ],
    },
    {
      slug: 'primitivas',
      title: 'Herramientas, recursos y prompts',
      summary: 'Lo que un servidor ofrece y lo que un cliente permite.',
      steps: [
        {
          kind: 'concept',
          title: 'Las tres primitivas del servidor',
          body: '- **Tools (herramientas)**: acciones que **el modelo** decide ejecutar: consultar la base de datos, crear un ticket, enviar un mensaje.\n- **Resources (recursos)**: datos que se leen como contexto: un archivo, el esquema de una base, un documento. Los controla **la aplicación**.\n- **Prompts**: plantillas reutilizables que **el usuario** elige, por ejemplo "revisa este pull request".',
          image: { src: '/ilustraciones/mcp-primitivas.svg', alt: 'Tres tarjetas: Tools controladas por el modelo, Resources controlados por la aplicación y Prompts elegidos por el usuario' },
        },
        {
          kind: 'match',
          prompt: 'Une cada primitiva con su descripción.',
          pairs: [
            ['Tool', 'Acción que el modelo puede ejecutar'],
            ['Resource', 'Datos que se leen como contexto'],
            ['Prompt', 'Plantilla que elige el usuario'],
          ],
          explain: 'La pregunta clave es: ¿quién decide usarla? Modelo, aplicación o usuario.',
        },
        {
          kind: 'choice',
          prompt: 'Un servidor permite "crear un ticket de soporte". ¿Cómo lo expone?',
          options: ['Como tool', 'Como resource', 'Como prompt', 'Como transporte'],
          answer: 0,
          explain: 'Crear un ticket es una acción con efectos: es una herramienta (tool).',
        },
        {
          kind: 'truefalse',
          statement: 'Como las herramientas pueden hacer cambios reales, las aplicaciones suelen pedir aprobación al usuario antes de ejecutarlas.',
          answer: true,
          explain: 'El ser humano debe mantener el control, sobre todo en acciones que modifican datos o envían información.',
        },
        {
          kind: 'concept',
          title: 'Lo que ofrece el cliente',
          body: 'La comunicación va en ambos sentidos. El cliente también puede ofrecer capacidades al servidor:\n\n- **Sampling**: el servidor pide al host que el modelo genere un texto.\n- **Elicitation**: el servidor pide al usuario un dato adicional durante la tarea (por ejemplo, confirmar una fecha).\n- **Roots**: el cliente indica qué carpetas o ubicaciones puede usar el servidor.',
        },
        {
          kind: 'choice',
          prompt: '¿Qué es **elicitation** en MCP?',
          options: [
            'El servidor pide información adicional al usuario durante una tarea',
            'El modelo elige la herramienta más barata',
            'El cliente borra el historial de la conversación',
            'Un tipo de base de datos',
          ],
          answer: 0,
          explain: 'Permite flujos interactivos: el servidor pregunta, el usuario responde y la tarea continúa.',
        },
      ],
    },
    {
      slug: 'conectar',
      title: 'Conectar y crear servidores',
      summary: 'Transportes, ciclo de vida, configuración y seguridad.',
      xp: 15,
      minutes: 7,
      steps: [
        {
          kind: 'concept',
          title: 'Cómo viajan los mensajes',
          body: 'Los mensajes de MCP usan el formato **JSON-RPC 2.0**. Hay dos transportes estándar:\n\n- **stdio**: el host lanza el servidor como un proceso en tu equipo y se comunican por la entrada/salida estándar. Ideal para servidores locales.\n- **Streamable HTTP**: el servidor corre en otro lugar y se conecta por la red. Ideal para servicios remotos, normalmente con autenticación (OAuth).',
        },
        {
          kind: 'order',
          prompt: 'Ordena el ciclo de vida de una conexión MCP.',
          items: [
            'El cliente envía la petición initialize',
            'Ambos negocian versión y capacidades',
            'El cliente pide la lista de herramientas',
            'El modelo llama a una herramienta',
            'Se cierra la conexión',
          ],
          explain: 'Todo empieza con initialize: así cada lado sabe qué funciones soporta el otro.',
        },
        {
          kind: 'concept',
          title: 'Conectar un servidor en Claude Code',
          body: 'En Claude Code agregas servidores con `claude mcp add`. Para uno local (stdio) se indica el comando después de `--`; para uno remoto se usa `--transport http` y la URL. Dentro de una sesión, `/mcp` muestra el estado de los servidores.\n\nEn las apps de Claude, los servidores remotos se agregan como **conectores** desde la configuración.',
          code: {
            lang: 'bash',
            text: '# Servidor local (stdio)\nclaude mcp add ventas -- python servidor_ventas.py\n\n# Servidor remoto (HTTP)\nclaude mcp add --transport http mi-crm https://crm.ejemplo.com/mcp',
          },
        },
        {
          kind: 'fill',
          prompt: 'Completa el comando para agregar un servidor local llamado "ventas".',
          text: 'claude mcp ___ ventas -- python servidor_ventas.py',
          answers: ['add'],
          distractors: ['install', 'run', 'start'],
          code: true,
          explain: 'claude mcp add registra el servidor; Claude Code lo inicia cuando lo necesita.',
        },
        {
          kind: 'concept',
          title: 'Crear tu propio servidor',
          body: 'Hay SDK oficiales para TypeScript, Python y otros lenguajes. Con el SDK de Python, una herramienta es una función con tipos y una descripción: el modelo lee esa descripción para saber cuándo usarla.',
          code: {
            lang: 'python',
            text: 'from mcp.server.fastmcp import FastMCP\n\nmcp = FastMCP("ventas")\n\n@mcp.tool()\ndef total_ventas(mes: str) -> float:\n    """Devuelve el total vendido en un mes (AAAA-MM)."""\n    return consultar_total(mes)\n\nif __name__ == "__main__":\n    mcp.run()  # stdio por defecto',
          },
        },
        {
          kind: 'match',
          prompt: 'Une cada término con su significado.',
          pairs: [
            ['stdio', 'Servidor local como proceso'],
            ['Streamable HTTP', 'Servidor remoto por la red'],
            ['JSON-RPC 2.0', 'Formato de los mensajes'],
            ['initialize', 'Negocia capacidades al inicio'],
          ],
          explain: 'Con esto ya puedes leer la configuración de casi cualquier servidor MCP.',
        },
        {
          kind: 'truefalse',
          statement: 'Es seguro instalar cualquier servidor MCP que encuentres en internet, porque el protocolo lo revisa por ti.',
          answer: false,
          explain: 'Un servidor puede leer datos o ejecutar acciones. Instala solo los de fuentes confiables y revisa qué permisos pide.',
        },
        {
          kind: 'choice',
          prompt: '¿Cuál es una buena práctica de seguridad con servidores MCP?',
          options: [
            'Darle a cada servidor solo los permisos mínimos que necesita',
            'Usar la misma contraseña de administrador en todos',
            'Aprobar todas las herramientas sin leerlas',
            'Guardar las claves de API dentro del prompt',
          ],
          answer: 0,
          explain: 'Mínimo privilegio: por ejemplo, un usuario de base de datos de solo lectura para un servidor de consultas.',
        },
      ],
    },
  ],
}
