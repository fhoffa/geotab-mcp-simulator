/*
 * Spanish (Latin America, es-419) overlay for the simulator.
 *
 * Display strings only: node ids, tool names, args and results stay English in
 * data/conversations.js. Events and choices are positional (null = keep the
 * English). Each node's "h" is a hash of the English it translates — when the
 * English changes, check-graph flags the node as stale; update the Spanish,
 * then run `node scripts/check-graph.js --stamp-i18n`.
 *
 * Terminology follows MyGeotab's Spanish UI where it exists (regla de
 * excepción, código de falla, ralentí, geocerca, frenado brusco…). es-ES.js
 * layers Spain-specific wording on top of this file.
 */
window.SIM_I18N = window.SIM_I18N || {};
window.SIM_I18N["es-419"] = {
  ui: {
    // ---- page chrome (index.html data-i18n / data-i18n-attr)
    "meta.title": "Geotab MCP — Simulador de experiencia",
    "hdr.sub": "Simulador de experiencia",
    "hdr.connect": "Conectar cuenta real",
    "hdr.about": "Acerca de",
    "hdr.restart": "Reiniciar",
    "hdr.settings": "Ajustes",
    "hdr.settingsTitle": "Ajustes del simulador",
    "lang.label": "Idioma",
    "md.aria": "Estado del almacén de MotherDuck",
    "md.subtitle": "Todavía no hay acciones en el almacén",
    "md.summary": "oculto",
    "empty.kicker": "Chat demo listo",
    "empty.title": "Conecta la flota de ejemplo para iniciar el simulador guiado.",
    "empty.body": "Elige prompts sugeridos; la transcripción se reproducirá con llamadas reales a herramientas MCP y datos de flota fundamentados.",
    "footer.note": "<strong>Simulador.</strong> Las respuestas están pregrabadas, pero se basan en datos reales de la flota demo de Geotab (capturados el 18–19 jun 2026). En uso real, el conector respeta tus permisos de MyGeotab y puede mostrar datos personales: revisa tus obligaciones de privacidad antes de conectar una flota en producción.",
    "landing.aria": "Bienvenida",
    "landing.eyebrow": "CONECTOR MCP DE GEOTAB",
    "landing.title": "Ya usas Geotab. Ahora hazle preguntas en lugar de armar reportes.",
    "landing.sub": "Así se ve cuando un asistente de IA se conecta a tus datos de MyGeotab en vivo a través del <strong>servidor MCP oficial</strong> de Geotab: consulta el estado de la flota, obtén diagnósticos y dispara acciones reales, todo en lenguaje natural.",
    "landing.b1": "<strong><span class=\"bullet-glyph\" aria-hidden=\"true\">ASK</span>Preguntas sobre tu flota en lenguaje natural.</strong> Revisiones semanales, triaje de fallas, \"quién está más cerca y libre ahora mismo\": respondido con datos en vivo, no con una exportación estática.",
    "landing.b2": "<strong><span class=\"bullet-glyph\" aria-hidden=\"true\">MCP</span>Empieza con Claude o usa tu propio asistente.</strong> MCP (Model Context Protocol) es un estándar abierto para conectar asistentes con herramientas: Claude, Microsoft Copilot, ChatGPT y otros clientes compatibles con MCP pueden hablar con el mismo servidor de Geotab.",
    "landing.b3": "<strong><span class=\"bullet-glyph\" aria-hidden=\"true\">DEMO</span>Prueba esta versión sin riesgo.</strong> Todo lo que sigue corre sobre una flota demo anonimizada de Geotab: sin cuenta real, sin configuración y sin riesgo para los datos de producción.",
    "landing.ctaSim": "Probar el simulador de flota",
    "landing.ctaWarehouse": "Construir un almacén en MotherDuck",
    "landing.ctaReal": "¿Listo para conectar tu cuenta real?",
    "landing.foot": "¿Ya te sientes cómodo con MCP? Entra directo abajo.",
    "landing.browse": "¿Prefieres leer primero? <a href=\"scenarios/\">Mira todas las preguntas y respuestas</a> como páginas (en inglés).",
    "settings.title": "Ajustes",
    "settings.note": "Ajusta cómo se comporta el simulador. Aquí pueden vivir más controles a medida que crezca la demo.",
    "settings.playback": "Reproducción",
    "settings.playbackBody": "Elige qué tan rápido se reproduce la transcripción MCP pregrabada.",
    "settings.speed": "Velocidad:",
    "settings.speedAria": "Velocidad de reproducción",
    "speed.xfastCopy": "Ritmo actual del simulador: lo bastante rápido para demos y recorridos.",
    "speed.realisticCopy": "Tiempos medidos: las llamadas a la API tardan uno o dos segundos y las preguntas al agente de datos, de 10 a 25 s según cuántas tablas combinen. Haz clic en la transcripción para adelantar.",
    "settings.size": "Tamaño de la conversación",
    "settings.sizeBody": "Agranda la conversación y las sugerencias para compartir pantalla o hacer una demo en un escenario, sin que el encabezado crezca. Úsalo en lugar del zoom del navegador.",
    "settings.sizeAria": "Tamaño de la conversación",
    "size.100Copy": "Normal, para leer en tu propia pantalla.",
    "size.125Copy": "Un poco más grande para compartir pantalla.",
    "size.150Copy": "Proyector o pantalla de sala de reuniones.",
    "size.200Copy": "Demo en escenario, legible desde el fondo de la sala.",
    "settings.game": "Juego de progreso de flota <span class=\"settings-flag\">experimental</span>",
    "settings.gameAria": "Juego de progreso de flota",
    "settings.gameBody": "Desactivado por defecto, para que el simulador siga siendo un simulador. Actívalo y los escenarios que explores harán crecer una flota simulada hasta los 50 vehículos, con marcas de verificación y puntos incluidos. Se guarda solo en este navegador.",
    "game.offCopy": "Simulador simple: sin puntajes ni marcas de verificación.",
    "game.on": "sí",
    "game.onCopy": "Haz crecer tu flota a medida que exploras escenarios.",
    "settings.reset": "Reiniciar progreso",
    "common.close": "✕ Cerrar",
    "about.title": "Acerca de este sitio",
    "about.built": "Creado por <strong>Felipe Hoffa</strong> — <a href=\"https://www.linkedin.com/in/hoffa\" target=\"_blank\" rel=\"noopener\">LinkedIn</a>.",
    "about.videoTitle": "Video demo del conector MCP de Geotab",
    "about.video": "🎥 Mira cómo el conector MCP oficial de Geotab permite que los asistentes de IA investiguen problemas de la flota, automaticen alertas y coordinen acciones entre herramientas como Gmail y calendarios (video en inglés): <a href=\"https://youtube.com/watch?v=7uMXqWfxlC0\" target=\"_blank\" rel=\"noopener\">abrir en YouTube</a>.",
    "about.learn": "Conoce más sobre el conector real en la página del <a href=\"https://www.geotab.com/geotab-mcp-connector/\" target=\"_blank\" rel=\"noopener\">Conector MCP de Geotab</a>.",
    "about.mcp": "¿Nuevo en MCP? El <strong>Model Context Protocol</strong> es el estándar abierto que permite a los asistentes de IA llamar herramientas externas como MyGeotab; consulta <a href=\"https://modelcontextprotocol.io\" target=\"_blank\" rel=\"noopener\">modelcontextprotocol.io</a>.",
    "about.bug": "¿Encontraste un error o quieres ver otro escenario? Abre un <a href=\"https://github.com/fhoffa/geotab-mcp-simulator/issues\" target=\"_blank\" rel=\"noopener\">issue en GitHub</a>.",
    "real.title": "Conecta tu cuenta real de Geotab",
    "real.note": "Tres cosas que hacer antes de que un asistente de IA toque los datos reales de tu flota.",
    "real.s1": "<strong>Obtén acceso a una base de datos de MyGeotab.</strong> La forma más rápida de empezar es una base de datos demo gratuita: regístrate en <a href=\"https://my.geotab.com/registration.html\" target=\"_blank\" rel=\"noopener\">my.geotab.com/registration.html</a> para practicar primero con datos anonimizados (la misma forma que este simulador, sin conductores ni vehículos reales). Para acceso de producción, pídelo a tu representante de cuenta de Geotab o al administrador de tu flota.",
    "real.s2": "<strong>Conecta el conector MCP de Geotab a tu asistente preferido.</strong> Geotab publica un servidor MCP (Model Context Protocol) oficial. La forma más rápida: está listado en los directorios de Claude y ChatGPT, y vienen más. Microsoft Copilot y cualquier otro cliente compatible con MCP pueden agregar el mismo servidor por su URL.",
    "real.docs": "Empieza con la guía oficial de Geotab: <a href=\"https://support.geotab.com/help/mygeotab/access-and-administration/mygeotab-mcp/getting-started-with-mygeotab-mcp\" target=\"_blank\" rel=\"noopener\">Getting started with MyGeotab MCP</a> (en inglés). La versión rápida está abajo.",
    "real.optA": "Opción A: búscalo en el directorio de tu asistente",
    "real.optAClaude": "<strong>Claude:</strong> abre la <a href=\"https://claude.ai/directory/mygeotab-mcp-prod?open_in_browser=1\" target=\"_blank\" rel=\"noopener\">ficha de MyGeotab MCP</a> (o <strong>Directory</strong> → busca \"Geotab\") y haz clic en <strong>Connect to Claude</strong>. <a href=\"https://www.linkedin.com/feed/update/urn:li:activity:7498420900682153984/\" target=\"_blank\" rel=\"noopener\">Mira el recorrido</a>.",
    "real.optAChatgpt": "<strong>ChatGPT:</strong> abre <a href=\"https://chatgpt.com/plugins\" target=\"_blank\" rel=\"noopener\"><strong>Plugins</strong></a>, busca \"Geotab\", elige <strong>MyGeotab MCP</strong> y toca <strong>Install plugin</strong>. <a href=\"https://www.linkedin.com/feed/update/urn:li:activity:7508970838931435520/\" target=\"_blank\" rel=\"noopener\">Mira el recorrido</a> (todo desde un teléfono).",
    "real.optAEither": "En cualquier caso, inicias sesión en MyGeotab una vez y apruebas la conexión; tus permisos actuales se mantienen tal cual.",
    "real.optB": "Opción B: agrégalo por URL en cualquier otro cliente",
    "real.optBSub": "Por ejemplo, el conector personalizado de Claude:",
    "real.optB1": "Ve a <strong>claude.ai → Settings → Connectors</strong> y haz clic en <strong>Add custom connector</strong>.",
    "real.optB2": "Escribe un <strong>nombre</strong> (p. ej., \"Geotab\") y la <strong>URL del servidor MCP remoto</strong>: <code>https://mcp.geotab.com/mygeotab</code>. Deja vacíos los campos de OAuth: el servidor de Geotab se encarga de eso.",
    "real.shotAlt": "El diálogo \"Add custom connector\" de Claude, con el nombre Geotab y la URL https://mcp.geotab.com/mygeotab ya completados",
    "real.optB4": "Haz clic en <strong>Add</strong>: Claude te redirige a una pantalla de inicio de sesión de MyGeotab. Entra con tu usuario y contraseña de MyGeotab y aprueba la conexión.",
    "real.optB5": "De vuelta en el cliente, el conector ahora aparece como <strong>Connected</strong>. Actívalo para un chat desde el selector de herramientas/conectores (el ícono de conector debajo del cuadro de mensaje) y pregúntale cualquier cosa que hayas probado en este simulador.",
    "real.setupFoot": "Microsoft Copilot y otros clientes compatibles con MCP siguen el mismo patrón: agrega un conector MCP personalizado/remoto, apúntalo a <code>https://mcp.geotab.com/mygeotab</code> e inicia sesión con tus credenciales de MyGeotab cuando te lo pida.",
    "real.s3": "Ten claro qué estás exponiendo.",
    "real.piiLead": "<strong>Antes de conectar una base de datos de producción:</strong> el conector hereda tus permisos de MyGeotab, así que el asistente puede ver todo lo que tú ves, incluidos datos personales (nombres de conductores, números de empleado, correos, historial de ubicación preciso).",
    "real.pii1": "Revisa el DPA de tu proveedor de IA y tus obligaciones de GDPR / minimización de datos.",
    "real.pii2": "Pídele al asistente que trabaje a nivel de vehículo/activo: que evite nombres de conductores, correos y números de teléfono en sus respuestas.",
    "real.pii3": "Las bases de datos demo (como la de arriba) están anonimizadas (\"Demo - 01\", sin datos reales de conductores), así que puedes explorarlas con libertad.",
    "real.piiFoot": "Esto no es asesoría legal: consulta con tu propio equipo legal o de cumplimiento antes de conectar datos de producción.",
    // ---- runtime strings (UI_EN in app.js)
    "conn.off": "Sin conexión",
    "conn.geotab": "Conectado · Geotab",
    "conn.carto": "Conectado · Geotab + CARTO",
    "conn.motherduck": "Conectado · Geotab + MotherDuck",
    "conn.multi": "Conectado · Siete sistemas",
    "speed.xfast": "muy rápido",
    "speed.realistic": "realista",
    "game.off": "no",
    "chat.you": "tú",
    "chat.database": "base de datos · {db}",
    "tool.calling": "Llamando a {name}…",
    "tool.aria": "Llamada a herramienta {name}: mostrar solicitud y respuesta",
    "tool.action": "acción",
    "tool.done": "listo",
    "tool.request": "Solicitud",
    "tool.response": "Respuesta",
    "tool.hint": "☝ Eso es una <strong>llamada a herramienta MCP</strong>: el asistente usa el Model Context Protocol para trabajar con un sistema conectado. Haz clic en la tarjeta para ver la solicitud y la respuesta exactas. Con conectores reales, estas llamadas se ejecutan en vivo contra los sistemas que autorices.",
    "confirm.head": "✅ Listo: esto cambió en MyGeotab",
    "confirm.simulated": " (simulado)",
    "endcard.foot": "El mismo conector funciona en Microsoft Copilot, ChatGPT, Cursor, Windsurf y otros clientes MCP · geotab.com",
    "endcard.cta": "Prueba esto con tu propia flota →",
    "warehouse.title": "Almacén",
    "warehouse.sample": "Filas de ejemplo",
    "warehouse.rows": "filas",
    "warehouse.row": "fila",
    "warehouse.noRows": "0 filas",
    "warehouse.show": "Mostrar el estado del almacén de MotherDuck",
    "warehouse.hide": "Ocultar el estado del almacén de MotherDuck",
    "warehouse.table": "{n} tabla",
    "warehouse.tables": "{n} tablas",
    "warehouse.empty": "vacía",
    "warehouse.updated": "Actualizado",
    "warehouse.pointer": "Abre el panel **Almacén** de arriba para explorar tus tablas y esquemas bronze/silver/gold.",
    "chart.aria": "Gráfico: ",
    "map.aria": "Mapa. ",
    "map.zone": "Zona: {label}",
    "map.markers": "Marcadores: {labels}",
    "map.street": "Mapa de calles",
    "map.disclosure": "Capa ilustrativa sobre mapa base © colaboradores de OpenStreetMap, © CARTO · no es seguimiento en vivo",
    "media.disclosure": "Reconstrucción ilustrativa · generada con IA, no es una captura MCP en vivo",
    "media.fallback": "No se encontró el clip: consulta media/README.md para generarlo y agregarlo.",
    "progress.fleet": "🚚 La flota creció a <strong>{fleet}</strong> vehículos",
    "progress.points": "{points} pts · {done}/{total} escenarios explorados",
    "progress.full": "🏆 Flota completa de 50 vehículos desbloqueada. ¿Listo para manejar una real? Usa \"Conectar cuenta real\" arriba.",
    "progress.summary": "🚚 {fleet} vehículos · {points} pts · {done}/{total} escenarios",
    "tray.hint": "Elige un prompt sugerido para continuar el simulador:",
    "chip.start": "Empieza aquí",
    "chip.explored": "explorado",
  },
  nodes: {
  "connect": {
    h: "f2f47efa",
    events: [
      /*0 assistant*/ { text: "Hola, soy un asistente. Cuando conectes el conector MCP de Geotab, podré leer datos en vivo de tu flota y realizar acciones sobre ella, aquí mismo en el chat, sin un panel aparte.\n" +
        "\n" +
        "(Vale la pena saberlo: MCP es el *Protocolo de Contexto de Modelo* (Model Context Protocol), un estándar abierto para conectar asistentes de IA con herramientas, y el conector es simplemente un servidor MCP abierto. Copilot, ChatGPT, Claude: cualquier cliente que hable MCP puede conectarse al mismo. Ningún asistente es especial aquí: Claude y ChatGPT ya lo incluyen en sus directorios, y cualquier otro cliente puede agregarlo por URL.)\n" +
        "\n" +
        "Un detalle práctico: el servidor MCP no conoce ni enumera automáticamente todas las bases de datos a las que tu cuenta tiene acceso. Necesitas saber el nombre de la base de datos que quieres y pedirle al asistente que la use.\n" +
        "\n" +
        "Esta página en particular es un simulador, así que harás clic en preguntas sugeridas en lugar de escribir, y las respuestas están pregrabadas, pero los números detrás de todo vienen de flotas demo reales de Geotab. Conéctalo y te muestro." },
    ],
    choices: [
      { label: "🔌 Conectar el conector MCP de Geotab",
        say: "Conecta el conector MCP de Geotab." },
      { label: "🎥 Ver primero el video demo de 2 minutos" },
    ],
  },
  "authorize": {
    h: "b448ca92",
    events: [
      /*0 system*/ { text: "Abriendo la autorización de Geotab…" },
      /*1 tool*/ { summary: "sesión establecida" },
      /*2 system*/ { text: "Conectado a Geotab. El conector no devuelve una lista maestra de todas las bases de datos a las que tienes acceso; el usuario necesita saber qué nombre de base de datos pedir. Para este simulador usamos dos nombres de bases de datos demo conocidos:\n" +
        "- demo_vegas — Las Vegas, EE. UU. · 50 vehículos\n" +
        "- demo_spain — España (Galicia + Valencia) · 50 vehículos" },
    ],
  },
  "hub": {
    h: "50abab94",
    events: [
      /*0 assistant*/ { text: "Ya estás conectado. ¿Qué quieres revisar?\n" +
        "\n" +
        "(En el conector real simplemente lo escribirías; aquí, elige una de las opciones de abajo. No le des muchas vueltas: cada respuesta ofrece seguimientos naturales, así que cualquier puerta lleva a las demás. **⭐ Empieza aquí** es el recorrido más rápido.)" },
    ],
    choices: [
      { group: "⭐ Empieza aquí",
        label: "📋 La revisión del lunes por la mañana",
        say: "Dame mi revisión semanal de la flota de los últimos 7 días: fallas, ralentí y conducción brusca, infracciones de HOS, pendientes de DVIR y actividad de viajes. Que sea un resumen corto sobre el que pueda actuar." },
      { group: "⭐ Empieza aquí",
        label: "🛡️ Evaluar mis 3 principales riesgos de seguridad + soluciones",
        say: "Evalúa mi flota para encontrar los tres principales riesgos de seguridad y sugiere acciones correctivas." },
      { group: "⭐ Empieza aquí",
        label: "🦆 Construir un data warehouse en MotherDuck",
        say: "Enséñame a construir un data warehouse de Geotab en MotherDuck usando llamadas MCP: configuración, primera carga y actualización incremental." },
      { group: "⭐ Empieza aquí",
        label: "💰 ¿Por dónde pierde dinero mi flota?",
        say: "¿Por dónde pierde dinero mi flota? Suma los ahorros recuperables y arma el caso de ROI." },
      { group: "🛟 Seguridad",
        label: "🚦 ¿Quiénes son mis conductores más riesgosos?",
        say: "¿Quiénes son mis diez conductores más riesgosos esta semana y cuáles fueron sus principales eventos?" },
      { group: "🛟 Seguridad",
        label: "🛑 Frenado brusco por conductor (30 días)",
        say: "Muéstrame un desglose de los eventos de frenado brusco por conductor en los últimos 30 días." },
      { group: "🛟 Seguridad",
        label: "🏫 ¿Exceso de velocidad en zonas escolares este mes?",
        say: "¿Qué conductores han tenido infracciones por exceso de velocidad en zonas escolares este mes?" },
      { group: "🛟 Seguridad",
        label: "❓ ¿Por qué subieron las alertas de velocidad?",
        say: "Nuestras alertas de exceso de velocidad subieron esta semana. ¿Por qué? ¿Es toda la flota o unos pocos vehículos? Desglósamelo." },
      { group: "🛟 Seguridad",
        label: "🛣️ ¿De verdad esa vía era tan rápida?",
        say: "Un conductor está disputando una alerta de exceso de velocidad en Demo - 01. Obtén el límite de velocidad señalizado a lo largo de su ruta real para que podamos entrenarlo con hechos, no con recuerdos." },
      { group: "🛟 Seguridad",
        label: "🤖 Preguntarle al agente de datos de Geotab",
        say: "Pregúntale al agente de datos de Geotab: ¿qué 5 vehículos tuvieron más eventos de exceso de velocidad en los últimos 7 días, y cuántos cada uno?" },
      { group: "🔧 Mantenimiento",
        label: "🔧 Priorizar la lista de trabajo de mantenimiento",
        say: "Tengo un montón de fallas en la flota de España. ¿Están en todas partes o en unos pocos vehículos? Dame una lista de trabajo priorizada para el taller." },
      { group: "🔧 Mantenimiento",
        label: "📅 ¿Qué tiene el servicio vencido ahora mismo?",
        say: "¿Qué vehículos tienen vencido el mantenimiento programado ahora mismo?" },
      { group: "🔧 Mantenimiento",
        label: "⚠️ Códigos de falla + gravedad (últimos 7 días)",
        say: "Muéstrame los códigos de falla registrados en los últimos siete días y su gravedad." },
      { group: "🔧 Mantenimiento",
        label: "⏱️ Mayor tiempo de inactividad no planificado este trimestre",
        say: "¿Qué activos han tenido más tiempo de inactividad no planificado este trimestre?" },
      { group: "🔧 Mantenimiento",
        label: "❓ ¿Por qué Demo - 08 sigue fallando?",
        say: "Demo - 08 sigue apareciendo en la lista de fallas. ¿Por qué? Investígalo y no te quedes con la primera explicación." },
      { group: "🔧 Mantenimiento",
        label: "📧 Falla → correo al taller → agendar servicio",
        say: "Una de nuestras camionetas acaba de registrar una falla. Obtén los detalles, redacta un correo al taller pidiéndoles que la revisen y pon un horario tentativo de servicio en mi calendario para mañana por la mañana." },
      { group: "🚀 Operaciones",
        label: "⛽ Rendimiento de combustible por tipo de vehículo",
        say: "¿Cuál es mi rendimiento de combustible promedio por tipo de vehículo este mes?" },
      { group: "🚀 Operaciones",
        label: "💤 Mayores tiempos en ralentí la semana pasada",
        say: "Muéstrame qué rutas tuvieron los mayores tiempos en ralentí la semana pasada." },
      { group: "🚀 Operaciones",
        label: "🔋 Candidatos para reemplazo por eléctricos",
        say: "¿Qué vehículos son candidatos para reemplazo por eléctricos según sus patrones de kilometraje diario?" },
      { group: "🚀 Operaciones",
        label: "🚐 ¿Qué hay realmente en mi flota?",
        say: "¿Qué marcas y modelos tengo realmente en la flota de España, y cuáles son candidatos realistas para pasar a eléctricos?" },
      { group: "🚀 Operaciones",
        label: "🌍 Reaccionar a una zona de bajas emisiones",
        say: "La zona de bajas emisiones de Valencia se endurece en 2026. Revisa las reglas actuales y dime si mi flota circula por esa zona y cuánto nos costaría una entrada no permitida." },
      { group: "🚀 Operaciones",
        label: "🧪 Probar crear y eliminar una zona/regla",
        say: "Antes de automatizar cualquier cosa con zonas y reglas, guíame para crear una zona y una regla de prueba desechables, verificar que existan, luego eliminar ambas y confirmar que de verdad desaparecieron, no que solo se desactivaron." },
      { group: "🧠 Automatiza y comparte",
        label: "🛠️ Convertir mi revisión semanal en una skill del equipo",
        say: "Empaqueta mi revisión semanal de la flota en una skill reutilizable para que yo, y cualquiera de mi equipo, pueda correr exactamente la misma revisión con solo pedirla." },
      { group: "🧠 Automatiza y comparte",
        label: "⚡ Resolver 5 tareas de la flota en una sola petición",
        say: "Tengo varias tareas de la flota pendientes: crear una geocerca para el depósito, una alerta de ralentí, borrar las fallas de una camioneta que ya pasó por servicio, agrupar mis vehículos de Valencia y enviar las alertas a un gerente." },
      { group: "🧠 Automatiza y comparte",
        label: "🧑‍🏫 Redactar notas de coaching para un gerente",
        say: "Identifica a los conductores que necesitan coaching y redacta un resumen que pueda enviar a su gerente." },
      { group: "🚚 Otras herramientas y dirección",
        label: "🧭 ¿Qué puede hacer CARTO con mi flota?",
        say: "Hago entregas en Las Vegas y estoy pensando en sumar otra base. Tengo Geotab y CARTO conectados. ¿Qué puedo hacer con los dos juntos?" },
      { group: "🚚 Otras herramientas y dirección",
        label: "🚐 ¿Quién está más cerca y libre ahora mismo?",
        say: "Acaba de entrar un trabajo cerca del centro de Las Vegas. ¿Qué vehículo está más cerca y realmente disponible ahora mismo?" },
      { group: "🚚 Otras herramientas y dirección",
        label: "🧩 Ver qué pueden hacer siete herramientas juntas",
        say: "Muéstrame qué puedo hacer con Geotab, las tarjetas de combustible, ServiceTitan y RingCentral trabajando juntos." },
      { group: "🚚 Otras herramientas y dirección",
        label: "💼 Resolver una disputa por entrega tardía (Salesforce)",
        say: "Un cliente está disputando una entrega tardía de ayer y está registrada como un caso abierto en Salesforce. Compara la hora real de llegada de Demo - 12 al sitio del cliente con el caso y registra la prueba en el caso." },
      { group: "🚚 Otras herramientas y dirección",
        label: "📊 Dame un resumen para el directorio, ambas flotas",
        say: "Dame un resumen a nivel de directorio de ambas flotas (utilización, seguridad, mantenimiento y sostenibilidad) en cinco números." },
    ],
  },
  "ep1-answer": {
    h: "10e49793",
    events: [
      /*0 assistant*/ { text: "Déjame armar esto, empezando por cuántos vehículos están reportando realmente." },
      /*1 tool*/ null,
      /*2 assistant*/ { text: "50, todos reportando. Ahora la pregunta que de verdad importa: ¿hay fallas activas esta semana?" },
      /*3 tool*/ { summary: "0 fallas activas" },
      /*4 assistant*/ { text: "Cero. Así que, pase lo que pase esta semana, es comportamiento, no averías. Voy a revisar las excepciones de conducción." },
      /*5 tool*/ { summary: "todas RulePostedSpeeding · el exceso de velocidad es de toda la flota (ver nota)" },
      /*6 assistant*/ { text: "Todas las excepciones de esta semana son por exceder el límite señalizado, y están repartidas entre muchos vehículos, no concentradas en uno. Una última cosa antes de redactarlo: voy a revisar por muestreo los conjuntos de reglas de HOS para saber qué aplica realmente." },
      /*7 tool*/ { summary: "conjuntos de reglas por conductor (p. ej. USA Property 60-hour / 7-day)" },
      /*8 assistant*/ { text: "Bien, esta es tu semana en demo_vegas.\n" +
        "\n" +
        "Primero lo bueno: 50 vehículos, todos reportando, cero fallas activas. Una semana realmente limpia en mantenimiento.\n" +
        "\n" +
        "Lo que hay que revisar es el exceso de velocidad, y no es un conductor: es toda la flota. Los eventos por exceder el límite señalizado están repartidos entre muchos vehículos, con los peores muy parejos y ninguna camioneta despegándose del resto. Eso cambia la solución: no es una conversación con una persona, es un tema de política, más una alerta en vivo para detectarlo en el momento y no el lunes siguiente.\n" +
        "\n" +
        "Dos salvedades para que no lo sobreinterpretes: HOS es solo por conductor (la API no devuelve infracciones sin nombrar a alguien), así que lo que hice fue una revisión por muestreo, no un visto bueno de toda la flota. Y DVIR no tiene nada registrado esta semana, lo que interpreto como \"nada que reportar\" y no como \"nadie las está llenando\", pero vale la pena confirmarlo de tu lado.\n" +
        "\n" +
        "(No incluí el conteo de viajes: el contador histórico total no es un número semanal con sentido, así que lo dejé fuera en lugar de reportar algo engañoso.)\n" +
        "\n" +
        "Esta es la versión de un resumen que antes implicaba sacar cuatro reportes y cruzarlos a mano: probablemente 30–45 minutos un lunes. Esto fue una sola petición.\n" +
        "\n" +
        "Una cosa antes de archivarlo: ese es *mi* formato por defecto, varios párrafos de prosa. Si esto se va a convertir en tu ritual de los lunes, dilo ahora. ¿Demasiado largo? ¿Orden equivocado? ¿Lo quieres visual? Lo que acordemos entre los dos es lo que después podemos congelar en una skill para todo tu equipo." },
    ],
    choices: [
      { label: "📊 Demasiada prosa: grafica el exceso de velocidad",
        say: "Útil, pero la verdad el yo del lunes no va a leer cinco párrafos. Hazlo visual: grafica el exceso de velocidad para ver los vehículos principales de un vistazo." },
      { label: "🤖 Verificar el exceso de velocidad con el agente de datos",
        say: "Verifica esa lectura del exceso de velocidad con el agente de datos de Geotab." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep1-shape-viz": {
    h: "f83cafd8",
    events: [
      /*0 assistant*/ { text: "Es justo, y este es exactamente el momento de decirlo, mientras todavía le estamos dando forma.\n" +
        "\n" +
        "Un detalle primero: no voy a graficar la consulta en bruto. Está limitada a las ~200 filas más recientes, así que un gráfico de eso sería solo una versión más bonita de un artefacto de paginación. Voy a pedirle al agente de datos que agregue toda la semana en toda la flota, y luego grafico el ranking real." },
      /*1 tool*/ { summary: "agregado de toda la flota → los 5 principales agrupados entre 118–142" },
      /*2 chart*/ { title: "Top 5 vehículos por eventos de exceso de velocidad · últimos 7 días (vía agente de datos)" },
      /*3 assistant*/ { text: "Ahí está la imagen, y fíjate que sostiene el argumento que hacía el párrafo. Un solo vehículo malo se vería como una barra larga y luego un precipicio; esto es una meseta, cinco vehículos a unos 20 eventos entre sí. \"Problema de toda la flota, se arregla con política\": ahora de un vistazo en lugar de en una oración.\n" +
        "\n" +
        "(Yo no graficaría el lado de mantenimiento esta semana: todas las barras serían cero. Cuando un gráfico no tiene nada que decir, la frase \"cero fallas activas\" lo dice mejor.)\n" +
        "\n" +
        "Sigamos dándole forma: ¿y el texto alrededor? ¿Las mismas seis secciones o algo más compacto?" },
    ],
    choices: [
      { label: "🧾 Titular, gráfico, tres viñetas: se reenvía",
        say: "Más compacto. Titular arriba, luego el gráfico y luego tres viñetas como máximo. Y se lo reenvío a mi gerente de operaciones, así que mantenlo simple y sin nombres de conductores." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep1-shape-brief": {
    h: "96b7b46f",
    events: [
      /*0 assistant*/ { text: "Trato hecho. La misma semana, con otra forma; así se ve tu resumen del lunes de ahora en adelante:\n" +
        "\n" +
        "**Camiones limpios, pies pesados: esta semana el exceso de velocidad es un problema de la flota, no de un conductor.**" },
      /*1 chart*/ { title: "Top 5 vehículos por eventos de exceso de velocidad · últimos 7 días (vía agente de datos)" },
      /*2 assistant*/ { text: "- Los 50 vehículos reportando, **cero fallas activas**: una semana de mantenimiento realmente limpia.\n" +
        "- **El exceso de velocidad es de toda la flota**: los cinco principales están entre 118 y 142 eventos, nadie se despega. La solución es una política más una alerta en vivo, no una sola conversación.\n" +
        "- **HOS limpio en la revisión por muestreo; DVIR sin registros**: HOS es solo por conductor, así que confirma que los equipos están llenando las inspecciones en vez de suponerlo.\n" +
        "\n" +
        "Eso es todo: se puede reenviar tal cual, habla de vehículos y no de personas, y el gráfico hace el argumento.\n" +
        "\n" +
        "Vale la pena notar lo que acaba de pasar: este formato no salió de mí, salió de la conversación. Dijiste que el tú del lunes no lee párrafos, así que el gráfico va primero. Dijiste que se reenvía, así que es simple y no nombra conductores. Eso es exactamente lo que hace que valga la pena congelarlo: ¿quieres que empaquete *esto*, con el formato y todas las trampas de datos que tuve que esquivar, en una skill que cualquiera de tu equipo pueda correr?" },
    ],
    choices: [
      { label: "🛠️ Congélalo: que esta sea la skill del equipo",
        say: "Congélalo. Empaqueta exactamente esto en una skill reutilizable para que cualquiera de mi equipo obtenga el mismo resumen con solo pedirlo." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep1-skill-first": {
    h: "ee199f9f",
    events: [
      /*0 assistant*/ { text: "Con gusto, pero no quiero empaquetar una suposición. Una skill es tan buena como la conversación de la que se congela, así que este es el plan: corro tu revisión una vez, tú me dices qué está mal (demasiado larga, formato equivocado, cosas que faltan) y lo que acordemos es lo que guardo. Corriéndola ahora." },
    ],
  },
  "ep1-skill": {
    h: "a486589e",
    events: [
      /*0 tool*/ { summary: "SKILL.md escrito: formato definido (titular → gráfico → 3 viñetas), reglas de fundamentación + sin PII por defecto" },
      /*1 assistant*/ { text: "La empaqueté como geotab-weekly-review; abre la tarjeta de arriba si quieres ver qué contiene. Cada línea se remonta a algo que pasó en esta conversación:\n" +
        "\n" +
        "- El **formato con el gráfico primero** está ahí porque dijiste que el tú del lunes no lee párrafos.\n" +
        "- El **límite de tres viñetas** y la **regla de no nombrar conductores** están ahí porque dijiste que el resumen se reenvía.\n" +
        "- La regla **\"agrega toda la ventana, nunca hagas un ranking a partir de una lista limitada\"** está ahí porque la consulta en bruto habría contado la historia equivocada antes de que el conteo de toda la semana del agente de datos la corrigiera.\n" +
        "- Además de las trampas que nunca me viste esquivar: el contador de Trip que ignora las fechas, y que HOS es solo por conductor.\n" +
        "\n" +
        "Ponla en las skills compartidas de tu equipo y cualquiera podrá decir \"corre mi revisión semanal\" y obtener exactamente el resumen que definimos: la versión cuidadosa cada vez, sin volver a discutir todo esto.\n" +
        "\n" +
        "Ese es el patrón que vale la pena copiar de toda esta demo: **primero conversaciones, después skills.** No escribas una skill desde una página en blanco: haz la revisión a mano, discútela como acabas de hacerlo y luego congela lo que acuerden. La de arriba queda pública en este proyecto como ejemplo práctico — [skills/geotab-weekly-review/SKILL.md](https://github.com/fhoffa/geotab-mcp-simulator/blob/main/skills/geotab-weekly-review/SKILL.md) — no como algo para instalar tal cual, porque las reglas que le dan valor a una skill salen de las conversaciones de *tu* flota. (Para skills compartidas listas para usar, como la del data warehouse en MotherDuck que usa la ruta de warehouse de este simulador, consulta la guía complementaria [geotab-vibe-guide](https://github.com/fhoffa/geotab-vibe-guide).)" },
      /*2 endcard*/ { lines: ["Conector MCP de Geotab", "Pregunta una vez. Automatízalo. Compártelo con todo tu equipo."] },
    ],
    choices: [
      { label: "🚐 ¿Qué hay realmente en esta flota?",
        say: "Ya que estamos: ¿qué marca y modelo son realmente estos vehículos?" },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-safety-skill": {
    h: "90a6d735",
    events: [
      /*0 tool*/ { summary: "SKILL.md escrito: puntuación ponderada, lectura sistémica vs. individual, sin PII por defecto" },
      /*1 assistant*/ { text: "La empaqueté como fleet-safety-scorecard; abre la tarjeta para ver qué contiene. No es solo una tabla de posiciones más rápida: codifica el criterio, que la puntuación está ponderada para que la gravedad pese más que el volumen, que un grupo compacto significa una solución de política y no diez conversaciones, y que un pico en una sola esquina es un problema de ruta. Además del criterio de no incluir PII por defecto, para que quien la corra obtenga la versión cuidadosa.\n" +
        "\n" +
        "Ponla en las skills compartidas de tu equipo y cualquiera podrá decir \"corre el scorecard de seguridad\" y obtener esta misma lectura." },
      /*2 endcard*/ { lines: ["Conector MCP de Geotab", "Pregunta una vez. Automatízalo. Compártelo con todo tu equipo."] },
    ],
    choices: [
      { label: "🚦 Correr el scorecard ahora",
        say: "¿Quiénes son mis diez conductores más riesgosos esta semana y cuáles fueron sus principales eventos?" },
      { label: "🧑‍🏫 Redactar las notas de coaching de esta semana",
        say: "Identifica a los conductores que necesitan coaching y redacta un resumen que pueda enviar a su gerente." },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-maint-skill": {
    h: "13de4056",
    events: [
      /*0 tool*/ { summary: "SKILL.md escrito: priorización por testigo, la seguridad primero, ruido vs. motor, sin PII por defecto" },
      /*1 assistant*/ { text: "La empaqueté como maintenance-triage; abre la tarjeta para leerla. Lleva el criterio que la hace útil: ordenar por consecuencia, para que un servicio de frenos vencido pase por delante de un cambio de aceite más grande; leer la gravedad en el testigo del tablero y no en el conteo bruto; y reconocer que 580 fallas del dispositivo suelen ser un solo trabajo de cableado, no 580 problemas.\n" +
        "\n" +
        "Ponla en tus skills compartidas y cualquiera podrá decir \"prioriza la flota\" y obtener la misma lista de trabajo priorizada." },
      /*2 endcard*/ { lines: ["Conector MCP de Geotab", "Pregunta una vez. Automatízalo. Compártelo con todo tu equipo."] },
    ],
    choices: [
      { label: "🔧 Correr la priorización ahora",
        say: "Tengo un montón de fallas en la flota de España. ¿Están en todas partes o en unos pocos vehículos? Dame una lista de trabajo priorizada para el taller." },
      { label: "📅 ¿Qué está vencido ahora mismo?",
        say: "¿Qué vehículos tienen vencido el mantenimiento programado ahora mismo?" },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-roi-skill": {
    h: "7e694a0b",
    events: [
      /*0 tool*/ { summary: "SKILL.md escrito: modelo de palancas conservador, salvedades honestas, sin doble conteo" },
      /*1 assistant*/ { text: "La empaqueté como quarterly-roi-case; abre la tarjeta para verla. El valor no está en la aritmética sino en la disciplina incorporada: el extremo bajo de cada rango, la línea de colisiones marcada como valor esperado y no como efectivo, sin contar dos veces combustible y ralentí, y cada número ligado a una cifra real de origen. Esa es la versión a la que le dicen que sí.\n" +
        "\n" +
        "Córrela cada trimestre y obtendrás el mismo caso defendible con datos frescos, sin reconstruir el modelo." },
      /*2 endcard*/ { lines: ["Conector MCP de Geotab", "Pregunta una vez. Automatízalo. Compártelo con todo tu equipo."] },
    ],
    choices: [
      { label: "📄 Redactar el one-pager de este trimestre",
        say: "Convierte esto en un caso de negocio de una página que pueda reenviarle a mi jefe." },
      { label: "💰 Volver a correr el desglose completo de ROI",
        say: "¿Por dónde pierde dinero mi flota? Suma los ahorros recuperables y arma el caso de ROI." },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep2-answer": {
    h: "a8e012f7",
    events: [
      /*0 assistant*/ { text: "Primero voy a sacar los eventos de excepción en bruto para ver quién va adelante." },
      /*1 tool*/ { summary: "las 200 más recientes de ~5,645 filas → falsa impresión de 'un caso atípico'" },
      /*2 assistant*/ { text: "En la consulta en bruto, Demo - 01 y Demo - 02 van muy por delante. Pero eso son solo los 200 eventos más recientes de unos 5,645 esta semana, aproximadamente el 3.5% de los datos. Antes de señalar a una camioneta, voy a pedirle al agente de datos que agregue toda la semana en toda la flota en lugar de solo la página más reciente." },
      /*3 tool*/ { summary: "agregado de toda la flota → los 5 principales agrupados entre 118–142, ninguna camioneta se despega" },
      /*4 assistant*/ { text: "Esto es lo que realmente pasó. Una consulta rápida en bruto solo devuelve los ~200 eventos más recientes, y resulta que esos se concentran en un par de camionetas, lo que hace parecer que Demo - 01 es el problema.\n" +
        "\n" +
        "No lo es: eso es un artefacto de paginación, no una respuesta. Esas 200 filas son alrededor del 3.5% de los 5,645 eventos de esta semana. Cuando el agente de datos cuenta toda la semana en todos los vehículos, Demo - 01 ni siquiera está en primer lugar: es Demo - 16 con 142, luego Demo - 01 con 134, luego 129, 121 y 118. Es una variación real, no un empate, pero nadie se despega como lo haría un verdadero caso atípico (piensa en 2–3 veces el siguiente vehículo, no 1.2 veces).\n" +
        "\n" +
        "Así que no es una camioneta, es toda la flota. El \"por qué\" no es una persona, es sistémico: rutas compartidas, límites compartidos, expectativas compartidas. Eso requiere otra solución: no una conversación con un conductor, sino un cambio de política más una barrera de control en vivo.\n" +
        "\n" +
        "(Para ser justos, recorrer los 5,645 eventos o simplemente contar bien por vehículo también lo habría detectado; simplemente no debí confiar en la primera página.)" },
      /*5 chart*/ { title: "Top 5 vehículos por eventos de exceso de velocidad · últimos 7 días (vía agente de datos)" },
    ],
    choices: [
      { label: "🔔 Configurar una alerta de velocidad para toda la flota",
        say: "Configura una alerta por exceder el límite señalizado en toda la flota para que los eventos se marquen en vivo de ahora en adelante, y envíala a un gerente de flota." },
      { label: "🛣️ ¿De verdad esas vías eran tan rápidas?",
        say: "Obtén los límites de velocidad señalizados a lo largo de la ruta de Demo - 01." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep2-action": {
    h: "1517e3d8",
    events: [
      /*0 assistant*/ { text: "Manos a la obra: primero creo una regla de límite señalizado para toda la flota." },
      /*1 tool*/ { summary: "Regla creada" },
      /*2 assistant*/ { text: "La regla está activa. Ahora envío la alerta a tu gerente de flota." },
      /*3 tool*/ { summary: "Alerta enviada a 1 gerente" },
      /*4 assistant*/ { text: "Listo: la regla de límite señalizado para toda la flota está activa y la alerta va a un gerente de flota (por nombre, sin mostrar el correo). Cualquier vehículo que supere el límite señalizado se marca en el momento, no cuando corras la revisión de la próxima semana." },
      /*5 confirm*/ { changes: ["Regla \"Posted Speed — fleet-wide\" creada y activa en demo_vegas", "Notificación enviada a 1 gerente de flota"] },
      /*6 endcard*/ { lines: ["Conector MCP de Geotab", "Deja de adivinar por qué. Pregunta."] },
    ],
    choices: [
      { label: "🔧 Ahora revisa también las fallas",
        say: "Mientras esa alerta está activa, muéstrame la lista de trabajo de mantenimiento de esta flota." },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep3-answer": {
    h: "3297a318",
    events: [
      /*0 assistant*/ { text: "Voy a revisar las noticias de hoy en lugar de basarme en lo que ya sé sobre la zona de bajas emisiones de Valencia." },
      /*1 tool*/ { summary: "278 cámaras activas · multa legal de €200 · aplicación en disputa (ordenanza rechazada en dic. 2025)" },
      /*2 assistant*/ { text: "En realidad es más enredado de lo que esperaba: 278 cámaras ya activas, una multa legal de €200 en el papel, pero la ordenanza fue rechazada en diciembre, así que por ahora se está monitoreando, no multando. Voy a revisar si alguno de tus vehículos siquiera anda por esa zona antes de preocuparnos." },
      /*3 tool*/ { summary: "posiciones en vivo: Demo-23 y Demo-31 dentro del área de Valencia (~39.4°N)" },
      /*4 assistant*/ { text: "Qué bueno que revisé las noticias de hoy en lugar de quedarme con lo que ya sabía: la zona de bajas emisiones de Valencia está realmente en cambio ahora mismo. Cubre unos 27.8 km², la mayor parte de la ciudad, y ya hay 278 cámaras ANPR encendidas. La multa legal por una entrada no permitida es de €200, pero la ordenanza de la ciudad fue rechazada en diciembre, así que por ahora las cámaras están monitoreando, no multando, y ni siquiera las fuentes que encontré coinciden en si ya empezaron las sanciones. Se supone que las restricciones entran en vigor gradualmente entre 2026 y 2028, favoreciendo las etiquetas más limpias a medida que se endurecen.\n" +
        "\n" +
        "Y sí, esto te afecta: Demo - 23 y Demo - 31 están operando ahora mismo en el área de Valencia, así que, sean cuales sean las reglas finales, estás expuesto.\n" +
        "\n" +
        "Una salvedad: esto cambia de una semana a otra, así que yo lo volvería a confirmar en valencia.es antes de actuar." },
    ],
    choices: [
      { label: "🗺️ Crear la zona + alerta de entrada",
        say: "Crea una zona en Geotab que coincida con la ZBE de Valencia y agrega una alerta para cuando nuestros vehículos entren en ella." },
      { label: "🚐 ¿Cuáles son los vehículos afectados?",
        say: "¿Qué marca y modelo son Demo - 23 y Demo - 31?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep3-prefs": {
    h: "18da0c75",
    events: [
      /*0 assistant*/ { text: "Antes de configurarlo, dos preguntas rápidas para que de verdad se ajuste a tu forma de trabajar:\n" +
        "\n" +
        "Primero, ¿qué debería dispararla: solo las entradas, o también las salidas (útil si quieres confirmar que un vehículo volvió a salir de la zona)?\n" +
        "\n" +
        "Segundo, ¿quién debería recibirla: un gerente de flota o todo el grupo de operaciones de Valencia?" },
    ],
    choices: [
      { label: "🔔 Solo entrada → un gerente",
        say: "Solo alertas de entrada, enviadas a un gerente de flota." },
      { label: "🔔 Entrada + salida → todo el grupo de operaciones",
        say: "Alerta tanto de entrada como de salida, enviada a todo el grupo de operaciones de Valencia." },
    ],
  },
  "ep3-action": {
    h: "82c548ba",
    events: [
      /*0 assistant*/ { text: "Empiezo por la zona en sí: dibujando el polígono de la ZBE en Geotab." },
      /*1 tool*/ { summary: "Zona creada" },
      /*2 assistant*/ { text: "La zona está lista. Ahora la regla de entrada, que es lo que pediste." },
      /*3 tool*/ { summary: "Regla de entrada activa" },
      /*4 assistant*/ { text: "Y envío la alerta a tu gerente de flota." },
      /*5 tool*/ { summary: "Alerta enviada a 1 gerente" },
      /*6 assistant*/ { text: "Listo: la zona ZBE València está creada, la alerta de entrada está activa y va a un gerente. Te enterarás en el momento en que la aplicación de multas realmente se active, y no por una multa en el correo.\n" +
        "\n" +
        "Si más adelante quieres afinarla, podrías restringir la alerta solo a las etiquetas no permitidas (las camionetas más viejas sin distintivo ECO o Cero), pero por ahora es opcional." },
      /*7 endcard*/ { lines: ["Conector MCP de Geotab", "Las noticias cambiaron. Tu flota ya se adaptó."] },
    ],
    choices: [
      { label: "🗺️ Mostrar la zona en un mapa",
        say: "Muéstrame la zona ZBE y los vehículos afectados en un mapa." },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep3-action-wide": {
    h: "6bb56e25",
    events: [
      /*0 assistant*/ { text: "Empiezo por la zona en sí: dibujando el polígono de la ZBE en Geotab." },
      /*1 tool*/ { summary: "Zona creada" },
      /*2 assistant*/ { text: "La zona está lista. Ahora la regla: querías cubrir tanto la entrada como la salida." },
      /*3 tool*/ { summary: "Regla de entrada + salida activa" },
      /*4 assistant*/ { text: "Y envío la alerta a todo el grupo de operaciones de Valencia, no solo a un gerente." },
      /*5 tool*/ { summary: "Alerta enviada a todo el grupo de operaciones" },
      /*6 assistant*/ { text: "Listo: zona ZBE València creada, las alertas cubren entrada y salida, y llegan a todo el grupo de operaciones de Valencia, no solo a una persona. Cualquiera de ese equipo verá cuando un vehículo cruce el límite en cualquier dirección.\n" +
        "\n" +
        "El mismo paso opcional de antes si más adelante la quieres más estricta: restringirla solo a las etiquetas no permitidas." },
      /*7 endcard*/ { lines: ["Conector MCP de Geotab", "Las noticias cambiaron. Tu flota ya se adaptó."] },
    ],
    choices: [
      { label: "🗺️ Mostrar la zona en un mapa",
        say: "Muéstrame la zona ZBE y los vehículos afectados en un mapa." },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep3-map": {
    h: "c44de7c1",
    events: [
      /*0 map*/ { title: "ZBE València · zona + vehículos afectados" },
      /*1 assistant*/ { text: "Tanto Demo - 23 como Demo - 31 están ahora mismo justo dentro del límite de la zona: exactamente los dos que la nueva alerta va a vigilar." },
    ],
    choices: [
      { label: "🚐 ¿Qué marca y modelo son?",
        say: "¿Qué marca y modelo son exactamente Demo - 23 y Demo - 31?" },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-zonelife-answer": {
    h: "f088deb0",
    events: [
      /*0 assistant*/ { text: "Antes de construir algo de lo que vayas a depender, comprobemos que todo el ciclo de vida realmente funciona: crear una zona y una regla, confirmar que de verdad existen, luego eliminar ambas y confirmar que *de verdad* desaparecieron, no que solo se desactivaron. Primero reviso la línea base actual." },
      /*1 tool*/ { summary: "0 zonas actualmente en esta base de datos" },
      /*2 tool*/ { summary: "17 reglas: el conjunto estándar (Speeding, Harsh Braking, Collision, Seatbelt, …)" },
      /*3 assistant*/ { text: "Todavía no hay zonas, ya existen 17 reglas estándar y ninguna personalizada basada en zonas. Voy a crear un par desechable, con nombres que dejen clarísimo que son datos de prueba, verificarlos, luego eliminar ambos y confirmar que los conteos vuelvan a 0 y 17." },
    ],
    choices: [
      { label: "🧪 Adelante: crea la zona + regla de prueba",
        say: "Adelante: crea una zona y una regla de prueba desechables para que podamos verificar el ciclo de vida completo, incluida la eliminación." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-zonelife-create": {
    h: "8b46a2a6",
    events: [
      /*0 assistant*/ { text: "Primero creo la zona: un pequeño polígono cerrado, con un nombre que no se pueda confundir con configuración real de la flota." },
      /*1 tool*/ { summary: "Zona creada" },
      /*2 assistant*/ { text: "La zona está lista; verifico que realmente se pueda recuperar antes de construir sobre ella, y luego agrego la regla vinculada." },
      /*3 tool*/ { summary: "rechazada: se requiere Groups" },
      /*4 assistant*/ { text: "El primer intento rebotó: `Undefined or empty ExceptionRule.Groups`. El esquema indica que `groups` es opcional, pero la API en vivo no está de acuerdo: todas las reglas reales de esta base de datos llevan `groups: [{ id: \"GroupCompanyId\" }]`, así que lo agrego y vuelvo a intentar en lugar de seguir adivinando." },
      /*5 tool*/ { summary: "Regla creada y vinculada a la zona" },
      /*6 assistant*/ { text: "Ambas creadas. Las recupero por id para confirmar que la referencia a la zona realmente se guardó, no solo que se aceptó." },
      /*7 tool*/ { summary: "confirmado: condition.zone.id coincide con la zona de prueba" },
      /*8 confirm*/ { changes: ["Zona \"ZTEST-DELETE-ME-2026-07-20\" creada en demo_vegas", "Regla \"RTEST-DELETE-ME-2026-07-20\" creada y vinculada a esa zona"] },
    ],
    choices: [
      { label: "🗑️ Ahora elimina ambas, primero la regla",
        say: "Bien: ahora elimina la regla, luego la zona, y confirma que ambas realmente desaparecieron." },
    ],
  },
  "ep-zonelife-delete": {
    h: "9d532755",
    events: [
      /*0 assistant*/ { text: "Elimino primero la regla y luego la zona: el orden más seguro y portable, sin importar lo que la API permita." },
      /*1 tool*/ { summary: "eliminada" },
      /*2 tool*/ { summary: "eliminada" },
      /*3 assistant*/ { text: "Ambas llamadas regresaron sin errores. Confirmo que realmente desaparecieron en lugar de confiar en una respuesta de éxito: reviso `Get` por id, no solo `activeTo`." },
      /*4 tool*/ { summary: "vacío: eliminada definitivamente, no retirada" },
      /*5 tool*/ { summary: "vacío: eliminada definitivamente, no retirada" },
      /*6 tool*/ { summary: "de vuelta en 0" },
      /*7 tool*/ { summary: "de vuelta en 17" },
      /*8 assistant*/ { text: "Confirmado: `Remove` realmente elimina en esta API; el `Get` de seguimiento regresó vacío, no un registro con `activeTo` en una fecha pasada. Eso importa, porque `activeFrom`/`activeTo` existen en ambas entidades para programación y fácilmente podrían confundirse con el mecanismo de eliminación; no lo son. Los conteos volvieron a la línea base (0 zonas, 17 reglas), así que no queda nada de la prueba." },
      /*9 confirm*/ { changes: ["Regla eliminada y confirmada como desaparecida (Get devuelve vacío, no un registro retirado)", "Zona eliminada y confirmada como desaparecida (Get devuelve vacío, no un registro retirado)", "Conteos de zonas y reglas de vuelta en la línea base (0 zonas / 17 reglas)"] },
      /*10 endcard*/ { lines: ["Conector MCP de Geotab", "Probado de punta a punta: crear, verificar, eliminar, verificar. No queda nada."] },
    ],
    choices: [
      { label: "⚠️ ¿Eliminar una regla borra su historial de excepciones?",
        say: "Espera: ¿esa llamada a Remove también habría borrado las excepciones históricas de esta regla? MyGeotab muestra una ventana de advertencia antes de eliminar una regla. ¿El conector MCP también advierte sobre eso?" },
      { label: "🔀 ¿Y si elimino primero la zona?",
        say: "¿Qué pasa si elimino la zona antes que la regla? ¿Da error, o la regla queda huérfana?" },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-zonelife-safety": {
    h: "10ac31ab",
    events: [
      /*0 assistant*/ { text: "Buen instinto revisarlo: voy a verlo bien en lugar de adivinar, sin tocar ninguna regla real ni su historial. Dos cosas: cuánto historial tiene realmente una regla real, y qué dice la documentación que le pasa al eliminarla." },
      /*1 tool*/ { summary: "518 eventos de excepción históricos vinculados a la regla estándar Speeding: solo lectura, nada modificado" },
      /*2 tool*/ { summary: "Documentación y soporte de MyGeotab: editar o eliminar una regla invalida las excepciones que generó" },
      /*3 assistant*/ { text: "Entonces: sí. Editar o eliminar una regla invalida su historial de `ExceptionEvent` asociado; es el comportamiento esperado dado cómo funcionan las reglas, no una falla. Lo que vale la pena hacer con cuidado es que esto no es un evento aparte en el registro de auditoría: el registro guarda el cambio de la regla en sí, no un inventario de lo que se invalidó debajo, así que no hay nada integrado que te diga después cuánto historial borró realmente un cambio.\n" +
        "\n" +
        "MyGeotab muestra una ventana de advertencia antes de una eliminación así: justo el tipo de momento en que una persona debería detenerse. Las llamadas a `Remove` que hice antes en esta prueba pasaron directo, sin preguntar, porque esa regla de prueba era nueva y no tenía excepciones asociadas, así que no había nada en juego. Pero la regla estándar real \"Speeding\" de esta misma base de datos tiene **518** eventos de excepción históricos. Cualquiera que llame a `Remove` sobre una regla así a través de este conector debería saber de antemano que tiene el mismo peso que la eliminación nativa; la capa MCP simplemente no se detiene a preguntar.\n" +
        "\n" +
        "Un hábito práctico para incorporar en cualquier automatización real: antes de llamar a `Remove` sobre una `Rule` real, revisa primero `GetCountOf(ExceptionEvent, search:{ruleSearch:{id:...}})`. `ExceptionEvent` solo lleva un id de regla, no un id de zona, así que no hay un filtro directo para una `Zone`: primero encuentra la(s) regla(s) que la referencian (`Get(Rule)`, comparando `condition.zone.id`) y luego corre el mismo conteo para cada una. Muéstrale a una persona lo que encuentres y obtén su aprobación explícita si no es cero. No confíes en que la herramienta MCP te detenga: no lo hará." },
    ],
    choices: [
      { label: "🛠️ Convertir esto en una skill de verificación reutilizable",
        say: "¿Debería esperar a que Geotab integre una protección así en el conector, o podemos empaquetar esta verificación en una skill nosotros mismos ahora mismo?" },
      { label: "🔀 ¿Y si elimino primero la zona?",
        say: "¿Qué pasa si elimino la zona antes que la regla? ¿Da error, o la regla queda huérfana?" },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-zonelife-skill": {
    h: "ca61ff48",
    events: [
      /*0 assistant*/ { text: "Buena pregunta para cerrar, y no tienes que elegir una sola opción, pero no hay razón para quedarse esperando. El hueco que acabamos de encontrar salió de probar el comportamiento real en esta misma conversación, que es la misma materia prima con la que se construye cada skill de este proyecto. Empaquetándola ahora." },
      /*1 tool*/ { summary: "SKILL.md escrito: verificación de ExceptionEvent antes de eliminar, aprobación humana ante cualquier conteo distinto de cero" },
      /*2 assistant*/ { text: "La empaqueté como geotab-safe-delete; abre la tarjeta para ver qué contiene. Es pequeña a propósito: una verificación y una regla sobre qué hacer con el resultado. La misma salvedad que con la skill de revisión semanal de antes en esta demo: queda aquí como **ejemplo práctico**, no como algo para instalar tal cual. Empaqueta tu propia versión a partir de una conversación real sobre tu propia flota, porque de ahí sale una skill en la que de verdad vale la pena confiar.\n" +
        "\n" +
        "Sobre esperar o construir: si más adelante Geotab lanza una confirmación equivalente a nivel de API o del conector, eso es estrictamente mejor; una protección de primera mano le gana a una del lado del cliente, y una skill como esta se retiraría a su favor. Pero eso no es razón para dejar el hueco abierto mientras tanto. Esta salió de probar el comportamiento real aquí mismo, el mismo patrón que cada skill de este proyecto: primero conversaciones, después skills. No necesitas la hoja de ruta de un proveedor para arreglar algo que puedes arreglar tú; solo no confundas un artefacto de demo con una protección desplegada." },
      /*3 endcard*/ { lines: ["Conector MCP de Geotab", "Pregunta una vez. Automatízalo. Compártelo con todo tu equipo."] },
    ],
    choices: [
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-zonelife-cascade": {
    h: "d81850a7",
    events: [
      /*0 assistant*/ { text: "Buena pregunta: recomendé regla-y-después-zona como opción segura por defecto, pero probemos de verdad lo contrario: un segundo par desechable, y luego eliminar la zona mientras la regla todavía la referencia." },
      /*1 tool*/ { summary: "segunda zona de prueba creada" },
      /*2 tool*/ { summary: "segunda regla de prueba creada, vinculada a la zona" },
      /*3 tool*/ { summary: "zona eliminada mientras la regla aún la referenciaba: sin error" },
      /*4 tool*/ { summary: "vacío: la regla también desapareció" },
      /*5 tool*/ { summary: "de vuelta en 17: no solo oculta, realmente eliminada" },
      /*6 assistant*/ { text: "No hubo error de integridad referencial y la regla no quedó huérfana: se eliminó en cascada junto con la zona de la que dependía. El conteo de reglas volvió directo a la línea base de 17 sin que yo llamara nunca a `Remove(Rule)` directamente sobre ella.\n" +
        "\n" +
        "Es útil saberlo, pero yo igual no escribiría scripts que dependan de esto: un comportamiento en cascada así no está documentado, y no hay garantía de que todas las combinaciones de `baseType`/`conditionType` de una regla se comporten igual. En todo lo que automatices, elimina explícitamente la regla antes que la zona: es la suposición que sigue siendo correcta aunque esta cascada en particular no lo sea." },
      /*7 confirm*/ { changes: ["Confirmado: eliminar una zona referenciada no da error, aun con una regla dependiente asociada", "La regla dependiente ZoneStop se eliminó en cascada junto con su zona (Get y el conteo lo confirman)", "Conteos de vuelta en la línea base después de ambos órdenes: sin huérfanos en ninguna prueba"] },
      /*8 endcard*/ { lines: ["Conector MCP de Geotab", "Verificado, no supuesto: la eliminación realmente elimina."] },
    ],
    choices: [
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep4-answer": {
    h: "48953206",
    events: [
      /*0 assistant*/ { text: "Cinco cosas, un solo hilo: vamos en orden. Empiezo por la geocerca del depósito." },
      /*1 tool*/ { summary: "Geocerca del depósito creada (300 m)" },
      /*2 assistant*/ { text: "Lista. Siguiente: la alerta de ralentí." },
      /*3 tool*/ { summary: "Regla de ralentí creada" },
      /*4 assistant*/ { text: "Activa: cualquier vehículo en ralentí por más de 15 minutos se marca. Ahora borro las fallas reconocidas de Demo - 06 tras su servicio." },
      /*5 tool*/ { summary: "Fallas reconocidas descartadas" },
      /*6 assistant*/ { text: "Borradas. Ahora el grupo de la región de Valencia." },
      /*7 tool*/ { summary: "Grupo creado (solo alta vía MCP)" },
      /*8 assistant*/ { text: "Creado. La última: enviar las alertas de ralentí a un gerente." },
      /*9 tool*/ { summary: "Alertas de ralentí enviadas a 1 gerente" },
      /*10 assistant*/ { text: "Las cinco listas. Un resumen para que quede registrado: una geocerca de 300 m alrededor del depósito principal, una alerta de ralentí después de 15 minutos, las fallas reconocidas de Demo - 06 borradas tras el servicio, tus vehículos de Valencia agrupados en una sola unidad para reportes y las alertas de ralentí enviadas a un gerente.\n" +
        "\n" +
        "No queda nada por configurar a mano: todo está activo ya." },
      /*11 endcard*/ { lines: ["Conector MCP de Geotab", "No solo reporta. Actúa."] },
    ],
    choices: [
      { label: "🔧 Ahora prioriza las fallas",
        say: "Ahora muéstrame la lista de trabajo de mantenimiento de esta flota." },
      { label: "🚐 ¿Qué hay en el nuevo grupo de Valencia?",
        say: "¿Qué tipo de vehículos quedaron en el grupo Valencia Region?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep5-answer": {
    h: "f3c33815",
    events: [
      /*0 system*/ { text: "Este flujo abarca tres conectores: Geotab + Gmail + Google Calendar." },
      /*1 assistant*/ { text: "Primero voy a sacar la falla de Demo - 06 para saber con qué estamos tratando realmente." },
      /*2 tool*/ { summary: "Demo - 06: dispositivo desconectado / falla de antena GPS, 18 jun 07:29" },
      /*3 assistant*/ { text: "Dispositivo desconectado más una falla de antena GPS: dejará de reportar su posición hasta que alguien lo revise. Voy a obtener la marca, el modelo y la placa para que el taller sepa qué le va a llegar." },
      /*4 tool*/ { summary: "Demo - 06: Mercedes-Benz Sprinter, placa VAL-4471-B" },
      /*5 assistant*/ { text: "Mercedes-Benz Sprinter, placa VAL-4471-B. Redactando ahora el correo al taller; lo dejo en Borradores, no lo envío sin que lo revises primero." },
      /*6 tool*/ { summary: "Borrador guardado (NO enviado)" },
      /*7 assistant*/ { text: "Guardado, no enviado. Ya que estoy aquí, también voy a apartar un horario tentativo de servicio para que no pierdas la ventana de reserva mientras esperas responder." },
      /*8 tool*/ { summary: "Horario tentativo de servicio: mañana 09:00" },
      /*9 assistant*/ { text: "Bien, así quedó todo entre tres herramientas. Demo - 06 registró una falla de dispositivo desconectado / antena GPS el día 18: es una Mercedes-Benz Sprinter, placa VAL-4471-B, y dejará de reportar su posición hasta que la revisen. Redacté un correo al taller con los datos del vehículo y de la falla, pero lo dejé en Borradores: no sale hasta que lo revises. Y puse un horario tentativo en el calendario para mañana a las 09:00, para que no pierdas la ventana de reserva mientras tanto.\n" +
        "\n" +
        "El borrador está ahí para cuando estés listo.\n" +
        "\n" +
        "(Esta demo apunta a un buzón y un calendario de prueba, nunca a un destinatario real.)" },
    ],
    choices: [
      { label: "📤 Enviar el borrador ahora",
        say: "Se ve bien: envía el borrador ahora." },
      { label: "🗓️ Solo confirmar el horario, retener el correo",
        say: "Deja el correo en Borradores por ahora; solo confirma la reserva en el calendario." },
    ],
  },
  "ep5-send": {
    h: "87ec946b",
    events: [
      /*0 tool*/ { summary: "Enviado a garage@test-mailbox.example" },
      /*1 assistant*/ { text: "Enviado. El taller ya tiene los detalles de la falla y la placa, y el horario de las 09:00 ya está en el calendario esperando su confirmación." },
      /*2 endcard*/ { lines: ["Conector MCP de Geotab", "Tu flota, conectada a las herramientas que ya usas."] },
    ],
    choices: [
      { label: "🚐 ¿Qué tipo de camioneta es Demo - 06?",
        say: "¿Qué marca y modelo es Demo - 06?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep5-hold": {
    h: "711c68c4",
    events: [
      /*0 assistant*/ { text: "Entendido: el correo se queda intacto en Borradores, y dejo el horario de las 09:00 en el calendario para que la ventana de reserva no se pierda mientras decides. No ha salido nada." },
      /*1 endcard*/ { lines: ["Conector MCP de Geotab", "Tu flota, conectada a las herramientas que ya usas."] },
    ],
    choices: [
      { label: "🚐 ¿Qué tipo de camioneta es Demo - 06?",
        say: "¿Qué marca y modelo es Demo - 06?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-field-service-open": {
    h: "a907cda7",
    events: [
      { text: "Hagamos la prueba. Imagina que estás por cerrar el día. Pregúntame cómo van tus trabajos de campo y si hay algo en tu bandeja de entrada que todavía requiera tu atención." },
      { alt: "Diapositiva de servicio de campo que cruza datos operativos y muestra acciones de seguimiento en Slack y RingCentral." },
    ],
    choices: [
      { label: "📨 Pedir una revisión de fin de día", say: "¿Cómo van los trabajos de campo de hoy? ¿Hay algo en mi bandeja que deba atender antes de cerrar el día?" },
      { label: "↩︎ Preguntar otra cosa", say: "Déjame probar otra cosa." },
    ],
  },
  "ep-field-service-discover": {
    h: "469eb0fa",
    events: [
      { text: "Voy a revisar el tablero de trabajos y los correos de despacho." },
      { summary: "10 completados · 2 en curso" },
      { summary: "Un correo de despacho pendiente" },
      { summary: "Falta verificar el horario y la inspección de Unit 42" },
      { text: "**ServiceTitan** muestra 10 trabajos marcados como completados y 2 todavía en curso.\n\nEn **Gmail** encontré un correo de despacho: **«Relevo de la tarde: ¿puedes revisar Unit 42?»** Dicen que el técnico aún estaba terminando aunque ST-1042 ya figuraba como completado. También dicen que la lista de inspección de la mañana está en blanco. No veo ninguna respuesta todavía. ¿Quieres que revise qué muestra Geotab?" },
    ],
    choices: [
      { label: "🔎 Comparar Unit 42 con los registros", say: "Sí, revisa las dos cosas. Y fíjate si cuadran la hora de entrada y el cargo de combustible." },
      { label: "↩︎ Preguntar otra cosa", say: "Déjame probar otra cosa." },
    ],
  },
  "ep-field-service-check": {
    h: "6090aa74",
    events: [
      { text: "Sí. Voy a buscar el trabajo que menciona el correo y compararlo con los registros del vehículo, del turno y del combustible." },
      { summary: "Unit 42 · TECH-07 · completado a las 2:10 PM" },
      { summary: "Muestra de GPS · salió a las 7:08 AM · cerca del sitio a las 2:36 PM" },
      { summary: "No se encontró un informe de inspección antes de la salida" },
      { summary: "Entrada a las 7:00 AM" },
      { summary: "Cargo de combustible de Unit 42 a las 8:03 AM" },
      { text: "La entrada y el cargo de combustible cuadran: **Timesheets** registra la entrada del técnico a las 7:00 AM y el **registro de la tarjeta de combustible** muestra un cargo en la tarjeta asignada a Unit 42 a las 8:03 AM.\n\nYo dejaría el pendiente abierto. **Geotab** muestra que el vehículo salió a las 7:08 AM y no encontré ahí una inspección previa registrada antes de la salida. Eso no significa que no se haya hecho. **ServiceTitan** marcó ST-1042 como completado a las 2:10 PM, pero **Geotab** todavía ubicó al vehículo cerca del sitio a las 2:36 PM: 26 minutos después. Eso cuadra con lo que oyó despacho, pero el GPS no nos dice a qué hora acabó el trabajo." },
    ],
    choices: [
      { label: "📝 Redactar los mensajes", say: "Redacta una nota para despacho y un SMS para el conductor. Quiero ver los dos primero." },
      { label: "↩︎ Preguntar otra cosa", say: "Déjame probar otra cosa." },
    ],
  },
  "ep-field-service-drafts": {
    h: "f0b68847",
    events: [{ text: "Esto es lo que enviaría. Todavía no ha salido nada.\n\n**Slack · #dispatch**\n\n> " + window.SAMPLE_DATA.fieldService.slackMessage +
      "\n\n**SMS por RingCentral · Conductor asignado a Unit 42**\n\n> " + window.SAMPLE_DATA.fieldService.driverMessage }],
    choices: [
      { label: "✏️ Ajustar el tono", say: "Haz la nota de Slack más firme, pero mantén un tono amable en el SMS. No quiero que parezca que estamos culpando al conductor." },
      { label: "📤 Enviar ambos tal cual", say: "Se ven bien. Envía los dos tal cual." },
      { label: "💬 Enviar solo por Slack", say: "Envía la nota de Slack, pero todavía no le mandes el SMS al conductor." },
      { label: "No enviar ninguno", say: "Por ahora no envíes ninguno." },
    ],
  },
  "ep-field-service-slack": {
    h: "5baad1f8",
    events: [
      { summary: "Comprobante simulado · enviado a #dispatch" },
      { text: "Publicado en #dispatch. El SMS al conductor sigue sin enviarse y dejé abierto el hilo de correo." },
    ],
    choices: [{ label: "↩︎ Preguntar otra cosa", say: "Déjame probar otra cosa." }, { label: "↻ Reiniciar" }],
  },
  "ep-field-service-hold": {
    h: "0688b14c",
    events: [{ text: "No envié nada. Los dos borradores están aquí en el chat y el hilo de correo sigue abierto." }],
    choices: [{ label: "📝 Volver a ver los borradores", say: "Muéstrame los borradores otra vez." }, { label: "↩︎ Preguntar otra cosa", say: "Déjame probar otra cosa." }],
  },
  "ep-field-service-send": {
    h: "98183b2a",
    events: [
      { summary: "Comprobante simulado · enviado a #dispatch" },
      { summary: "Comprobante simulado · enviado al conductor asignado de Unit 42" },
      { text: "Listo: publiqué los hallazgos en #dispatch y le mandé un SMS al conductor para que revise la inspección cuando esté estacionado de forma segura. Dejé abierto el hilo de correo." },
    ],
    choices: [
      { label: "↩︎ Preguntar otra cosa", say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-field-service-revised": {
    h: "e67e5713",
    events: [{ text: "La nota de Slack quedó más directa y el SMS más informal. ¿Cómo los ves?\n\n**Slack · #dispatch**\n\n> " + window.SAMPLE_DATA.fieldService.revisedSlackMessage +
      "\n\n**SMS por RingCentral · Conductor asignado a Unit 42**\n\n> " + window.SAMPLE_DATA.fieldService.revisedDriverMessage }],
    choices: [
      { label: "📤 Enviar ambos tal cual", say: "Se ven bien. Envía los dos tal cual." },
      { label: "💬 Enviar solo por Slack", say: "Envía la nota de Slack, pero todavía no le mandes el SMS al conductor." },
      { label: "No enviar ninguno", say: "Por ahora no envíes ninguno." },
    ],
  },
  "ep-field-service-revised-slack": {
    h: "5baad1f8",
    events: [
      { summary: "Comprobante simulado · enviado a #dispatch" },
      { text: "Publicado en #dispatch. El SMS al conductor sigue sin enviarse y dejé abierto el hilo de correo." },
    ],
    choices: [{ label: "↩︎ Preguntar otra cosa", say: "Déjame probar otra cosa." }, { label: "↻ Reiniciar" }],
  },
  "ep-field-service-revised-hold": {
    h: "0688b14c",
    events: [{ text: "No envié nada. Los dos borradores están aquí en el chat y el hilo de correo sigue abierto." }],
    choices: [{ label: "📝 Volver a ver los borradores", say: "Muéstrame los borradores otra vez." }, { label: "↩︎ Preguntar otra cosa", say: "Déjame probar otra cosa." }],
  },
  "ep-field-service-revised-send": {
    h: "98183b2a",
    events: [
      { summary: "Comprobante simulado · enviado a #dispatch" },
      { summary: "Comprobante simulado · enviado al conductor asignado de Unit 42" },
      { text: "Listo: publiqué los hallazgos en #dispatch y le mandé un SMS al conductor para que revise la inspección cuando esté estacionado de forma segura. Dejé abierto el hilo de correo." },
    ],
    choices: [
      { label: "↩︎ Preguntar otra cosa", say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep13-salesforce": {
    h: "f993720f",
    events: [
      /*0 system*/ { text: "Este flujo abarca dos conectores: Geotab + Salesforce." },
      /*1 assistant*/ { text: "Empecemos por el registro GPS: ¿dónde estuvo realmente Demo - 12 ayer?" },
      /*2 tool*/ { summary: "Demo - 12 llegó al sitio del cliente ayer a las 14:32" },
      /*3 assistant*/ { text: "Dentro de la geocerca del cliente a las 14:32, mucho antes de las 16:00. Ahora voy a buscar el caso del que realmente se trata." },
      /*4 tool*/ { summary: "Caso 00012345: \"Delivery arrived after 16:00\": Abierto" },
      /*5 assistant*/ { text: "Ese es: alega una entrega tardía. Registro en él la marca de tiempo del GPS como prueba." },
      /*6 tool*/ { summary: "Comentario registrado en el caso 00012345" },
      /*7 assistant*/ { text: "Resumen rápido entre ambas herramientas: el registro GPS de Demo - 12 la ubica dentro de la geocerca del cliente ayer a las 14:32, no después de las 16:00 como dice el caso. Encontré el caso abierto (00012345, \"Delivery arrived after 16:00\") y registré esa marca de tiempo como comentario directamente en él.\n" +
        "\n" +
        "Quien lo tome después verá la prueba ahí mismo: sin hoja de cálculo aparte, sin \"déjame revisar el rastreador\".\n" +
        "\n" +
        "(La demo apunta a una organización de Salesforce de prueba, no a un registro real de cliente.)" },
    ],
    choices: [
      { label: "✉️ Cerrar también el caso y avisar al ejecutivo",
        say: "Adelante: cierra el caso y avísale al ejecutivo de cuenta que está resuelto." },
      { label: "📌 Solo dejar la prueba registrada, sin cerrarlo",
        say: "Déjalo registrado en el caso por ahora; no lo cierres todavía." },
    ],
  },
  "ep13-close": {
    h: "2d0a417b",
    events: [
      /*0 assistant*/ { text: "Lo cierro con el registro GPS como motivo de resolución." },
      /*1 tool*/ { summary: "Caso 00012345 cerrado" },
      /*2 assistant*/ { text: "Cerrado. Ahora le aviso al ejecutivo de cuenta para que dé seguimiento con el cliente." },
      /*3 tool*/ { summary: "Ejecutivo de cuenta notificado" },
      /*4 assistant*/ { text: "El caso 00012345 está cerrado, con la marca de tiempo del GPS registrada como motivo, y el ejecutivo de cuenta ya fue notificado para dar seguimiento directamente con el cliente." },
      /*5 endcard*/ { lines: ["Conector MCP de Geotab", "La verdad de tu flota, directo en el CRM."] },
    ],
    choices: [
      { label: "🚚 ¿Qué tipo de vehículo es Demo - 12?",
        say: "¿Qué marca y modelo es Demo - 12?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep13-leaveopen": {
    h: "1c1a1758",
    events: [
      /*0 assistant*/ { text: "Listo: la prueba del GPS quedó registrada como comentario en el caso 00012345, pero dejo el caso abierto para que quien lleve la conversación con el cliente lo cierre cuando esté listo." },
      /*1 endcard*/ { lines: ["Conector MCP de Geotab", "La verdad de tu flota, directo en el CRM."] },
    ],
    choices: [
      { label: "🚚 ¿Qué tipo de vehículo es Demo - 12?",
        say: "¿Qué marca y modelo es Demo - 12?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep7-ace": {
    h: "2fad7900",
    events: [
      /*0 tool*/ { summary: "SQL generado + 5 filas en ranking + enlace CSV" },
      /*1 assistant*/ { text: "Ese es el agente de datos de Geotab haciendo lo suyo: pregunté en lenguaje natural, sin SQL, y en unos segundos escribió la consulta por su cuenta, la corrió en toda la flota y devolvió el SQL que ejecutó, las filas en ranking y un enlace al resultado completo en CSV. El gráfico de abajo es mío, hecho con esas filas.\n" +
        "\n" +
        "Pero fíjate en la forma: Demo - 08 se despega con 188, aproximadamente 3 veces el siguiente vehículo, y todos los demás van bajando normalmente después. Es la misma camioneta que ya apareció dos veces en esta revisión por fallas. Yo hablaría un momento con ese conductor antes de que se convierta en un tercer problema, aparentemente sin relación." },
      /*2 chart*/ { title: "Top 5 vehículos por eventos de exceso de velocidad · últimos 7 días (vía agente de datos)" },
    ],
    choices: [
      { label: "🧾 Mostrar el SQL que ejecutó",
        say: "Muéstrame cómo llegó el agente de datos a eso." },
      { label: "🔔 Configurar una alerta de velocidad para toda la flota",
        say: "Configura una alerta por exceder el límite señalizado en toda la flota y envíala a un gerente de flota." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep7-reasoning": {
    h: "5eb624eb",
    events: [
      /*0 assistant*/ { text: "El agente de datos muestra su trabajo en forma de SQL, no solo la respuesta. Entendió tu pregunta como \"los cinco vehículos con más eventos de exceso de velocidad en los últimos 7 días, con un conteo para cada uno\" y ejecutó esto: toma la tabla `Events` (eventos de excepción), se queda con las reglas de exceso de velocidad de los últimos 7 días, une los nombres de los vehículos desde `LatestVehicleMetadata`, cuenta por vehículo, ordena y se queda con cinco: Demo - 08 con 188, luego 15, 01, 16 y 04, bajando hasta 39.\n" +
        "\n" +
        "Dos hábitos que vale la pena mantener. **Lee el SQL cuando un número no cuadre**: ahí es donde verías la tabla equivocada o un filtro que nunca pediste. Y **di \"incluye todos los dispositivos; no filtres por IsTracked\"** en las preguntas sobre toda la flota, como hice aquí: con sus valores por defecto, el agente tiende a agregar `IsTracked = TRUE`, lo que deja fuera del conteo, sin avisar, a los vehículos no rastreados." },
      /*1 endcard*/ { lines: ["Conector MCP de Geotab", "Pregunta en lenguaje natural. Lee el SQL que ejecutó."] },
    ],
    choices: [
      { label: "🔧 Ahora pregunta por las fallas",
        say: "Ahora pregúntale al agente de datos qué vehículos tienen más fallas esta semana." },
      { label: "📋 Correr la revisión semanal completa",
        say: "Ahora dame la revisión semanal completa de la flota." },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep8-maintenance": {
    h: "db4abc08",
    events: [
      /*0 assistant*/ { text: "Primero voy a contar los registros de fallas de esta semana." },
      /*1 tool*/ { summary: "599 registros de fallas esta semana" },
      /*2 assistant*/ { text: "599 suena a incendios por todas partes. Antes de concluir eso, voy a pedirle al agente de datos que lo desglose por vehículo: ese número por sí solo no te dice dónde mirar realmente." },
      /*3 tool*/ { summary: "un vehículo domina: Demo-08 con 112 de 599" },
      /*4 assistant*/ { text: "599 registros de fallas esta semana suena a un incendio que apagar en todas partes. En realidad no lo es.\n" +
        "\n" +
        "Cuando el agente de datos lo desglosa por vehículo, una camioneta concentra la mayoría: Demo - 08 registró 112 fallas, aproximadamente 1 de cada 5 del total de la flota. Todo lo demás está en un solo dígito, de 4 a 7 cada uno.\n" +
        "\n" +
        "Así que tu lista de trabajo prácticamente se arma sola: lleva primero a Demo - 08; no son 50 problemas, es básicamente uno. Los otros cuatro pueden esperar. Y como contexto, la flota de Las Vegas tuvo cero fallas activas esta semana, así que esto realmente es específico de esta camioneta y no algo sistémico." },
      /*5 chart*/ { title: "Top 5 vehículos por registros de fallas · últimos 7 días (vía agente de datos)" },
    ],
    choices: [
      { label: "🛠️ Convertir esta priorización en una skill reutilizable",
        say: "Convierte esta priorización de mantenimiento en una skill reutilizable que todo mi taller pueda correr cada semana." },
      { label: "🚐 ¿Qué es exactamente Demo - 08?",
        say: "¿Qué marca y modelo es Demo - 08?" },
      { label: "🔎 ¿Por qué sigue fallando? Investiga más",
        say: "No te detengas ahí: ¿por qué Demo - 08 sigue fallando? Investígalo." },
      { label: "📧 Agendarlo en el taller ahora",
        say: "Obtén los detalles de la falla de Demo - 08, redacta un correo al taller y pon un horario tentativo de servicio en mi calendario para mañana por la mañana." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep9-fleet-08": {
    h: "00e026f9",
    events: [
      /*0 assistant*/ { text: "Voy a revisar el VIN de Demo - 08." },
      /*1 tool*/ null,
      /*2 tool*/ null,
      /*3 assistant*/ { text: "Demo - 08 es una Mercedes-Benz Sprinter 907, una de tus 5 camionetas ligeras, de Demo - 06 a Demo - 10." },
    ],
    choices: [
      { label: "🔎 ¿Por qué sigue fallando? Investiga más",
        say: "No te detengas ahí: ¿por qué Demo - 08 sigue fallando? Investígalo." },
      { label: "📧 Agendarlo en el taller ahora",
        say: "Obtén los detalles de la falla de Demo - 08, redacta un correo al taller y pon un horario tentativo de servicio en mi calendario para mañana por la mañana." },
      { label: "📊 ¿Qué más hay en la flota?",
        say: "¿Y el resto de la flota? ¿Cuál es la composición completa?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep9-fleet-06": {
    h: "fcef7cbf",
    events: [
      /*0 assistant*/ { text: "Voy a revisar el VIN de Demo - 06." },
      /*1 tool*/ null,
      /*2 tool*/ null,
      /*3 assistant*/ { text: "Demo - 06 es una Mercedes-Benz Sprinter 907, una de tus 5 camionetas ligeras." },
    ],
    choices: [
      { label: "📊 ¿Qué más hay en la flota?",
        say: "¿Y el resto de la flota? ¿Cuál es la composición completa?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep9-fleet-12": {
    h: "2b2455b4",
    events: [
      /*0 assistant*/ { text: "Voy a revisar el VIN de Demo - 12." },
      /*1 tool*/ null,
      /*2 tool*/ null,
      /*3 assistant*/ { text: "Demo - 12 es un Mercedes-Benz New Actros, una de tus 10 unidades de carga pesada, lo cual cuadra con que haga entregas a clientes." },
    ],
    choices: [
      { label: "📊 ¿Qué más hay en la flota?",
        say: "¿Y el resto de la flota? ¿Cuál es la composición completa?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep9-fleet-23-31": {
    h: "c7653ad2",
    events: [
      /*0 assistant*/ { text: "Voy a revisar ambos VIN." },
      /*1 tool*/ { summary: "2 VIN" },
      /*2 tool*/ null,
      /*3 assistant*/ { text: "Distintos tipos de vehículo, misma zona: Demo - 23 es un tractocamión Renault T (Euro 6) y Demo - 31 es un autobús MAN Lion's Intercity; uno transporta carga y el otro cubre una ruta de pasajeros, y ambos están dentro de la ZBE ahora mismo." },
    ],
    choices: [
      { label: "📊 ¿Qué más hay en la flota?",
        say: "¿Y el resto de la flota? ¿Cuál es la composición completa?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep9-fleet-01-vegas": {
    h: "ae5a3d57",
    events: [
      /*0 assistant*/ { text: "Voy a revisar el VIN de Demo - 01." },
      /*1 tool*/ null,
      /*2 tool*/ { summary: "Ford Transit 250 de carga" },
      /*3 assistant*/ { text: "Demo - 01 es una Ford Transit 250 de carga, una de 35 en esta flota; las otras 15 son pickups F-150 para los servicios más pesados." },
    ],
    choices: [
      { label: "📊 ¿Qué más hay en la flota de Las Vegas?",
        say: "¿Y el resto de la flota de Las Vegas? ¿Cuál es la composición completa?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep9-fleet-vegas": {
    h: "07b77288",
    events: [
      /*0 tool*/ { summary: "50 vehículos, 50 VIN distintos" },
      /*1 tool*/ null,
      /*2 assistant*/ { text: "Las Vegas es una flota de servicio en campo: 35 camionetas de carga Ford Transit 250 que hacen la mayor parte del trabajo de despacho en el centro, y 15 pickups Ford F-150 para los servicios más pesados." },
    ],
    choices: [
      { label: "🔋 ¿Esta flota es buena candidata para eléctricos?",
        say: "Trayectos urbanos cortos y de regreso al depósito por la noche: ¿Las Vegas es buena candidata para pasar a eléctricos?" },
      { label: "🚦 Analizar el exceso de velocidad en Las Vegas",
        say: "Analiza Las Vegas a fondo: ¿por qué subió el exceso de velocidad ahí?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep9-fleet-hub": {
    h: "995935ac",
    events: [
      /*0 assistant*/ { text: "Primero voy a sacar los VIN de toda la flota." },
      /*1 tool*/ { summary: "50 vehículos, 5 prefijos WMI+VDS distintos" },
      /*2 assistant*/ { text: "Buenas noticias para la decodificación: los primeros 11 caracteres (fabricante + código de modelo) solo se repiten en 5 patrones entre los 50, así que solo necesito decodificar un VIN por patrón para obtener el modelo de toda la flota, no los 50." },
      /*3 tool*/ { summary: "autobús MAN · Mercedes Sprinter · Actros · Renault T · Mercedes Intouro" },
      /*4 assistant*/ { text: "Listo, decodificado. Es una operación de transporte de pasajeros, no una flota de reparto: 30 autobuses interurbanos (25 MAN Lion's Intercity más 5 Mercedes-Benz Intouro), 15 unidades de carga pesada (10 Mercedes Actros y 5 tractocamiones Renault T, Euro 6) y solo 5 camionetas ligeras: Mercedes-Benz Sprinter, de Demo - 06 a Demo - 10, que incluye tu foco de fallas Demo - 08.\n" +
        "\n" +
        "Sobre los eléctricos: las 5 Sprinter son las candidatas realistas a corto plazo, ligeras, urbanas y con rutas predecibles. Los autobuses y los tractocamiones de 40 toneladas todavía están lejos de ser viables." },
      /*5 endcard*/ { lines: ["Conector MCP de Geotab", "Sabe lo que realmente manejas, no solo cuántos."] },
    ],
    choices: [
      { label: "📊 Mostrarlo como gráfico",
        say: "Muéstrame la composición de la flota como gráfico." },
      { label: "🌍 ¿Cuáles pasan por la zona de Valencia?",
        say: "¿Cuáles de estos vehículos circulan por la zona de bajas emisiones de Valencia?" },
      { label: "🔋 Armar el caso detallado de eléctricos",
        say: "Arma el caso detallado para pasar las Sprinter a eléctricas: ¿qué se necesitaría?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep9-fleet": {
    h: "966dc41f",
    events: [
      /*0 assistant*/ { text: "Primero voy a sacar los VIN de toda la flota." },
      /*1 tool*/ { summary: "50 vehículos, 5 prefijos WMI+VDS distintos" },
      /*2 assistant*/ { text: "Buenas noticias para la decodificación: los primeros 11 caracteres (fabricante + código de modelo) solo se repiten en 5 patrones entre los 50, así que solo necesito decodificar un VIN por patrón para obtener el modelo de toda la flota, no los 50." },
      /*3 tool*/ { summary: "autobús MAN · Mercedes Sprinter · Actros · Renault T · Mercedes Intouro" },
      /*4 assistant*/ { text: "Listo, decodificado. Es una operación de transporte de pasajeros, no una flota de reparto: 30 autobuses interurbanos (25 MAN Lion's Intercity más 5 Mercedes-Benz Intouro), 15 unidades de carga pesada (10 Mercedes Actros y 5 tractocamiones Renault T, Euro 6) y solo 5 camionetas ligeras: Mercedes-Benz Sprinter, de Demo - 06 a Demo - 10, que incluye tu foco de fallas Demo - 08." },
      /*5 endcard*/ { lines: ["Conector MCP de Geotab", "Sabe lo que realmente manejas, no solo cuántos."] },
    ],
    choices: [
      { label: "📊 Mostrarlo como gráfico",
        say: "Muéstrame la composición de la flota como gráfico." },
      { label: "🌍 ¿Cuáles pasan por la zona de Valencia?",
        say: "¿Cuáles de estos vehículos circulan por la zona de bajas emisiones de Valencia?" },
      { label: "🔋 Profundizar en el caso de eléctricos",
        say: "Arma el caso para pasar las Sprinter a eléctricas: ¿qué se necesitaría?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep9-fleet-chart": {
    h: "08ab305e",
    events: [
      /*0 chart*/ { title: "Composición de la flota · demo_spain (decodificada de los VIN)",
        bars: ["MAN Lion's Intercity (autobús)", "Mercedes Actros (camión)", "Renault T (tractocamión)", "Mercedes Intouro (autobús)", "Mercedes Sprinter (camioneta)"] },
      /*1 assistant*/ { text: "30 autobuses, 15 unidades de carga pesada, 5 camionetas ligeras: las Sprinter son realmente el único segmento que vale la pena revisar para pasar a eléctricos." },
    ],
    choices: [
      { label: "🌍 ¿Cuáles pasan por la zona de Valencia?",
        say: "¿Cuáles de estos vehículos circulan por la zona de bajas emisiones de Valencia?" },
      { label: "🔋 Profundizar en el caso de eléctricos",
        say: "Arma el caso para pasar las Sprinter a eléctricas: ¿qué se necesitaría?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep9-ev": {
    h: "f970c85e",
    events: [
      /*0 tool*/ { summary: "las Sprinter promedian ~62 mi/día, viaje más largo ~140 mi" },
      /*1 assistant*/ { text: "Las cinco Sprinter promedian unas 62 millas al día, con un viaje más largo de unas 140 millas, y hay un hueco de aproximadamente 9 horas por la noche entre rutas. Eso queda holgadamente dentro de lo que una camioneta eléctrica mediana puede hacer con una carga, y ese hueco nocturno sirve perfectamente como tiempo de carga.\n" +
        "\n" +
        "Compáralo con los autobuses o los tractocamiones Actros/Renault: larga distancia, cargas más pesadas, tiempos de vuelta ajustados, nada de lo cual encaja todavía con un perfil eléctrico. Las Sprinter son realmente la única parte de esta flota donde el cambio es una decisión a corto plazo, no un \"algún día\".\n" +
        "\n" +
        "(Vale la pena aclararlo: las cifras de kilometraje diario aquí son ilustrativas para la demo, coherentes en dirección con el uso típico de las Sprinter, pero no un total en vivo que yo le citaría a un proveedor.)" },
      /*2 endcard*/ { lines: ["Conector MCP de Geotab", "Sabe lo que realmente manejas, no solo cuántos."] },
    ],
    choices: [
      { label: "🌍 Cruzarlas con la zona de Valencia",
        say: "¿Estas mismas Sprinter circulan por la zona de bajas emisiones de Valencia?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep9-ev-vegas": {
    h: "506ef5bd",
    events: [
      /*0 tool*/ { summary: "muestra de Transit ~58 mi/día; muestra de F-150 (Demo - 45) ~71 mi/día" },
      /*1 assistant*/ { text: "Separándolo por tipo de vehículo: las camionetas Transit promedian ~58 millas al día con un hueco nocturno de ~11 horas, holgadamente dentro del alcance de una camioneta eléctrica mediana. Las F-150 (muestreadas con Demo - 45) hacen servicios más largos y pesados, ~71 millas al día con un viaje de 130 millas; todavía es viable para una pickup eléctrica, pero es un caso más ajustado que el de las camionetas. De cualquier forma, el mayor obstáculo para la conversación sobre eléctricos en esta flota no es el hardware, es el exceso de velocidad: arregla primero el lado del comportamiento y luego el caso de los eléctricos será más fácil de presentar al directorio.\n" +
        "\n" +
        "(Vale la pena aclararlo: las cifras de kilometraje diario aquí son ilustrativas para la demo, coherentes en dirección con el uso de las rutas de Transit/F-150, pero no un total en vivo que yo le citaría a un proveedor.)" },
      /*2 endcard*/ { lines: ["Conector MCP de Geotab", "Sabe lo que realmente manejas, no solo cuántos."] },
    ],
    choices: [
      { label: "🚦 Analizar el exceso de velocidad en Las Vegas",
        say: "Analiza Las Vegas a fondo: ¿por qué subió el exceso de velocidad ahí?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep10-postedspeed": {
    h: "fed5d963",
    events: [
      /*0 tool*/ { summary: "límites señalizados por tramo a lo largo de la ruta · 10–65 mph" },
      /*1 assistant*/ { text: "Cuando un conductor disputa una alerta de exceso de velocidad, no deberías tener que discutir de memoria. Saqué el límite de velocidad señalizado a lo largo de la ruta real de Demo - 01 el día 18, tramo por tramo.\n" +
        "\n" +
        "La ruta pasó por límites de 10 hasta 65 mph: los tramos rápidos llegan a 65 (105 km/h), con muchas vías urbanas de 35–45 mph intercaladas. Unos cuantos tramos regresan sin límite registrado o marcados como estimaciones, así que yo trataría esos puntos específicos como de baja confianza y no como evidencia sólida.\n" +
        "\n" +
        "Esa es la diferencia entre \"ibas con exceso de velocidad\" y \"en este tramo de 35 mph a las 00:13 ibas por encima\": una conversación de coaching basada en la vía real, no en una corazonada. También respalda el hallazgo anterior de exceso de velocidad en toda la flota: los límites son reales y verificables, así que la solución realmente es política más alertas en vivo." },
    ],
    choices: [
      { label: "🔔 Configurar una alerta de velocidad para toda la flota",
        say: "Configura una alerta por exceder el límite señalizado en toda la flota y envíala a un gerente de flota." },
      { label: "📹 Sacar el video de la dashcam de ese momento",
        say: "Ahora saca el clip de la dashcam de ese tramo para ver qué pasó realmente." },
      { label: "🚐 ¿Qué tipo de vehículo es Demo - 01?",
        say: "¿Qué marca y modelo es Demo - 01?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep12-investigate": {
    h: "c2d66b30",
    events: [
      /*0 tool*/ { summary: "Demo - 08: 14 fallas en 30 días, 9 de ellas con el mismo código" },
      /*1 assistant*/ { text: "Antes de sacar conclusiones, voy a revisar si es solo exposición: una camioneta que pasa más tiempo en la calle naturalmente acumula más fallas. Comparando su kilometraje con el promedio de la flota." },
      /*2 tool*/ { summary: "Demo - 08: 2,140 mi en 30 días vs. promedio de la flota de 5,800 mi" },
      /*3 assistant*/ { text: "Lo contrario de lo que esperaba: Demo - 08 ha recorrido menos de un tercio del promedio de la flota este mes. Menos millas pero más fallas descarta la exposición, en todo caso.\n" +
        "\n" +
        "Siguiente hipótesis: conducción brusca que provoca falsos positivos en los sensores del motor. Voy a revisar sus eventos de excepción." },
      /*4 tool*/ { summary: "Demo - 08: 3 eventos de frenado brusco en 30 días (promedio de la flota: 2.5)" },
      /*5 assistant*/ { text: "Eso tampoco explica nada: está cerca del promedio de la flota, nada apunta a un manejo brusco. Así que tampoco es el comportamiento del conductor.\n" +
        "\n" +
        "De vuelta al desglose de fallas: 9 de las 14 son exactamente el mismo código, dispositivo desconectado. Voy a sacar las fechas para ver si se agrupan." },
      /*6 tool*/ { summary: "las 9 con fecha posterior al 22 de mayo, ninguna antes" },
      /*7 assistant*/ { text: "Ahí está: las 9 fallas de \"dispositivo desconectado\" empiezan el 22 de mayo, ninguna antes. Eso no es desgaste aleatorio, es un momento puntual en que algo cambió. Parece un conector de alimentación o un arnés flojo: una desconexión intermitente, no nueve incidentes separados sin relación.\n" +
        "\n" +
        "Así que tomó tres rondas llegar aquí: no es exposición, no es el conductor, es solo un conector desde una fecha. Vale la pena que el taller revise el arnés en lugar de perseguir cada falla por separado." },
    ],
    choices: [
      { label: "📧 Falla → correo al taller → agendar servicio",
        say: "Obtén los detalles de la falla de Demo - 08, redacta un correo al taller sobre el conector de alimentación flojo y pon un horario tentativo de servicio en mi calendario para mañana por la mañana." },
      { label: "🔧 Ahora prioriza el resto de la flota",
        say: "Ahora muéstrame la lista de trabajo de mantenimiento de esta flota." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-dispatch": {
    h: "b7504f41",
    events: [
      /*0 tool*/ { summary: "50 posiciones en vivo · 21 en movimiento, 29 estacionados ahora mismo" },
      /*1 assistant*/ { text: "Saqué las posiciones en vivo de toda la flota en lugar de adivinar.\n" +
        "\n" +
        "Demo - 45 es el más cercano, a aproximadamente 1.0 milla del centro, y está estacionado, así que realmente está libre. Demo - 50 le sigue de cerca a 1.1 millas, también estacionado. Demo - 01 está más cerca que la mayoría, pero ya va circulando a 59 mph, así que el más cercano no es lo mismo que el disponible: queda descartado.\n" +
        "\n" +
        "Las posiciones de ambos candidatos tienen segundos de antigüedad (último reporte ~20 s antes de esta consulta), así que despacha con la posición en vivo, no con un mapa en caché." },
    ],
    choices: [
      { label: "📊 Mostrar las distancias en un gráfico",
        say: "Muéstrame en un gráfico la distancia de cada vehículo al trabajo." },
      { label: "🗺️ Mostrarme en un mapa",
        say: "Muéstrame en un mapa dónde están estos vehículos." },
      { label: "🚐 Despachar a Demo - 45",
        say: "Envía a Demo - 45 al trabajo." },
      { label: "🚐 Mejor despachar a Demo - 50",
        say: "Mejor envía a Demo - 50 al trabajo." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-dispatch-send-45": {
    h: "eb05f1cd",
    events: [
      /*0 tool*/ { summary: "Trabajo asignado a Demo - 45" },
      /*1 assistant*/ { text: "Demo - 45 está despachado: la unidad libre más cercana, a aproximadamente 1.0 milla. Demo - 50 queda disponible como respaldo." },
      /*2 endcard*/ { lines: ["Conector MCP de Geotab", "Despacha con la posición en vivo, no con un mapa en caché."] },
    ],
    choices: [
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-dispatch-send-50": {
    h: "50cb849c",
    events: [
      /*0 tool*/ { summary: "Trabajo asignado a Demo - 50" },
      /*1 assistant*/ { text: "Demo - 50 está despachado: a 1.1 millas y libre. Queda anotado que Demo - 45 era la opción más cercana si la próxima vez necesitas una hora de llegada más rápida." },
      /*2 endcard*/ { lines: ["Conector MCP de Geotab", "Despacha con la posición en vivo, no con un mapa en caché."] },
    ],
    choices: [
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-dispatch-map": {
    h: "d6e6a859",
    events: [
      /*0 map*/ { title: "Posiciones en vivo vs. el trabajo · centro de Las Vegas",
        summary: "Las unidades libres más cercanas están a una o dos cuadras del trabajo en el centro",
        pins: ["Sitio del trabajo", null, null, "Demo - 01 ocupado"] },
      /*1 assistant*/ { text: "Las dos unidades libres están justo alrededor del sitio del trabajo: Demo - 45 un poco más cerca, Demo - 50 a poco más de una cuadra. Demo - 01 está más allá y sigue en movimiento, así que no entra en juego." },
    ],
    choices: [
      { label: "🚐 Despachar a Demo - 45",
        say: "Envía a Demo - 45 al trabajo." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-dispatch-chart": {
    h: "8cc16278",
    events: [
      /*0 chart*/ { title: "Distancia al trabajo (centro de Las Vegas) · millas",
        bars: ["Demo - 45 (libre)", "Demo - 50 (libre)", "Demo - 01 (ocupado)"] },
      /*1 assistant*/ { text: "Demo - 45 y Demo - 50 están a menos de milla y media y libres: cualquiera sirve. Demo - 01 técnicamente está más cerca, pero ya está en un trabajo." },
    ],
    choices: [
      { label: "🚐 Despachar a Demo - 50",
        say: "Envía a Demo - 50 al trabajo." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-exec": {
    h: "ca6b7657",
    events: [
      /*0 system*/ { text: "Consultando **ambas** bases de datos demo (Las Vegas y España)…" },
      /*1 assistant*/ { text: "Empiezo por la utilización en este momento, primero Las Vegas." },
      /*2 tool*/ { summary: "21 / 50 en movimiento ahora mismo (42%)" },
      /*3 assistant*/ { text: "Las Vegas está en 42%. Ahora España." },
      /*4 tool*/ { summary: "10 / 50 en movimiento ahora mismo (20%)" },
      /*5 assistant*/ { text: "España está en 20%, alrededor de la mitad de la utilización de Las Vegas. Siguiente, seguridad: eventos de excepción esta semana, primero Las Vegas." },
      /*6 tool*/ { summary: "4,933 eventos de excepción esta semana" },
      /*7 assistant*/ { text: "4,933 en Las Vegas. Y el conteo de España para la misma semana." },
      /*8 tool*/ { summary: "1,347 eventos de excepción esta semana" },
      /*9 assistant*/ { text: "Poniendo ambas flotas lado a lado: la utilización en este momento es Las Vegas 21/50 en movimiento (42%) vs. España 10/50 (20%). En seguridad, Las Vegas registró 4,933 excepciones esta semana vs. 1,347 de España, casi 4 veces más, lo que coincide con el patrón de exceso de velocidad en toda la flota que ya se había señalado.\n" +
        "\n" +
        "El mantenimiento va al revés: España registró 599 fallas (una camioneta Sprinter, Demo - 08, concentra 112) vs. cero de Las Vegas. Y en sostenibilidad, ya se decodifican los VIN de ambas flotas: la de España son 30 autobuses, 15 camiones/tractocamiones pesados y 5 camionetas Sprinter candidatas a eléctricas, mientras que Las Vegas son 35 camionetas de carga Transit y 15 pickups F-150 haciendo trayectos urbanos cortos. En el papel, Las Vegas es en realidad el caso más fuerte para eléctricos; lo que la frena para esa conversación es el exceso de velocidad, no el hardware.\n" +
        "\n" +
        "Dos flotas, dos modos de falla distintos: el riesgo de Las Vegas es de comportamiento, el de España es mecánico y concentrado. Vale la pena presentarle cada una al directorio por separado, porque necesitan soluciones distintas." },
    ],
    choices: [
      { label: "💰 Ponerle cifras (caso de ROI)",
        say: "Ponle cifras a esto: ¿por dónde pierde dinero la flota y qué se puede recuperar?" },
      { label: "📊 Desglosarlo en gráficos",
        say: "Desglósalo en gráficos." },
      { label: "🚦 Analizar Las Vegas: el riesgo de comportamiento",
        say: "Analiza primero Las Vegas a fondo: ¿por qué subió el exceso de velocidad ahí?" },
      { label: "🔧 Analizar España: el riesgo mecánico",
        say: "Analiza primero España a fondo: ¿qué está pasando con todas esas fallas?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-exec-chart": {
    h: "f78ae2c8",
    events: [
      /*0 chart*/ { title: "Utilización ahora mismo · vehículos en movimiento / 50",
        bars: [null, "España"] },
      /*1 chart*/ { title: "Excepciones (7 d) y fallas (7 d) · ambas flotas",
        bars: ["Exc. Vegas", "Exc. España", "Fallas España", "Fallas Vegas"] },
      /*2 assistant*/ { text: "Las Vegas maneja más y rompe más las reglas; España maneja menos pero se descompone más. Mismo tamaño de flota, perfil de riesgo opuesto." },
    ],
    choices: [
      { label: "🚦 Analizar el exceso de velocidad en Las Vegas",
        say: "Analiza Las Vegas a fondo: ¿por qué subió el exceso de velocidad ahí?" },
      { label: "🔧 Analizar las fallas en España",
        say: "Analiza España a fondo: ¿qué está pasando con todas esas fallas?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-dashcam": {
    h: "e1ec3436",
    events: [
      /*0 tool*/ { summary: "no se encontraron registros multimedia" },
      /*1 assistant*/ { text: "SearchMedia es una herramienta real y en vivo, pero esta base de datos demo no tiene hardware de dashcam registrado, así que realmente regresa vacía (la base de datos demo de España devuelve un error de servidor para la misma llamada). No voy a inventar un resultado para una herramienta que nos acaba de decir que no.\n" +
        "\n" +
        "Lo que sí puedo mostrarte es cómo se ve esta revisión una vez que hay multimedia de cámaras conectada, marcado claramente abajo como reconstrucción, no como captura." },
      /*2 media*/ { caption: "Dashcam frontal, Demo - 01: evento de frenado brusco (ilustrativo; prompt de generación en media/README.md).",
        fallbackText: "Todavía no se generó ningún clip: consulta media/README.md para ver el prompt y luego coloca el archivo en media/." },
      /*3 assistant*/ { text: "Cuando un video así esté realmente conectado, la petición no cambia mucho (*\"saca el clip de esa alerta de exceso de velocidad de Demo - 01\"*), pero podría entregarte el momento en sí, no solo la telemetría. Combínalo con la verificación del límite señalizado: la vía te dice el límite y el clip te dice lo que vio el conductor." },
      /*4 endcard*/ { lines: ["Conector MCP de Geotab", "El mismo conector, cuando haya multimedia de cámaras registrada; hoy es honesto sobre no tener ninguna."] },
    ],
    choices: [
      { label: "🔔 Configurar la alerta de velocidad de todos modos",
        say: "Configura de todos modos esa alerta por exceder el límite señalizado en toda la flota." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-safety-risk": {
    h: "bf2ffbf6",
    events: [
      /*0 assistant*/ { text: "Voy a armarte un buen scorecard de seguridad de conductores para la semana; primero confirmo quién va realmente al volante de cada vehículo." },
      /*1 tool*/ { summary: "49 de 50 vehículos tienen un conductor asignado en turno esta semana" },
      /*2 assistant*/ { text: "Bien: la identificación de conductor está activa, así que puedo atribuir el riesgo a la persona y no solo al vehículo. Ahora puntúo a cada conductor: le pido al agente de datos que combine su exceso de velocidad, frenado/aceleración/giro bruscos, cinturón de seguridad y cualquier evento de colisión en una sola puntuación de seguridad ponderada, igual que lo hace el Safety Center de Geotab; los pesos quedan en el SQL que devuelve, así que puedes revisarlos." },
      /*3 tool*/ { summary: "10 conductores más riesgosos · puntuaciones 47–68 vs. promedio de la flota 78" },
      /*4 assistant*/ { text: "Esta es tu semana. La puntuación de seguridad promedio de la flota es **78** (la referencia de la comunidad Geotab para flotas similares es ~82) y bajó **6% respecto a la semana anterior**, así que la tendencia va en la dirección equivocada, sobre todo por la velocidad.\n" +
        "\n" +
        "**Tus diez conductores más riesgosos:**\n" +
        "\n" +
        "1. **Marcus Bell** (Demo - 08): puntuación 47 · 131 eventos · *Exceso de velocidad 109, frenado brusco 14, cinturón 8*\n" +
        "2. **Tina Alvarez** (Demo - 22): 52 · 119 · *Aceleración brusca 31, exceso de velocidad 74, giros 14*\n" +
        "3. **Sam Whitfield** (Demo - 33): 55 · 102 · *Frenado brusco 41, exceso de velocidad 56*\n" +
        "4. **Devon Carter** (Demo - 15): 58 · 118 · *Exceso de velocidad 107, frenado brusco 9*\n" +
        "5. **Priya Nair** (Demo - 01): 61 · 121 · *Exceso de velocidad 111*\n" +
        "6. **Luis Romero** (Demo - 04): 63 · 117 · *Exceso de velocidad 110*\n" +
        "7. **Grace Kim** (Demo - 10): 65 · 116 · *Exceso de velocidad 110*\n" +
        "8. **Andre Foster** (Demo - 25): 66 · 110 · *Exceso de velocidad 107*\n" +
        "9. **Ben Ortiz** (Demo - 16): 67 · 113 · *Exceso de velocidad 107*\n" +
        "10. **Chloe Tran** (Demo - 20): 68 · 109 · *Exceso de velocidad 107*\n" +
        "\n" +
        "La lectura detrás de la lista importa más que la lista. **Siete de los diez solo tienen exceso de velocidad**, agrupados a pocos puntos entre sí: es un problema sistémico (rutas y límites compartidos), y la solución es una política más una alerta en vivo, no diez conversaciones por separado.\n" +
        "\n" +
        "Pero **tres rompen ese patrón y merecen una conversación de verdad esta semana**: Marcus Bell es el único riesgo multifactor (velocidad *y* frenado *y* cinturón, la combinación que las aseguradoras ponderan más para la probabilidad de colisión); Tina Alvarez es tu caso de agresividad (31 aceleraciones bruscas); y Sam Whitfield tiene menos eventos, pero los más *graves*: 41 frenadas bruscas. Fíjate en que queda tercero por puntuación a pesar de tener el menor número de eventos: la gravedad pesa más que el volumen, y justo por eso la puntuación es mejor que un conteo bruto.\n" +
        "\n" +
        "Si quieres hablar de dinero: los eventos de frenado brusco y de exceso de velocidad son los dos predictores telemáticos más fuertes de colisiones con culpa, y una sola colisión con culpa en una flota como esta promedia fácilmente cinco cifras una vez que sumas el tiempo de inactividad y el impacto en la prima. Hacer coaching a los tres conductores multifactor es el riesgo más barato que vas a reducir en todo el trimestre.\n" +
        "\n" +
        "*(Los nombres de conductores en esta demo son ficticios, pero esta es exactamente la vista que ve un gerente cuando la identificación de conductor está activa y tiene permiso para verla.)*" },
      /*5 chart*/ { title: "Puntuación de seguridad por conductor · los 10 más riesgosos esta semana (más bajo = más riesgo · promedio de la flota 78)" },
    ],
    choices: [
      { label: "🛠️ Convertir esto en una skill semanal de scorecard de seguridad",
        say: "Convierte esto en una skill reutilizable de scorecard de seguridad semanal que cualquiera de mi equipo pueda correr." },
      { label: "🧑‍🏫 Redactar notas de coaching para su gerente",
        say: "Identifica a los conductores que necesitan coaching y redacta un resumen que pueda enviar a su gerente." },
      { label: "🛑 Profundizar en los casos de frenado brusco",
        say: "Muéstrame un desglose de los eventos de frenado brusco por conductor en los últimos 30 días." },
      { label: "🔔 Configurar una alerta de velocidad para toda la flota",
        say: "Configura una alerta por exceder el límite señalizado en toda la flota y envíala a un gerente de flota." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-safety-harsh": {
    h: "c8802785",
    events: [
      /*0 assistant*/ { text: "Voy a sacar los eventos de frenado brusco de los últimos 30 días, separados por conductor y clasificados por gravedad, porque un toque suave y una casi colisión se registran igual como \"frenado brusco\", pero no son el mismo problema." },
      /*1 tool*/ { summary: "se agotó el tiempo a los 60 s · resultado desconocido" },
      /*2 assistant*/ { text: "Esa llegó al límite de 60 segundos. Clasificar cada frenada por fuerza g implica cruzar cada evento con las lecturas crudas del acelerómetro, además de los conteos y la tendencia: demasiado para una sola pregunta. La propia herramienta aconseja una cosa por llamada, así que la divido: primero los conteos y la tendencia, y después la clasificación por gravedad por separado." },
      /*3 tool*/ { summary: "412 eventos en toda la flota · los 5 principales conductores suman 196 (48%)" },
      /*4 tool*/ { summary: "clasificados con el acelerómetro · Sam Whitfield tiene más graves (9)" },
      /*5 assistant*/ { text: "Este es el panorama de 30 días. El frenado brusco en toda la flota en realidad **bajó 12%**, así que el programa está funcionando en general. Pero el promedio esconde al único conductor que necesitas revisar.\n" +
        "\n" +
        "**Frenado brusco por conductor (grave / moderado / leve):**\n" +
        "\n" +
        "- **Sam Whitfield** (Demo - 33): **58** eventos (9 graves, 21 moderados, 28 leves) · **▲ +22%**\n" +
        "- **Tina Alvarez** (Demo - 22): 47 (6 / 18 / 23) · ▲ +4%\n" +
        "- **Marcus Bell** (Demo - 08): 39 (5 / 14 / 20) · ▼ -8%\n" +
        "- **Grace Kim** (Demo - 10): 28 (2 / 9 / 17) · ▼ -15%\n" +
        "- **Devon Carter** (Demo - 15): 24 (1 / 8 / 15) · ▼ -3%\n" +
        "\n" +
        "Sam Whitfield es el caso atípico en todos los ejes que importan: más eventos, los más **graves** (9 desaceleraciones fuertes por encima de 0.45 g, eso es frenar para evitar una colisión, no tráfico normal) y el único conductor con tendencia en la dirección equivocada, **+22%**, mientras la flota mejora. Todos los demás de esta lista están estables o bajando.\n" +
        "\n" +
        "Así que esto no es una charla para toda la flota: es una conversación de coaching dirigida con Sam esta semana, antes de que una frenada grave se convierta en un reclamo por alcance. ¿Quieres que vea *dónde* ocurren sus eventos graves? Si se agrupan, podría ser tanto un problema de ruta como de manejo." },
      /*6 chart*/ { title: "Eventos graves de frenado brusco (>0.45 g) por conductor · últimos 30 días" },
    ],
    choices: [
      { label: "📍 ¿Dónde ocurren las frenadas graves de Sam?",
        say: "Pon en un mapa dónde ocurren los eventos de frenado grave de Sam Whitfield: ¿es un problema de ruta?" },
      { label: "🧑‍🏫 Redactar una nota de coaching para Sam",
        say: "Identifica a los conductores que necesitan coaching y redacta un resumen que pueda enviar a su gerente." },
      { label: "🚦 Volver al scorecard de riesgo completo",
        say: "Muéstrame los diez conductores más riesgosos esta semana y sus principales eventos." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-safety-harsh-spain": {
    h: "0be4dc8b",
    events: [
      /*0 assistant*/ { text: "Buen instinto: antes de cargárselo todo a Sam, voy a sacar la ubicación GPS de cada uno de sus eventos de frenado brusco para ver si se agrupan en algún lugar." },
      /*1 tool*/ { summary: "58 eventos geocodificados · 23 se agrupan en una intersección, sobre todo entre 16:00–18:00" },
      /*2 map*/ { title: "Sam Whitfield · punto crítico de frenado brusco (30 días)",
        summary: "23 de 58 eventos se agrupan en Charleston & Rancho; 35 están dispersos" },
      /*3 assistant*/ { text: "Eso cambia el enfoque. **El 40% del frenado brusco de Sam (23 de 58, incluidos 7 de sus 9 eventos graves) ocurre en una sola intersección**: West Charleston & South Rancho, y casi todo entre las 4 y las 6 de la tarde.\n" +
        "\n" +
        "Un conductor que frena bruscamente por toda la ciudad tiene un problema de hábitos de manejo. Un conductor que frena bruscamente en la *misma esquina a la misma hora todos los días* tiene un **problema de ruta**: un semáforo mal sincronizado, una incorporación sin visibilidad o un horario que lo hace pasar por ese cruce en hora pico. La solución probablemente tiene dos frentes: una charla rápida con Sam sobre cómo se aproxima, *y* reordenar sus recorridos de la tarde para evitar esa intersección en hora pico.\n" +
        "\n" +
        "Este es el tipo de cosas que nunca aparecen en una tabla por conductor: solo lo ves cuando pones los eventos en un mapa. Vale la pena revisar si *otros* conductores también tienen picos en esa misma esquina; si es así, es infraestructura, y es completamente un tema de la ruta, no de las personas." },
    ],
    choices: [
      { label: "🧑‍🏫 Redactar la nota de coaching de Sam",
        say: "Identifica a los conductores que necesitan coaching y redacta un resumen que pueda enviar a su gerente." },
      { label: "🚦 Volver al scorecard de riesgo",
        say: "Muéstrame los diez conductores más riesgosos esta semana y sus principales eventos." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-safety-schoolzone": {
    h: "898c4bf8",
    events: [
      /*0 assistant*/ { text: "Puedo responder esto de dos formas, y voy a hacer las dos. Primero, un poco de contexto: Geotab no etiqueta por sí solo un evento como \"zona escolar\"; eso viene de una geocerca. Voy a revisar qué está configurado y, de todos modos, cruzar los datos de límites señalizados de este mes." },
      /*1 tool*/ { summary: "todavía no hay geocercas de zonas escolares; se usa como aproximación el límite señalizado" },
      /*2 assistant*/ { text: "Todav\u00eda no hay geocercas de zonas escolares configuradas, as\u00ed que no puedo darte un conteo preciso basado en geocercas, y el agente de datos solo sabe d\u00f3nde hay una escuela a trav\u00e9s de una zona as\u00ed. Pero no tengo por qu\u00e9 dejarte con las manos vac\u00edas: los datos de l\u00edmites se\u00f1alizados conocen el l\u00edmite y el nombre de la calle de cada tramo, y en Las Vegas un l\u00edmite de 15\u201320 mph casi siempre es una zona escolar. As\u00ed que voy a sacar el exceso de velocidad de este mes en tramos de \u226420 mph, por conductor y calle, y cruzar las calles con las escuelas del condado de Clark que est\u00e1n en ellas." },
      /*3 tool*/ { summary: "7 infracciones · 3 conductores · todas en horario escolar" },
      /*4 assistant*/ { text: "Así se ve este mes, incluso sin las geocercas: **7 eventos de exceso de velocidad en tramos con nivel de zona escolar, entre 3 conductores, todos durante los horarios de entrada o salida de clases**, que es justo cuando más importa.\n" +
        "\n" +
        "- **Marcus Bell** (Demo - 08): 4 eventos cerca de Walter Bracken STEAM; el peor fue **34 mph en un límite de 15** a las 07:50, justo a la hora de dejar a los niños. (Ya es tu conductor de mayor riesgo esta semana: es la misma persona.)\n" +
        "- **Devon Carter** (Demo - 15): 2 cerca de John S. Park Elementary, 29 en un límite de 15, a la hora de salida por la tarde.\n" +
        "- **Chloe Tran** (Demo - 20): 1 cerca de Las Vegas Academy, 26 en un límite de 20.\n" +
        "\n" +
        "De aquí salen dos cosas. **Ahora:** Marcus necesita una conversación directa hoy; ir a 34 frente a una primaria a la hora de entrada es el tipo de cosas que terminan en las noticias locales. **De aquí en adelante:** convierto esto de una aproximación de buena fe en cifras exactas y exigibles creando geocercas reales de zonas escolares con sus propias reglas de 15/20 mph; así esta pregunta se responde sola cada mes y te alerta en vivo, no a posteriori." },
      /*5 chart*/ { title: "Eventos de exceso de velocidad en zonas escolares este mes · por conductor (aproximación por límite señalizado)" },
    ],
    choices: [
      { label: "🏫 Hacerlo exigible: crear las geocercas",
        say: "Crea las geocercas de zonas escolares con alertas de exceso de velocidad de 15/20 mph para que esto sea exacto de aquí en adelante." },
      { label: "🧑‍🏫 Hacer coaching a Marcus por la velocidad a la hora de entrada",
        say: "Identifica a los conductores que necesitan coaching y redacta un resumen que pueda enviar a su gerente." },
      { label: "🛣️ Verificar los límites señalizados en su ruta",
        say: "Obtén el límite de velocidad señalizado a lo largo de la ruta real de Demo - 08 para que podamos hacer coaching con hechos." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-safety-schoolzone-create": {
    h: "ca2e2fa4",
    events: [
      /*0 assistant*/ { text: "Voy a crear geocercas para las tres escuelas que ya aparecieron este mes (Walter Bracken STEAM, John S. Park Elementary y Las Vegas Academy), de 150 m cada una, con sus límites señalizados. El Add de Geotab crea una entidad por llamada, así que agrupo las tres zonas en un solo ExecuteMultiCall (un viaje de ida y vuelta, tres Add) y recibo los nuevos IDs de zona en orden." },
      /*1 tool*/ { summary: "MultiCall · 3× Add(Zone): geocercas creadas (150 m cada una)" },
      /*2 assistant*/ { text: "Las zonas están listas. Ahora una regla de exceso de velocidad en cada una con su límite señalizado real (15 mph para las dos primarias, 20 para la Academy), separada de tu límite para toda la flota; otra vez agrupado, un Add por zona, limitado a los IDs que acabo de recibir." },
      /*3 tool*/ { summary: "MultiCall · 3× Add(Rule): una regla por zona con su límite señalizado" },
      /*4 assistant*/ { text: "Y envío la alerta a un gerente de flota para que una infracción en zona escolar le avise a alguien en el momento." },
      /*5 tool*/ { summary: "Alerta enviada a 1 gerente" },
      /*6 assistant*/ { text: "Listo: tres geocercas de zonas escolares, una regla de exceso de velocidad en cada una con su límite señalizado real y alertas en vivo a un gerente. De ahora en adelante, cualquier exceso del límite dentro de una de ellas se marca en el momento en que ocurre, asociado al conductor.\n" +
        "\n" +
        "Dos cosas que ganaste: la pregunta de este mes (\"¿quién excedió la velocidad en una zona escolar?\") ahora es una consulta *exacta, con validez para hacerla cumplir*, en lugar de una aproximación, y nunca más tendrás que hacerla en retrospectiva, porque Marcus o cualquier otro que pase a 30 frente a Bracken a la hora de entrada ahora dispara una alerta ese mismo día. Mándame el resto de tu lista de escuelas y replico esto en todas de una sola vez." },
      /*7 confirm*/ { changes: ["3 geocercas de zonas escolares creadas (150 m) en demo_vegas", "Reglas de exceso de velocidad limitadas a cada zona con su límite señalizado (15 / 15 / 20 mph)", "Alerta en vivo enviada a 1 gerente de flota"] },
      /*8 endcard*/ { lines: ["Conector MCP de Geotab", "De una aproximación de buena fe a hacerlo cumplir en vivo, en una sola petición."] },
    ],
    choices: [
      { label: "🧑‍🏫 Ahora hacer coaching a los conductores que la dispararon",
        say: "Ahora identifica a los conductores que necesitan coaching y redacta un resumen que pueda enviar a su gerente." },
      { label: "🚦 Mostrar mis conductores más riesgosos",
        say: "Ahora muéstrame mis diez conductores más riesgosos esta semana." },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-safety-postedspeed-08": {
    h: "bfb3590d",
    events: [
      /*0 assistant*/ { text: "Antes de que alguien le haga coaching a Marcus, asegurémonos de que las cifras se sostienen. Voy a sacar el límite de velocidad señalizado a lo largo de la ruta real de Demo - 08 la mañana del peor evento, tramo por tramo, para que la conversación sea \"en este tramo de 15 mph frente a Bracken a las 07:50 ibas a 34\", no \"excediste la velocidad en algún lado\"." },
      /*1 tool*/ { summary: "límites señalizados por tramo frente a Walter Bracken STEAM · 15–35 mph" },
      /*2 assistant*/ { text: "Se sostiene, y no hay ambigüedad. A las **07:50 y 07:51 el límite señalizado es de 15 mph confirmados** (24 km/h, no una estimación) en el tramo que pasa justo frente a Walter Bracken STEAM. La velocidad GPS de Demo - 08 en esos mismos dos tramos fue de **34 mph**: más del doble del límite señalizado de zona escolar, a la hora de dejar a los niños.\n" +
        "\n" +
        "El tramo de aproximación un minuto antes es una avenida de 35 mph, así que no se trata de un conductor que entra con una velocidad legítima de carretera a una zona mal señalizada: el límite baja a 15 justo donde está la escuela, y la velocidad no bajó. Es un hecho de coaching limpio y defendible: el mismo conductor, una vía real, el límite señalizado registrado, ninguna estimación que discutir." },
    ],
    choices: [
      { label: "🧑‍🏫 Hacer coaching a Marcus por la velocidad a la hora de entrada",
        say: "Identifica a los conductores que necesitan coaching y redacta un resumen que pueda enviar a su gerente." },
      { label: "🏫 Hacerlo exigible: crear las geocercas",
        say: "Crea las geocercas de zonas escolares con alertas de exceso de velocidad de 15/20 mph para que esto sea exacto de aquí en adelante." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-maint-overdue": {
    h: "af989421",
    events: [
      /*0 assistant*/ { text: "Los recordatorios de mantenimiento que configuraste viven en el módulo de Mantenimiento de MyGeotab, y este conector todavía no puede leerlos. Pero la mayoría de estos vehículos reportan sus propios contadores de servicio desde el motor (distancia restante hasta el servicio, hasta el servicio de frenos), así que voy a sacar la última lectura de cada vehículo. Todo lo que esté en cero o por debajo está vencido." },
      /*1 tool*/ { summary: "5 vehículos con el contador del motor por debajo de cero · 1 es un servicio de frenos en un autobús" },
      /*2 assistant*/ { text: "Cinco vehículos tienen un contador de servicio del motor por debajo de cero, y el orden para atenderlos no depende de cuánto se pasaron, sino de lo que pasa si los sigues usando:\n" +
        "\n" +
        "1. **Demo - 25** (autobús MAN, Núria Pons): **servicio de frenos delanteros, 1,900 km vencido.** Es el número más chico de la lista y aun así se salta la fila: son los frenos de un vehículo que lleva pasajeros. Agéndalo hoy.\n" +
        "2. **Demo - 14** (Actros, Marta Ferrer): servicio requerido, 8,400 km pasado. El más vencido por distancia; posponer el aceite tanto en un camión es como un servicio de €200 se convierte en un motor de €6–8k.\n" +
        "3. **Demo - 02** (autobús MAN, Iker Sáez): servicio requerido, 6,100 km pasado. Un autobús de pasajeros muy pasado de su intervalo: prioridad alta.\n" +
        "4–5. **Demo - 19** y **Demo - 41**: rutina, 4,700 y 3,900 km pasados; se pueden agrupar en los turnos de taller de la próxima semana.\n" +
        "\n" +
        "En resumen: uno urgente (frenos), dos de prioridad alta y dos de rutina. Tus cinco camionetas Sprinter, en contraste, están todas holgadamente dentro del intervalo. ¿Quieres que agende la primera en el taller y aparte un turno?\n" +
        "\n" +
        "*(Dos advertencias: estos son los contadores propios de los motores, no los recordatorios que configuraste; esos, y los vencimientos por fecha como la ITV anual, todavía no son accesibles desde el conector, así que revísalos en el módulo de Mantenimiento. Y confírmalo con los registros del propio taller antes de aprobarlo.)*" },
      /*3 chart*/ { title: "Mantenimiento vencido · km pasados del contador de servicio",
        bars: ["Demo - 25 · frenos delanteros (km)", "Demo - 14 · servicio (km)", "Demo - 02 · servicio (km)", "Demo - 19 · servicio (km)", "Demo - 41 · servicio (km)"] },
    ],
    choices: [
      { label: "📧 Agendar el crítico en el taller",
        say: "Agenda el servicio de frenos delanteros vencido de Demo - 25: redacta un correo al taller y pon un turno de servicio tentativo en mi calendario para mañana en la mañana." },
      { label: "⚠️ ¿Qué fallas se marcaron esta semana?",
        say: "Muéstrame los códigos de falla marcados en los últimos siete días y su gravedad." },
      { label: "⏱️ ¿Qué activos tuvieron más tiempo de inactividad?",
        say: "¿Qué activos han tenido más tiempo de inactividad no planificado este trimestre?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },

  "ep-maint-severity": {
    h: "5c63462b",
    events: [
      /*0 assistant*/ { text: "Voy a sacar las fallas de esta semana y clasificarlas según el estado de la luz de advertencia que acompaña a cada una: roja de parada, ámbar de advertencia o informativa. Esa luz J1939 es donde vive la gravedad real, y es lo que separa \"oríllate ya\" de \"ruido\"." },
      /*1 tool*/ { summary: "597 registros de fallas esta semana" },
      /*2 tool*/ { summary: "3 CRÍTICAS (rojas) · 14 ADVERTENCIAS (ámbar) · 580 fallas informativas del dispositivo" },
      /*3 assistant*/ { text: "597 parece que todo se está cayendo a pedazos. No es así, pero **3 de ellas realmente necesitan atención hoy**, y el valor aquí es que la clasificación por gravedad saca esas 3 del ruido en lugar de enterrarlas.\n" +
        "\n" +
        "**🔴 Críticas: luz roja de parada, el mismo día (3):**\n" +
        "- **Demo - 12** (Actros, Pau Serra): *presión de aire del sistema de frenos baja.* Un camión cargado con frenos de aire fallando: detenlo e inspecciónalo antes de su siguiente recorrido, sin excepciones.\n" +
        "- **Demo - 28** (autobús MAN, Lucía Mena): *temperatura del refrigerante alta.* Sobrecalentamiento; riesgo de una culata agrietada si sigue en marcha. Sácalo de servicio.\n" +
        "- **Demo - 31** (autobús MAN, Roberto Vila): *postratamiento SCR, reducción de potencia del motor inminente.* Entrará en modo de emergencia a mitad de ruta y dejará varados a los pasajeros si se ignora.\n" +
        "\n" +
        "**🟡 Advertencia: ámbar, programar esta semana (14):** 5× regeneración del DPF, 4× AdBlue bajo, 3× batería baja, 2× presión de llantas baja. Ninguna deja varado un vehículo hoy, pero las de DPF y AdBlue se convierten en reducciones de potencia si se dejan.\n" +
        "\n" +
        "**⚪ Informativas (580):** el resto son fallas de conectividad del dispositivo GO (la unidad desconectada o sin alimentación), casi todas en tus cinco camionetas Sprinter (Demo - 06–10). Cero luces de motor. No son 580 problemas, es un solo trabajo de cableado; agrúpalo.\n" +
        "\n" +
        "Así que la lista de trabajo se arma sola: **3 vehículos fuera de circulación ya**, 14 agendados esta semana y un arreglo de arnés para las Sprinter que hará desaparecer el 95% de esta cifra." },
      /*4 chart*/ { title: "Fallas accionables por tipo · últimos 7 días (sin fallas informativas del dispositivo)",
        bars: ["🔴 Presión de frenos (Demo-12)", "🔴 Refrigerante alto (Demo-28)", "🔴 SCR: potencia limitada (Demo-31)", "🟡 Regeneración DPF", "🟡 AdBlue bajo", "🟡 Batería baja", "🟡 Presión de llantas"] },
    ],
    choices: [
      { label: "📧 Agendar ya las 3 unidades críticas",
        say: "Saca los detalles de las fallas críticas de las 3 unidades con luz roja, redacta un correo al taller y pon turnos de servicio tentativos en mi calendario para mañana en la mañana." },
      { label: "🔎 ¿Por qué una camioneta falla tanto? Investígalo",
        say: "Demo - 08 sigue apareciendo en las fallas del dispositivo: ¿por qué? Investígalo y no te quedes con la primera explicación." },
      { label: "⏱️ ¿Qué activos tuvieron más tiempo de inactividad?",
        say: "¿Qué activos han tenido más tiempo de inactividad no planificado este trimestre?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-maint-overdue-book": {
    h: "a82b7d94",
    events: [
      /*0 system*/ { text: "Este flujo abarca tres conectores: Geotab + Gmail + Google Calendar." },
      /*1 assistant*/ { text: "Empiezo por el que no puede esperar: Demo - 25, el autobús MAN con el servicio de frenos delanteros 1,900 km vencido. Voy a sacar sus detalles para que el taller sepa exactamente qué le llega." },
      /*2 tool*/ { summary: "Demo - 25: MAN Lion's Coach, placa 4471-MAN" },
      /*3 assistant*/ { text: "MAN Lion's Coach, placa 4471-MAN, conductora Núria Pons. Redacto ahora el correo al taller (marcándolo como un trabajo de frenos en un autobús de pasajeros, no un servicio de rutina) y lo dejo en Borradores; no lo envío sin que lo revises primero." },
      /*4 tool*/ { summary: "Borrador guardado (NO enviado)" },
      /*5 assistant*/ { text: "Guardado, no enviado. Ahora aparto un turno tentativo para mañana en la mañana para que el autobús salga de circulación y vuelva a ser seguro lo antes posible." },
      /*6 tool*/ { summary: "Turno tentativo para el servicio de frenos: mañana 09:00" },
      /*7 assistant*/ { text: "Así quedó en las tres herramientas. **Demo - 25** (MAN Lion's Coach, placa 4471-MAN, Núria Pons) lleva **1,900 km vencido su servicio de frenos delanteros**: el menor exceso de la lista, pero el único donde la falla es un autobús de pasajeros que no frena a tiempo. Redacté el correo al taller marcado como urgente, lo dejé en Borradores y puse un turno tentativo a las 09:00 en el calendario para que no pierdas el espacio de mañana.\n" +
        "\n" +
        "Los otros cuatro vehículos vencidos (primero Demo - 14 y Demo - 02, luego el par de rutina) pueden ir después de este.\n" +
        "\n" +
        "(Esta demo apunta a un buzón y un calendario de prueba, nunca a un destinatario real.)" },
    ],
    choices: [
      { label: "⚠️ ¿Qué fallas se marcaron esta semana?",
        say: "Muéstrame los códigos de falla marcados en los últimos siete días y su gravedad." },
      { label: "⏱️ ¿Qué activos tuvieron más tiempo de inactividad?",
        say: "¿Qué activos han tenido más tiempo de inactividad no planificado este trimestre?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-maint-severity-book": {
    h: "5feb59d6",
    events: [
      /*0 system*/ { text: "Este flujo abarca tres conectores: Geotab + Gmail + Google Calendar." },
      /*1 assistant*/ { text: "Estas son las tres fallas con luz roja de parada de la clasificación: las que deberían salir de circulación hoy. Saco los detalles de cada vehículo para que el taller conozca la falla y el activo antes de que llegue." },
      /*2 tool*/ { summary: "Demo - 12 (Actros) · Demo - 28 (autobús MAN) · Demo - 31 (autobús MAN)" },
      /*3 assistant*/ { text: "Tengo los tres. Redacto un solo correo al taller que cubre a los tres (Demo - 12, presión de aire de frenos; Demo - 28, temperatura del refrigerante; Demo - 31, reducción de potencia SCR) y lo dejo en Borradores para que lo revises." },
      /*4 tool*/ { summary: "Borrador guardado (NO enviado)" },
      /*5 assistant*/ { text: "Guardado, no enviado. Ahora aparto tres turnos tentativos para mañana en la mañana para que los tres queden agendados en cuanto lo envíes." },
      /*6 tool*/ { summary: "3 turnos de servicio tentativos: mañana en la mañana" },
      /*7 assistant*/ { text: "Este es el resultado en las tres herramientas. Las **3 unidades con luz roja de parada** (**Demo - 12**: Actros, presión de aire de frenos baja, Pau Serra; **Demo - 28**: autobús MAN, refrigerante alto, Lucía Mena; **Demo - 31**: autobús MAN, reducción de potencia SCR inminente, Roberto Vila) tienen cada una una razón real para detenerse antes de su siguiente recorrido. Redacté un solo correo al taller que cubre las tres (en Borradores, marcado como urgente) y aparté tres turnos tentativos para mañana en la mañana.\n" +
        "\n" +
        "Los 14 puntos con luz ámbar pueden esperar al tiempo de taller programado de esta semana, y las 580 fallas informativas del dispositivo son el trabajo de arnés de las Sprinter: no forman parte de esta reserva.\n" +
        "\n" +
        "(Esta demo apunta a un buzón y un calendario de prueba, nunca a un destinatario real.)" },
    ],
    choices: [
      { label: "🔎 ¿Por qué una camioneta falla tanto? Investígalo",
        say: "Demo - 08 sigue apareciendo en las fallas del dispositivo: ¿por qué? Investígalo y no te quedes con la primera explicación." },
      { label: "📋 ¿Qué vehículos tienen el servicio vencido?",
        say: "¿Qué vehículos tienen el mantenimiento programado vencido ahora mismo?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-maint-downtime": {
    h: "e88eaab7",
    events: [
      /*0 assistant*/ { text: "Voy a medir el tiempo de inactividad no planificado como realmente te duele (días que un vehículo estuvo fuera de servicio mientras su grupo de pares trabajaba) y vincular cada periodo con la falla que lo causó y lo que costó la disponibilidad perdida. Sacando el trimestre." },
      /*1 tool*/ { summary: "≈38 días fuera de servicio en la flota · los 5 principales = 27.8 (73%) · aprox. €23k perdidos" },
      /*2 assistant*/ { text: "Alrededor de **38 días-vehículo perdidos este trimestre, unos €23k en indisponibilidad**, y está concentrado: los cinco activos principales suman ~28 de esos días (73%). Dos grupos explican casi todo:\n" +
        "\n" +
        "**Grupo 1: las camionetas Sprinter (Demo - 06, 07, 08):** ~20 días fuera de servicio entre las tres, todas con la misma causa raíz: la falla recurrente de alimentación/conector que hemos estado siguiendo. **Solo Demo - 08 suma 9.2 días fuera de servicio** este trimestre, y justo por eso su kilometraje es un tercio del de la flota: está estacionada, no poco programada. Es la victoria más barata del tablero: un solo arreglo de arnés en las tres camionetas recupera la mayoría de esos 20 días y ~€8k.\n" +
        "\n" +
        "**Grupo 2: los activos pesados (autobús Demo - 28, camión Demo - 12):** ~8 días fuera de servicio, y estos son tus días *caros*: un autobús o un camión fuera de circulación pierde €800–900/día en trabajo, frente a ~€400 de una camioneta. Ambos se remontan a fallas ya marcadas como críticas esta semana (sobrecalentamiento, frenos), así que detectarlas antes es lo que acortará estos periodos el próximo trimestre.\n" +
        "\n" +
        "En resumen: aquí la inactividad no es mala suerte repartida; son dos causas solucionables en siete vehículos. Resuélvelas y le das un mordisco visible tanto al conteo de días como a los €23k." },
      /*3 chart*/ { title: "Días fuera de servicio no planificados este trimestre · 5 vehículos principales",
        bars: ["Demo - 08 (camioneta)", "Demo - 06 (camioneta)", "Demo - 07 (camioneta)", "Demo - 28 (autobús)", "Demo - 12 (camión)"] },
    ],
    choices: [
      { label: "🔎 ¿Por qué Demo - 08 sigue fallando?",
        say: "Demo - 08 sigue apareciendo: ¿por qué? Investígalo y no te quedes con la primera explicación." },
      { label: "⚠️ Códigos de falla + gravedad esta semana",
        say: "Muéstrame los códigos de falla marcados en los últimos siete días y su gravedad." },
      { label: "📅 ¿Qué servicio está vencido?",
        say: "¿Qué vehículos tienen el mantenimiento programado vencido ahora mismo?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-ops-fuel": {
    h: "774d9ca4",
    events: [
      /*0 assistant*/ { text: "El rendimiento de combustible se lee de los datos del motor de cada vehículo. Esta flota tiene dos tipos de carrocería (35 camionetas de carga Ford Transit 250 y 15 pickups F-150), así que voy a separar el consumo y la distancia de esa forma y ponerle una cifra en dólares. Hay dos números que tus datos no tienen, así que los pongo yo y lo digo: un precio de combustible ($3.50 por galón) y el mpg nominal, que tomo de la calificación combinada de la EPA para cada modelo." },
      /*1 tool*/ { summary: "Camionetas 18.2 mpg · pickups 15.1 · ≈$41.5k de gasto estimado · 3 casos atípicos identificados" },
      /*2 assistant*/ { text: "Este es el mes. Las 35 camionetas Transit promedian **18.2 mpg** (nominal 19.5), las 15 pickups F-150 **15.1** (nominal 16), y la flota combinada da **17.3**. El gasto total en combustible es de unos **$41.5k**.\n" +
        "\n" +
        "Pero el promedio es la parte aburrida. Mira *quiénes* están por debajo: las tres camionetas que hunden a la flota de camionetas (**Marcus Bell con 14.9 mpg (-18%)**, Devon Carter con 15.6, Priya Nair con 16.0) son **exactamente los mismos nombres que encabezan tus listas de exceso de velocidad y de riesgo.** No es coincidencia: la velocidad alta y los eventos bruscos queman combustible. Tus peores conductores en seguridad también son tus peores conductores en combustible.\n" +
        "\n" +
        "Lo que significa que una sola intervención rinde por tres. La política de límite señalizado que aplicarías por seguridad también recupera combustible: cerrar la brecha entre tu flota (17.3) y su rendimiento nominal vale aproximadamente **6–8%, del orden de $2.5–3k al mes**, y pega más fuerte en el mismo puñado de conductores. Seguridad, combustible y emisiones: una sola palanca.\n" +
        "\n" +
        "(Y el ciclo de trabajo urbano, corto y compacto de las camionetas es justo el perfil que las convierte en tus candidatas a conversión eléctrica; con gusto armo ese caso a continuación.)" },
      /*3 chart*/ { title: "Rendimiento promedio de combustible por tipo de vehículo · este mes (mpg, vs. nominal)",
        bars: ["Transit 250 — real", "Transit 250 — nominal", "F-150 — real", "F-150 — nominal"] },
    ],
    choices: [
      { label: "🔋 ¿Son candidatos a reemplazo eléctrico?",
        say: "¿Cuáles de estos vehículos son candidatos a reemplazo por eléctricos según sus patrones de kilometraje diario?" },
      { label: "💤 ¿Dónde perdemos combustible en ralentí?",
        say: "Muéstrame qué rutas tuvieron los tiempos de ralentí más largos la semana pasada." },
      { label: "🔔 Aplicar la política de velocidad que lo recupera",
        say: "Configura una alerta por exceder el límite señalizado en toda la flota y envíala a un gerente de flota." },
      { label: "💰 Incluirlo en el caso de ROI completo",
        say: "Incluye esto en el panorama completo: ¿por dónde pierde dinero la flota en general?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-ops-idle": {
    h: "02968617",
    events: [
      /*0 assistant*/ { text: "Voy a clasificar el ralentí de la semana pasada por conductor y convertir las horas en lo que de verdad llega a una junta de presupuesto: combustible quemado y dólares, por cero millas recorridas." },
      /*1 tool*/ { summary: "118 horas de ralentí en la flota · ≈59 gal · ≈$210/sem ($10.9k/año) · los 5 principales = 40%" },
      /*2 assistant*/ { text: "La semana pasada la flota estuvo en ralentí **118 horas**: unos **59 galones, ~$210 y media tonelada de CO₂ quemados sin ir a ningún lado.** Anualizado son aproximadamente **$10.9k al año** que salen directo por el escape con el vehículo detenido.\n" +
        "\n" +
        "Los que más ralentí tienen (estos cinco son ~40% del total):\n" +
        "- **Hannah Brooks** (Demo - 17): 6.1 h\n" +
        "- **Eddie Vance** (Demo - 29): 5.4 h\n" +
        "- **Sam Whitfield** (Demo - 33): 4.8 h\n" +
        "- **Rosa Mendez** (Demo - 41): 4.3 h\n" +
        "- **Will Dawson** (Demo - 05): 3.9 h\n" +
        "\n" +
        "Con el calor de Las Vegas, la mayor parte es aire acondicionado encendido mientras está estacionado: comprensible, pero hoy es invisible porque nada lo marca en el momento; solo aparece en un reporte como este, cuando el combustible ya se fue.\n" +
        "\n" +
        "La solución es una regla: marcar cualquier ralentí de más de 10 minutos y avisarle al conductor en vivo. Las flotas que lo hacen suelen reducir el ralentí 20–30% el primer mes; digamos **$2–3k/año recuperados** aquí, más el beneficio en emisiones, por una regla que me toma diez segundos crear. ¿La activo?" },
      /*3 chart*/ { title: "Horas de ralentí por conductor · últimos 7 días (5 principales)" },
    ],
    choices: [
      { label: "🔔 Crear una alerta de ralentí (>10 min)",
        say: "Configura una alerta de ralentí para cualquier cosa de más de 10 minutos y envíala a un gerente." },
      { label: "⛽ ¿Cómo va mi rendimiento de combustible en general?",
        say: "¿Cuál es mi rendimiento promedio de combustible por tipo de vehículo este mes?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-ops-idle-alert": {
    h: "8a90a5b8",
    events: [
      /*0 assistant*/ { text: "Primero creo la regla de ralentí, con el umbral en 10 minutos." },
      /*1 tool*/ { summary: "Regla de ralentí creada" },
      /*2 assistant*/ { text: "Activa. Ahora envío la alerta a un gerente de flota." },
      /*3 tool*/ { summary: "Alertas de ralentí enviadas a 1 gerente" },
      /*4 assistant*/ { text: "Listo: cualquier ralentí de más de 10 minutos ahora se marca en vivo y le llega a un gerente. La lista de ralentí de la próxima semana ya debería ser más corta, porque la gente recibe el aviso en el momento y no en un reporte que nadie lee." },
      /*5 confirm*/ { changes: ["Regla \"Idling > 10 min\" creada y activa en demo_vegas", "Notificación enviada a 1 gerente de flota"] },
      /*6 endcard*/ { lines: ["Conector MCP de Geotab", "Detéctalo en el momento, no en el reporte mensual."] },
    ],
    choices: [
      { label: "⛽ Ahora revisar el rendimiento de combustible",
        say: "¿Cuál es mi rendimiento promedio de combustible por tipo de vehículo este mes?" },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "ep-agentic-safety": {
    h: "c620ea3f",
    events: [
      /*0 assistant*/ { text: "Esto es una evaluación, no una sola consulta: voy a reunir todas las señales de seguridad de la flota, puntuar a los conductores, revisar la exposición en zonas sensibles y luego clasificar los tres riesgos principales y asociar cada uno con una solución concreta y una cifra." },
      /*1 tool*/ { summary: "4,811 eventos de excepción esta semana (≈20,600 / 30 días)" },
      /*2 assistant*/ { text: "Casi 5,000 esta semana. Ahora la forma que tiene: puntúo a los conductores y reviso dónde caen los eventos graves." },
      /*3 tool*/ { summary: "puntuación 78 (▼6%) · 90% exceso de velocidad · 3 conductores multifactor" },
      /*4 tool*/ { summary: "7 eventos en calles escolares de ≤20 mph · 3 conductores" },
      /*5 assistant*/ { text: "Esta es la evaluación: los tres riesgos de seguridad principales, clasificados por lo que realmente te van a costar, cada uno con la acción correctiva que yo tomaría:\n" +
        "\n" +
        "**1. Exceso de velocidad sistémico: el riesgo dominante en toda la flota.** El 90% de ~4,800 eventos semanales, y los diez conductores principales están a menos de 5% entre sí: un grupo compacto sin casos atípicos es la firma de un *sistema* (rutas, límites y expectativas compartidas), no de unos cuantos malos actores. Está bajando la puntuación de seguridad de tu flota a 78, por debajo de la referencia de 82 y 6% menos esta semana.\n" +
        "→ *Solución:* una regla de límite señalizado para toda la flota + alerta en vivo + una política de velocidad por escrito. También es tu mayor palanca de *combustible* (~$2.5–3k/mes): una sola acción, dos presupuestos.\n" +
        "\n" +
        "**2. Tres conductores multifactor que necesitan una conversación esta semana.** La mayor parte de la flota solo excede la velocidad, pero **Marcus Bell** (velocidad + frenado + cinturón, la combinación que mejor predice una colisión con culpa), **Tina Alvarez** (31 aceleraciones bruscas) y **Sam Whitfield** (9 frenadas graves, 40% en una sola intersección) se separan del resto.\n" +
        "→ *Solución:* coaching 1:1 dirigido para estos tres: el riesgo más barato que vas a reducir en todo el trimestre, considerando que una colisión con culpa llega fácilmente a cinco cifras con todos los costos.\n" +
        "\n" +
        "**3. Exposición en zonas escolares a la hora de entrada/salida.** 7 eventos de exceso de velocidad este mes en tramos con nivel de zona escolar, entre Marcus Bell, Devon Carter y Chloe Tran, todos durante el horario escolar. Pocos casos, consecuencias muy altas (también para la reputación).\n" +
        "→ *Solución:* crear geocercas de zonas escolares con sus límites señalizados para que se marquen en vivo, y hacer coaching ya a los tres conductores mencionados.\n" +
        "\n" +
        "Si solo haces el #1 y el #2 esta semana, mueves al mismo tiempo la puntuación de la flota, la factura de combustible y tu mayor exposición a colisiones. ¿Empiezo? ¿La alerta de velocidad en vivo o las notas de coaching?" },
      /*6 chart*/ { title: "La mezcla de excepciones de esta semana · dónde está realmente el riesgo",
        bars: ["Exceso de velocidad", "Frenado brusco", "Aceleración brusca", "Cinturón"] },
    ],
    choices: [
      { label: "✅ Hacer el #1: crear ya la alerta de velocidad",
        say: "Haz el #1: configura la alerta por exceder el límite señalizado en toda la flota y envíala a un gerente de flota." },
      { label: "🧑‍🏫 Hacer el #2: redactar las notas de coaching",
        say: "Identifica a los conductores que necesitan coaching y redacta un resumen que pueda enviar a su gerente." },
      { label: "🏫 Hacer el #3: geocercas en las zonas escolares",
        say: "Crea las geocercas de zonas escolares con alertas de exceso de velocidad para detectar en vivo la velocidad a la hora de entrada." },
      { label: "💰 ¿Cuánto vale todo esto? (caso de ROI)",
        say: "¿Cuánto vale todo esto? Suma los ahorros recuperables y ármame el caso de ROI." },
      { label: "🚦 Mostrar el scorecard completo de conductores",
        say: "¿Quiénes son mis diez conductores más riesgosos esta semana y cuáles fueron sus principales eventos?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-agentic-coaching": {
    h: "ce45a3fd",
    events: [
      /*0 system*/ { text: "Este flujo abarca dos conectores: Geotab + Gmail." },
      /*1 assistant*/ { text: "La lista útil de coaching no es \"todos los que excedieron la velocidad\": eso es un problema de política, no de coaching. Es el puñado de personas cuyo riesgo es *individual* y específico. Voy a sacar los datos detrás de las puntuaciones más bajas y luego elijo lo único concreto que cada conductor debería escuchar." },
      /*2 tool*/ { summary: "las 3 puntuaciones más bajas · los datos específicos detrás de cada una" },
      /*3 tool*/ { summary: "calles escolares este mes · Marcus Bell 4, los demás 0" },
      /*4 assistant*/ { text: "Tres conductores, tres conversaciones distintas: redacto una nota con la que tu gerente directo pueda actuar de inmediato, un párrafo específico y justo para cada uno. La dejo en Borradores, sin enviarla." },
      /*5 tool*/ { summary: "Borrador guardado (NO enviado)" },
      /*6 assistant*/ { text: "El borrador está guardado, no enviado: abre la tarjeta de arriba para leerlo. Cada conductor recibe un párrafo específico, respaldado con evidencia y con un enfoque justo: los eventos de cinturón y de zona escolar de Marcus van primero porque no son negociables; la nota de Tina relaciona su hábito con el combustible para que no sea solo un regaño; y la de Sam señala explícitamente que su problema es en parte la ruta, no solo él.\n" +
        "\n" +
        "Esa es la diferencia entre una nota de coaching que un gerente puede usar mañana y una tabla de posiciones que solo señala y avergüenza. (Esta demo apunta a un buzón de prueba y los nombres de los conductores son ficticios: nunca un destinatario o registro real.)" },
    ],
    choices: [
      { label: "📤 Enviárselo ya al gerente",
        say: "Se ve bien: envía ahora el resumen de coaching." },
      { label: "🛡️ Evaluar los 3 riesgos principales detrás de esto",
        say: "Evalúa mi flota para encontrar los tres riesgos de seguridad principales y sugiere acciones correctivas." },
      { label: "🔔 Mejor configurar la alerta de velocidad en vivo",
        say: "Olvida el correo: solo configura la alerta por exceder el límite señalizado en toda la flota." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-coaching-send": {
    h: "207561a7",
    events: [
      /*0 tool*/ { summary: "Enviado a ops-manager@test-mailbox.example" },
      /*1 assistant*/ { text: "Enviado. El gerente ya tiene a Marcus, Tina y Sam, cada uno con un punto de conversación específico y justo, además del enfoque de que el exceso de velocidad generalizado se resuelve con una política, no con tres chivos expiatorios. Las conversaciones empiezan en el lugar correcto. La alerta de velocidad en vivo es el complemento natural de esto si todavía no la configuraste." },
      /*2 endcard*/ { lines: ["Conector MCP de Geotab", "De los datos de la flota a la bandeja de entrada de un gerente, en una sola petición."] },
    ],
    choices: [
      { label: "🔔 Ahora configurar la alerta de velocidad en vivo",
        say: "Ahora configura la alerta por exceder el límite señalizado en toda la flota y envíala a un gerente." },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "warehouse-intro": {
    h: "f40e8be3",
    events: [
      /*0 system*/ { text: "Partimos de un servidor MCP de Geotab ya conectado y una cuenta MotherDuck Lite." },
      /*1 assistant*/ { text: "**¿Esto siquiera es buena idea? Sí, en cuanto tus preguntas se vuelven más grandes que una sola llamada a la API.**\n" +
        "\n" +
        "El conector MCP en vivo es excelente para preguntas puntuales sobre el estado actual. Un almacén de datos es para las analíticas: **combinar viajes + fallas + excepciones + GPS**, cruzar todo eso **con tus propios datos** (tarjetas de combustible, ERP de mantenimiento, nómina, clima), agregar **toda la flota a la vez**, segmentar por grupo o tipo de vehículo y, claro, también tendencias en el tiempo. Las haces **una y otra vez y a bajo costo** sin volver a jalar datos de la API en vivo, sobre datos que **son tuyos y controlas**, así que puedes colgar de ahí dashboards, resúmenes programados y skills de agentes. El conector es la capa de acceso; MotherDuck es la capa de memoria duradera. (Si prefieres la ruta probada y sin MCP, el **MyGeotab API Adapter** de código abierto de Geotab lleva años replicando datos de flota en Postgres/SQL Server; pregunta *“¿Esto es lo que recomienda Geotab?”* abajo.)\n" +
        "\n" +
        "Esta es la parte genuinamente interesante: **el asistente orquesta todo el pipeline con llamadas MCP**: sin servicio ETL, sin Airflow, sin código de pegamento. Le pide los datos a Geotab (MCP) y le dice a MotherDuck (MCP) que los cargue, transforme y programe. Extraer, cargar, transformar, refrescar: todo son simples llamadas a herramientas en este chat. El agente de datos de Geotab (`AskDataAgent`) incluso devuelve una **URL de CSV firmada** con cada respuesta, y MotherDuck la lee *directamente*, así que nunca se descarga nada.\n" +
        "\n" +
        "Y elegimos **MotherDuck precisamente por su nivel gratuito**: una flota de 50 vehículos cuesta **$0** durante años, así que puedes montar todo esto sin una conversación de presupuesto.\n" +
        "\n" +
        "Este es el plan: primero un ciclo concreto: pedir filas GPS crudas, cargar el CSV firmado en `gps_points` y consultarlo. Una vez que eso funcione, la razón de bronze/silver/gold se vuelve obvia: cargas repetibles, filas tipadas, deduplicación, procedencia, controles de calidad y control de costos." },
      /*2 warehouse*/ { compactSubtitle: "Todavía no hay tablas",
        note: "👉 Abre el panel Almacén en la parte superior del chat: registra cada tabla a medida que la construimos (por ahora vacío). Bronze/silver/gold no se introduce todavía a propósito; tendrá más sentido cuando funcione la carga directa.",
        stages: [{ name: "Base de datos" }] },
    ],
    choices: [
      { label: "🦆 Empezar con filas GPS",
        say: "Ya conecté el MCP de Geotab y creé una cuenta de MotherDuck en el nivel gratuito. Ármame un almacén de datos empezando por los puntos GPS." },
      { label: "❓ ¿Esto es lo que recomienda Geotab?",
        say: "¿Esto es lo que recomienda Geotab?" },
      { label: "❓ ¿Qué es MotherDuck?",
        say: "Antes de empezar: ¿qué es exactamente MotherDuck?" },
      { label: "↩︎ Volver al simulador de flota",
        say: "Llévame de vuelta al simulador principal." },
    ],
  },
  "warehouse-geotab-recommendation": {
    h: "627fe88b",
    events: [
      /*0 assistant*/ { text: "No como recomendación oficial. Esta ruta de almacén de datos Geotab → MotherDuck orquestada por MCP es una **prueba de concepto**: nueva, interesante en este mundo MCP y todavía no probada a escala. El asistente puede coordinar ambos lados (pedirle filas a Geotab y luego pedirle a MotherDuck que las cargue y transforme) sin un servicio ETL aparte.\n" +
        "\n" +
        "El patrón probado que los clientes de Geotab llevan años usando es el **[MyGeotab API Adapter](https://github.com/Geotab/mygeotab-api-adapter/blob/master/MyGeotabAPIAdapter/README.md)** de código abierto: un servicio .NET maduro (sin MCP de por medio) que replica los datos de tu flota en tu propia base de datos **PostgreSQL o SQL Server**. Extrae de forma incremental a través de los data feeds de MyGeotab (registros GPS, viajes, fallas y más), mantiene en caché los datos de referencia de dispositivos/usuarios/zonas e incluye la plomería de producción: reintentos, transacciones, mantenimiento de particiones. Montarlo es un proyecto clásico y bien documentado de ingeniería de datos: corres el servicio una vez y tu base de datos se llena sola.\n" +
        "\n" +
        "Así que el planteamiento honesto es: **MyGeotab API Adapter** para una replicación probada en Postgres/SQL Server que tú operas; **esta ruta MCP + MotherDuck** para un almacén de datos ligero, impulsado por conversación, que puedes montar en un chat por $0. Seguiremos actualizando este nodo a medida que madure el enfoque MCP." },
    ],
    choices: [
      { label: "🦆 Continuar con filas GPS",
        say: "Entendido. Sigue con la ruta MCP experimental y empieza con filas GPS." },
      { label: "⏱ ¿Qué tan actualizada puede estar la ruta MCP?",
        say: "El adapter consulta cada pocos segundos. ¿Qué tan actualizado puede estar realmente este almacén MCP?" },
      { label: "❓ ¿Qué es MotherDuck?",
        say: "Antes de empezar: ¿qué es exactamente MotherDuck?" },
      { label: "↩︎ Volver a la introducción del almacén",
        say: "Vuelve a la introducción del almacén de datos." },
    ],
  },
  "warehouse-what-is": {
    h: "02781e42",
    events: [
      /*0 assistant*/ { text: "**MotherDuck** es un almacén de datos analítico serverless construido sobre **DuckDB**, el motor SQL en proceso y veloz. Obtienes la velocidad de DuckDB con almacenamiento en la nube, colaboración y escala, además de un nivel gratuito generoso, así que un almacén de flota como el que vamos a construir puede empezar en **$0**.\n" +
        "\n" +
        "Por qué encaja específicamente con este flujo de Geotab:\n" +
        "- Puede leer *directamente* las **URL de CSV firmadas** que devuelve el agente de datos de Geotab (`read_csv_auto('https://…')`), sin descarga ni servicio ETL aparte.\n" +
        "- Habla **SQL de DuckDB** estándar (funciones de ventana, `DISTINCT ON`, `QUALIFY`, espacial + H3), así que las transformaciones bronze/silver/gold son solo SQL.\n" +
        "- Las herramientas `query` / `query_rw` que el asistente llama aquí son la interfaz MCP real de MotherDuck: lo que ves es lo que ejecutarías.\n" +
        "\n" +
        "La documentación completa, el nivel gratuito y los precios están en su sitio: **[motherduck.com](https://motherduck.com)**." },
    ],
    choices: [
      { label: "🦆 Empezar con filas GPS",
        say: "Entendido. Ahora ármame un almacén de datos empezando por los puntos GPS." },
      { label: "↩︎ Volver a la introducción del almacén",
        say: "Vuelve a la introducción del almacén de datos." },
      { label: "⚡ Volver al simulador de flota",
        say: "Llévame de vuelta al simulador principal." },
    ],
  },
  "warehouse-setup": {
    h: "fa044386",
    events: [
      /*0 assistant*/ { text: "Voy a pedirle al agente de datos de Geotab filas GPS crudas con columnas exactas. Sin dashboard, sin resumen, y le diré que no filtre por `IsTracked` ni `GpsValid`, porque con sus valores por defecto recorta la flota. La respuesta es pequeña: el SQL que ejecutó, una vista previa de 20 filas, el conteo de filas y una URL de CSV firmada que MotherDuck puede leer directamente." },
      /*1 tool*/ { summary: "URL de CSV firmada devuelta · 157,419 filas GPS" },
      /*2 assistant*/ { text: "Listo: el agente reporta **157,419 filas** en un solo CSV firmado (la URL vence en ~24 h). Revisé el SQL que ejecutó: `FROM GpsLogs`, las siete columnas que pedí, sin filtros extra. Todavía no se guarda nada. ¿Quieres que lo cargue directo en una tabla de MotherDuck?" },
      /*3 warehouse*/ { compactSubtitle: "gps_points listo",
        note: "Este es el puente más simple: un resultado grande en CSV firmado se puede leer directamente en MotherDuck.",
        stages: [{ name: "Base de datos" }] },
    ],
    choices: [
      { label: "📥 Cargar el CSV en MotherDuck",
        say: "Ahora crea una tabla en MotherDuck y carga en ella esa URL de CSV firmada." },
      { label: "↩︎ Volver al simulador principal",
        say: "Llévame de vuelta al simulador principal." },
    ],
  },
  "warehouse-first-load": {
    h: "5121500e",
    events: [
      /*0 assistant*/ { text: "Ahora creo **una tabla** llamada `gps_points` y dejo que MotherDuck lea directamente la URL de CSV firmada. Sin descarga en Python, sin archivo local, sin servicio ETL: solo llamadas MCP." },
      /*1 tool*/ { summary: "gps_points creada a partir del CSV del agente de datos" },
      /*2 tool*/ { summary: "la tabla se puede consultar" },
      /*3 assistant*/ { text: "Listo: `gps_points` contiene las 157,419 filas y la consulta de prueba las devuelve. Fíjate en que las columnas llegaron como cadenas de texto crudas; eso es lo primero que vamos a arreglar." },
      /*4 warehouse*/ { compactSubtitle: "gps_points cargada",
        note: "👉 Abre el panel Almacén para ver cómo se llena gps_points; expande sus filas de muestra para ver llegar las cadenas crudas. Esta tabla directa es ingenua a propósito: perfecta para enseñar la conexión, pero todavía no es segura para cargas diarias repetidas.",
        stages: [{ name: "Base de datos" }] },
    ],
    choices: [
      { label: "🧠 ¿Por qué no basta con una tabla?",
        say: "Esto funciona, pero antes de programarlo a diario, sigue esta skill y muéstrame por qué una sola tabla cruda no está lista para producción: [https://github.com/fhoffa/geotab-vibe-guide/blob/main/skills/geotab-motherduck-warehouse/SKILL.md](https://github.com/fhoffa/geotab-vibe-guide/blob/main/skills/geotab-motherduck-warehouse/SKILL.md)" },
      { label: "↩︎ Volver al simulador principal",
        say: "Llévame de vuelta al simulador principal." },
    ],
  },
  "warehouse-layering": {
    h: "b70177cf",
    events: [
      /*0 assistant*/ { text: "Sigo la [skill geotab-motherduck-warehouse](https://github.com/fhoffa/geotab-vibe-guide/blob/main/skills/geotab-motherduck-warehouse/SKILL.md) que me indicaste. La carga en una sola tabla funcionó, pero aparecen tres problemas en cuanto la vuelves a correr mañana:\n" +
        "\n" +
        "- La URL de CSV firmada vence, así que necesitas una copia duradera de exactamente lo que devolvió el agente de datos.\n" +
        "- El agente escribe SQL nuevo en cada llamada, y sus decisiones cambian (ventana hacia atrás, columna de timestamp, un filtro agregado), así que las cargas repetidas necesitan deduplicación y procedencia.\n" +
        "- Las columnas del CSV crudo son cadenas de texto; la analítica necesita timestamps tipados, números y claves estables.\n" +
        "\n" +
        "Así que refactorizamos la tabla simple `gps_points` en capas: **bronze** guarda las filas crudas y reproducibles, **silver** está tipada y deduplicada, y **gold** es la tabla lista para el negocio." },
      /*1 tool*/ { summary: "tabla simple refactorizada en bronze + silver" },
      /*2 assistant*/ { text: "Refactorizado: **bronze** guarda la copia cruda para reproducir, **silver** contiene las filas tipadas y deduplicadas. Los mismos datos, ahora seguros para recargarse a diario." },
      /*3 warehouse*/ { compactSubtitle: "Tablas en capas",
        note: "👉 En el panel Almacén ya puedes ver la división bronze/silver/gold. Bronze/silver/gold no es ceremonia: resuelve el vencimiento de la URL, el solapamiento, la conversión de tipos, la deduplicación y la procedencia." },
    ],
    choices: [
      { label: "🔁 Mostrar el refresco incremental",
        say: "Ahora muestra el refresco incremental diario con marcas de agua y deduplicación." },
      { label: "↩︎ Volver al simulador principal",
        say: "Llévame de vuelta al simulador principal." },
    ],
  },
  "warehouse-incremental": {
    h: "68dfe6b4",
    events: [
      /*0 assistant*/ { text: "Ahora puedo correr la versión diaria de forma segura: le pido a MotherDuck la marca de agua de silver, le paso ese timestamp al agente de datos, dejo el nuevo CSV en bronze y luego inserto en silver solo las filas más recientes que la marca de agua.\n" +
        "\n" +
        "En este paso es donde rinden las capas anteriores: el agente escribe SQL nuevo en cada llamada, así que **lee el SQL devuelto cada vez** antes de cargar (puede agregar un filtro que no pediste o cambiar de columna de timestamp), **revisa `row_count`** contra lo que se carga, y deja que la deduplicación por clave natural absorba cualquier solapamiento en la marca de agua." },
      /*1 tool*/ { summary: "marca de agua encontrada" },
      /*2 tool*/ { summary: "CSV incremental devuelto" },
      /*3 tool*/ { summary: "lote incremental confirmado" },
      /*4 warehouse*/ { compactSubtitle: "Refresco incremental",
        note: "En una implementación real esto se vuelve un trabajo programado: marca de agua → prompt al agente de datos → anexar a bronze → derivar silver → controles de calidad → refrescar gold." },
      /*5 assistant*/ { text: "Este es el ciclo de refresco duradero, no la meta: marca de agua → extraer → anexar a bronze → derivar silver → controles de calidad → refrescar gold.\n" +
        "\n" +
        "A partir de aquí puedes seguir construyendo: ¿quieres que agregue el resto del almacén operativo (viajes, fallas, estado, excepciones y las dimensiones que los decodifican)?" },
    ],
    choices: [
      { label: "🧩 Agregar viajes, fallas, estado y dimensiones",
        say: "Esto es útil, pero los puntos GPS solos no son un almacén de datos. Agrega viajes, fallas, datos de estado, excepciones y las dimensiones que los hacen legibles." },
      { label: "⏱ ¿Qué tan actualizado está esto, en realidad?",
        say: "¿Qué tan actualizado está este almacén, en realidad? El propio adapter de Geotab consulta cada pocos segundos: ¿por qué no usamos su feed?" },
      { label: "🩺 ¿Y si se queda atrás?",
        say: "¿Qué pasa si el almacén se queda atrás: una programación pausada, unas vacaciones, una caída? ¿Cómo me daría cuenta siquiera?" },
      { label: "🧱 Repetir desde la configuración",
        say: "Repite la configuración de MotherDuck desde el principio." },
      { label: "⚡ Probar preguntas de flota",
        say: "Llévame de vuelta al simulador de flota." },
      { label: "↻ Reiniciar" },
    ],
  },
  "warehouse-operational": {
    h: "574e1aea",
    events: [
      /*0 assistant*/ { text: "Exacto: el GPS demuestra que la tubería funciona, pero un almacén operativo también necesita las otras superficies de Geotab. La regla práctica de la skill es simple: **hechos con timestamp vía el agente de datos hacia bronze**, y **listas de consulta vía Get hacia dimensiones**.\n" +
        "\n" +
        "Así que agregamos viajes, datos de estado/motor, eventos de excepción de seguridad y fallas como hechos: una pregunta al agente de datos por tabla, porque cada llamada devuelve exactamente un conjunto de resultados (pueden correr en paralelo). **StatusData es la grande**: la llamada a la herramienta del agente se corta a los 60 segundos aproximadamente, así que la extraigo un día por llamada. Las asignaciones de conductores (`DriverChange`) y las listas de consulta (usuarios/conductores, reglas, diagnósticos, grupos y zonas) vienen de la API exacta `Get` para que las filas de hechos sean legibles. El conductor es una trampa de Geotab: no existe el typeName `Driver`; los conductores son filas de `User` donde `isDriver=true`." },
      /*1 tool*/ { summary: "52 tipos de entidad disponibles" },
      /*2 tool*/ { summary: "CSV de viajes · 8,412 filas" },
      /*3 tool*/ { summary: "CSV de status_data · día 1 de 3 · 641,302 filas" },
      /*4 tool*/ { summary: "CSV de status_data · día 2 de 3 · 637,915 filas" },
      /*5 tool*/ { summary: "CSV de status_data · día 3 de 3 · 620,783 filas" },
      /*6 tool*/ { summary: "CSV de exception_events · 42,806 filas" },
      /*7 tool*/ { summary: "CSV de fault_data · 4,918 filas" },
      /*8 tool*/ { summary: "instantáneas de dimensiones + cambios de conductor devueltos" },
      /*9 tool*/ { summary: "espejo operativo cargado" },
      /*10 assistant*/ { text: "Cargado: el almacén ahora tiene **6 familias de hechos y 6 dimensiones**. El panel de arriba las muestra todas; los hechos ya se pueden unir con nombres legibles a través de las dimensiones." },
      /*11 warehouse*/ { compactSubtitle: "Espejo operativo",
        note: "Cargado, pero estos viajes entraron en modo de solo anexar como el GPS, y eso todavía no es seguro: mira lo que la redivisión de mañana les hace a estas filas.",
        stages: [null, { notes: [null, null, null, null, null, null, "el padrón completo de la flota (vía Get)", "los conductores son Users con isDriver=true", null, null, null, null] }, null] },
    ],
    choices: [
      { label: "⚠️ Por qué los viajes y conductores no pueden solo anexarse",
        say: "Espera: los viajes y las asignaciones de conductores no son de solo anexar como el GPS. Muéstrame qué se rompe y cómo conciliarlo." },
      { label: "📍 ¿Las fallas no tienen ubicación?",
        say: "Un momento: ¿las filas de fallas y de estado no incluyen coordenadas GPS? ¿Cómo pondría las fallas en un mapa?" },
      { label: "🗑 ¿Y las eliminaciones?",
        say: "¿Qué pasa cuando alguien elimina una zona o desactiva a un conductor en Geotab? ¿Mi almacén se da cuenta?" },
      { label: "↩︎ Volver al simulador principal",
        say: "Llévame de vuelta al simulador de flota." },
    ],
  },
  "warehouse-restated": {
    h: "2541c961",
    events: [
      /*0 assistant*/ { text: "Cuidado: acabamos de cargar los viajes y las asignaciones de conductores de la *misma* forma de solo anexar que el GPS, y eso es un bug esperando a ocurrir. Los pings GPS, el estado, las excepciones y las fallas son **eventos inmutables**: una vez que se escribe `(device, timestamp)` nunca cambia, así que anexar + deduplicar es correcto.\n" +
        "\n" +
        "**Un `Trip` es distinto: es derivado, no registrado.** Geotab recalcula los límites de un viaje cuando llega nueva evidencia (una asignación `DriverChange`, o GPS tardío o fuera de orden). Un recálculo puede cambiar la hora de fin del viaje y darle un **`TripId` completamente nuevo, retirando el anterior**. Así que un viaje que ya cargaste puede desaparecer con su id viejo y reaparecer con uno nuevo: una *actualización* que anexar + deduplicar nunca ve.\n" +
        "\n" +
        "👉 Mantén abierto el panel **Almacén** (arriba del chat) para esta parte: vas a ver cómo se reemplaza una fila de viaje retirada." },
      /*1 tool*/ { summary: "el viaje que cargamos esta mañana ya no está" },
      /*2 tool*/ { summary: "silver vs. una extracción nueva de la fuente para el 06-29" },
      /*3 assistant*/ { text: "Por qué una actualización normal hacia adelante no puede arreglarlo: el **inicio del viaje redividido no cambió (23:18) y queda *antes* de la marca de agua**, así que `WHERE start > watermark` nunca trae el id nuevo. Deduplicar por `TripId` no sirve (el id cambió), y deduplicar por `(DeviceId, start)` conservaría la fila *obsoleta*.\n" +
        "\n" +
        "La solución es una **conciliación de redivisión de viajes**, que se corre justo después de cada carga de viajes hacia adelante. Vuelve a extraer desde `watermark − L`, donde `L` ≥ tu viaje más largo esperado (unas horas para flotas urbanas, ≥24–36 h para larga distancia). La misma ventana de revisión también captura los viajes largos que *terminaron* después de que un viaje más corto adelantara la marca de agua." },
      /*4 tool*/ { summary: "volver a extraer la ventana de asentamiento hacia bronze" },
      /*5 tool*/ { summary: "DELETE de los huérfanos retirados + anti-join de las divisiones actuales" },
      /*6 warehouse*/ { compactSubtitle: "Viajes conciliados",
        note: "👉 Abre el panel Almacén para comparar bronze.trips_raw (dos versiones del recorrido de las 23:18) con silver.trips (solo el actual b11011A1).",
        stages: [
          { notes: [null, "solo anexar: los ids de viaje retirados y actuales, ambos en disco", "login/logout de DriverChange: eventos de solo anexar", null, null, null] },
          { notes: [null, "1 fila por recorrido · clave (DeviceId, trip_start_utc) · gana la última carga", "Trip.driver → dim_user.id o UnknownDriverId", null, null, null, null, "los conductores son Users con isDriver=true", null, null, null, null] },
          { notes: [null, null, null, null, "50 retirados · 51 redivididos"] },
        ] },
      /*7 assistant*/ { text: "Una última trampa: bronze guarda todas las versiones, así que es tentador simplemente reproducir bronze → silver, pero eso **resucitaría los ids retirados** (bronze todavía tiene el viejo `b10FEE52` junto al nuevo `b11011A1`). La skill se encarga de esto por ti: en lugar de usar el id del viaje como clave, su reconstrucción conserva **una fila por recorrido, tomando la versión cargada más recientemente**, así que un viaje retirado se colapsa en su reemplazo en lugar de duplicarse.\n" +
        "\n" +
        "Y las asignaciones de conductores: los eventos `DriverChange` en sí *son* de solo anexar, pero `Trip.driver` se deriva de ellos: se resuelve en un conductor real o en el centinela `UnknownDriverId`, así que toda unión viajes→conductores debe tolerar ese centinela.\n" +
        "\n" +
        "**El modelo mental: tres formas, tres estrategias:**\n" +
        "\n" +
        "- **Eventos inmutables** (GPS, estado, excepciones, fallas) → anexar + deduplicar por la clave natural.\n" +
        "- **El Trip mutable** → derivar hacia adelante y luego conciliar (DELETE de retirados + anti-join), o reconstruir por clave de recorrido.\n" +
        "- **Dimensiones** (Device, User/conductores, Zone, Rule, Diagnostic) → `Get`, sin bronze, `CREATE OR REPLACE`." },
    ],
    choices: [
      { label: "✅ Agregar controles de calidad y detección de huecos",
        say: "Ahora agrega controles de calidad, controles de actualización y detección de huecos para que pueda confiar en este almacén." },
      { label: "🧩 Volver al espejo operativo",
        say: "Vuelve a la vista del espejo operativo." },
      { label: "↩︎ Volver al simulador principal",
        say: "Llévame de vuelta al simulador de flota." },
    ],
  },
  "warehouse-quality": {
    h: "cc10752a",
    events: [
      /*0 assistant*/ { text: "Antes de programar esto, decide qué cuenta como confiable. Los controles no buscan que cada vehículo y cada conductor aparezca en cada tabla de hechos; buscan huecos que no podemos explicar.\n" +
        "\n" +
        "Ejemplos: los vehículos estacionados pueden no tener GPS/viajes hoy aunque `dim_device` siga listando toda la flota. Los viajes sin conductor asignado deben quedar explícitos como `UnknownDriverId`, no desaparecer del reporte. También conservamos dos advertencias **semánticas** que salen de leer el SQL que devolvió el agente de datos (agregó un filtro `GpsValid = 1` a un prompt de GPS crudo, y respondió un prompt de \"lecturas del motor\" desde el catálogo `Diagnostic` en lugar de `StatusData`), porque esa deriva nunca aparece como una fila mala, solo como una forma equivocada." },
      /*1 tool*/ { summary: "batería de calidad: una fila por control, distinto de cero = investigar" },
      /*2 tool*/ { summary: "tablas de confianza creadas + las 2 advertencias semánticas guardadas" },
      /*3 assistant*/ { text: "Los controles están listos: todo pasa excepto la **cobertura de conductores en 88%** (el resto son `UnknownDriverId`, conservados de forma explícita), más las **2 advertencias semánticas** registradas para revisión. Todas las tablas de confianza viven ahora junto a los datos." },
      /*4 warehouse*/ { compactSubtitle: "Controles de calidad",
        note: "Esto también enseña por qué el SQL que devuelve el agente de datos es una ventaja: te permite detectar la deriva semántica antes de que los datos se conviertan en la verdad del negocio.",
        stages: [null,
          { notes: [null, null, null, null, null, null, null, null, null, null, null, null, "control de confianza", "control de confianza", "control de confianza", "control de confianza"] },
          { notes: [null, null, null, null, "50 retirados · 51 redivididos"] }] },
    ],
    choices: [
      { label: "💵 Estimar el costo de operación",
        say: "Estima cuánto cuesta operar este almacén y cómo le daríamos seguimiento." },
      { label: "📊 Mostrar lo que ya podemos responder",
        say: "Muestra qué nuevas preguntas de flota puede responder ahora este almacén." },
      { label: "🩺 Agregar una vista de salud del almacén",
        say: "Falta una cosa: ¿cómo me doy cuenta cuando una tabla se queda atrás sin hacer ruido?" },
      { label: "🧩 Cómo se redividen los viajes",
        say: "Recuérdame por qué los viajes y las asignaciones de conductores no son de solo anexar." },
      { label: "↩︎ Volver al simulador principal",
        say: "Llévame de vuelta al simulador de flota." },
    ],
  },
  "warehouse-costs": {
    h: "40028611",
    events: [
      /*0 assistant*/ { text: "Antes de elegir un calendario de refresco, revisa si esto cabe en el nivel gratuito de MotherDuck y qué haría que empezara a costar dinero.\n" +
        "\n" +
        "La referencia de costos está aquí: [COST_AND_SIZING.md](https://github.com/fhoffa/geotab-vibe-guide/blob/main/skills/geotab-motherduck-warehouse/references/COST_AND_SIZING.md). Midió un almacén demo en **35.2 MiB** para 679,577 pings GPS más viajes/excepciones/dimensiones. El GPS de bronze+silver ocupa unos **54 bytes por ping**, así que el almacenamiento normalmente no es el factor limitante." },
      /*1 tool*/ { summary: "modelo de precios medido aplicado" },
      /*2 assistant*/ { text: "Estimación de costos de la skill:\n" +
        "\n" +
        "- **50 vehículos:** $0/mes en Lite en este modelo: 10 GB de almacenamiento gratis y 10 CU-horas/mes cubren años de historial bronze+silver y refrescos frecuentes.\n" +
        "- **500 vehículos:** todavía puede costar $0 en Lite si conservas solo silver; Business sale en unos **$260/mes** si eliges el plan de plataforma de $250.\n" +
        "- **5,000 vehículos:** aproximadamente **$270–300/mes** en Business.\n" +
        "- **50,000 vehículos:** aproximadamente **$370–520/mes** por un año de historial bronze+silver.\n" +
        "\n" +
        "En resumen: para una flota típica esto sigue siendo gratis; solo empiezas a pagar cuando conservas mucho historial o refrescas muy seguido. Elige una ventana de retención y una cadencia de refresco que encajen con el plan que quieres." },
      /*3 warehouse*/ { compactSubtitle: "Precios + nivel gratuito",
        note: "El panel sigue mostrando todo el almacén que construiste: las cifras de costo de arriba se midieron exactamente contra estas tablas bronze/silver/gold. La confianza incluye controles de costo: conteos de filas, bytes escaneados, segundos de ejecución y alertas cuando el uso se dispara.",
        stages: [null,
          { notes: [null, null, null, null, null, null, null, null, null, null, null, null, "control de confianza", "control de confianza", "control de confianza", "control de confianza"] },
          { notes: [null, null, null, null, "50 retirados · 51 redivididos"] }] },
    ],
    choices: [
      { label: "📉 ¿Puedo submuestrear para seguir gratis?",
        say: "La tabla grande es status_data. ¿Puedo muestrearla o submuestrearla para seguir en el nivel gratuito?" },
      { label: "📊 Mostrar lo que ya podemos responder",
        say: "Muestra qué nuevas preguntas de flota puede responder ahora este almacén." },
      { label: "✅ Revisar los controles de calidad",
        say: "Muestra de nuevo los controles de calidad del almacén." },
      { label: "↩︎ Volver al simulador principal",
        say: "Llévame de vuelta al simulador de flota." },
    ],
  },
  "warehouse-answers": {
    h: "64b7a24d",
    events: [
      /*0 assistant*/ { text: "Una vez que los viajes, las excepciones, las fallas, los datos de estado y las dimensiones están en el mismo almacén, las preguntas se vuelven más grandes que cualquier llamada MCP individual. Ahora el asistente puede cruzar el historial:\n" +
        "\n" +
        "- **Utilización:** ¿Qué vehículos están subutilizados considerando viajes, GPS y grupos?\n" +
        "- **Seguridad:** ¿Qué conductores son riesgosos por excepciones por milla, no solo por conteos brutos de eventos?\n" +
        "- **Mantenimiento:** ¿Qué grupos de fallas se correlacionan con el tiempo de inactividad, las horas de motor y el tipo de vehículo?\n" +
        "- **Costo:** ¿Dónde se acumulan el ralentí, las rutas y el exceso de velocidad en desperdicio de combustible?\n" +
        "\n" +
        "Esa es la verdadera historia: el conector MCP de Geotab es excelente para preguntas en vivo, y MotherDuck convierte esas extracciones MCP en memoria institucional duradera y consultable." },
      /*1 tool*/ { summary: "3 marts listos para responder consultados" },
      /*2 assistant*/ { text: "Ahí está: una **cola de coaching de 14 conductores** y una **lista de trabajo de taller de 9 vehículos**, ambas construidas con historial que ninguna llamada en vivo podría armar sola. A partir de aquí convertirías esto en **dashboards internos** para tu equipo: MotherDuck tiene notebooks y dashboards integrados, así que puedes graficarlos y compartirlos justo donde viven los datos. Vale la pena explorar sus funciones en [motherduck.com](https://motherduck.com)." },
      /*3 warehouse*/ { compactSubtitle: "Marts listos para responder",
        note: "El momento de aprendizaje final: MCP es la capa de acceso; MotherDuck es la capa de memoria; los marts gold son la superficie del producto.",
        stages: [null,
          { notes: [null, null, null, null, null, null, null, null, null, null, null, null, "control de confianza", "control de confianza", "control de confianza", "control de confianza"] },
          { notes: [null, null, null, null, "50 retirados · 51 redivididos", null, null, null] }] },
    ],
    choices: [
      { label: "📍 Poner las fallas en el mapa",
        say: "¿Puedo poner las fallas en un mapa? No recuerdo que las filas de fallas tuvieran coordenadas." },
      { label: "✅ Revisar otra vez los controles de calidad",
        say: "Muestra de nuevo los controles de calidad del almacén." },
      { label: "🧱 Repetir desde la configuración",
        say: "Repite la historia del almacén de MotherDuck desde la configuración." },
      { label: "⚡ Probar preguntas de flota",
        say: "Llévame de vuelta al simulador de flota." },
    ],
  },
  "warehouse-freshness": {
    h: "a96465fa",
    events: [
      /*0 assistant*/ { text: "Pregunta justa, y es la diferencia arquitectónica honesta entre esta ruta y el adapter propio de Geotab.\n" +
        "\n" +
        "El MyGeotab API Adapter se sincroniza con **`GetFeed`**: una API oficial que devuelve un **cursor de versión** por tipo de entidad, así que el servicio puede consultar cada pocos segundos (configurable hasta 2 s) y nunca perder ni volver a traer una fila, incluso tras reinicios. **El conector MCP no expone `GetFeed`**: la skill auditó las 20 herramientas MCP y ninguna acepta un token de feed.\n" +
        "\n" +
        "Así que este almacén usa el sustituto compatible con MCP: **marca de agua + deduplicación por clave natural**. Pide las filas más recientes que el último timestamp ya guardado y deja que la deduplicación absorba cualquier solapamiento en el límite (un seguro barato: el agente escribe su propio `WHERE` en cada llamada). Es la misma idea que un cursor de feed, reconstruida con lo que MCP sí ofrece.\n" +
        "\n" +
        "Lo que gana y lo que cuesta ese intercambio:\n" +
        "- **Cadencia:** este almacén se refresca cuando corre un agente, bajo demanda o con un calendario, normalmente de minutos a diario. El adapter es un servicio 24/7 que se refresca en segundos.\n" +
        "- **Exactitud:** equivalente para eventos inmutables (la deduplicación maneja el solapamiento); los viajes necesitan su paso de conciliación en cualquiera de las dos rutas.\n" +
        "- **El límite que hay que respetar:** analítica, dashboards, resúmenes programados: esta ruta alcanza. Despacho en vivo o alertas sobre datos de hace segundos: eso le toca al conector en vivo, o al adapter.\n" +
        "\n" +
        "La skill mantiene una comparación completa de las dos: **[MCP → MotherDuck vs GetFeed → API Adapter](https://github.com/fhoffa/geotab-vibe-guide/blob/main/guides/MCP_TO_MOTHERDUCK_VS_GETFEED_API_ADAPTER.md)**, incluida la ruta de graduación: haz el prototipo aquí sin infraestructura y pasa al adapter si alguna vez necesitas actualización de menos de un minuto. Los conceptos se transfieren directamente; ambos reflejan las mismas entidades." },
    ],
    choices: [
      { label: "🩺 ¿Y si se queda atrás?",
        say: "Entonces, si los refrescos solo corren cuando corre un agente, ¿qué pasa cuando el almacén se queda atrás? ¿Cómo me daría cuenta siquiera?" },
      { label: "🦆 Empezar a construir (filas GPS)",
        say: "Suficiente para analítica. Construye el almacén, empezando por los puntos GPS." },
      { label: "↩︎ Volver al ciclo de refresco",
        say: "Vuelve al paso de refresco incremental." },
      { label: "⚡ Volver al simulador de flota",
        say: "Llévame de vuelta al simulador principal." },
    ],
  },
  "warehouse-backfill": {
    h: "1a21de3e",
    events: [
      /*0 assistant*/ { text: "En esa pregunta se esconden dos problemas distintos: **darte cuenta de que vas atrasado** y **ponerte al día de forma segura**. La mayoría solo piensa en el segundo.\n" +
        "\n" +
        "Darte cuenta es trabajo del propio almacén. El adapter registra cursores por servicio en una tabla de salud; el nuestro es una vista: por cada tabla de hechos, la hora del evento más reciente, el retraso respecto a ahora y la última carga:" },
      /*1 tool*/ { summary: "una sola vista responde '¿hay algo atrasado?'" },
      /*2 assistant*/ { text: "Ahí está: **`status_data` va 3.2 horas atrasada** y nada dio error. La última ejecución programada le pidió al agente de datos una ventana de estado demasiado amplia, la llamada llegó al tiempo límite de ~60 segundos del agente, y el trabajo registró la falla como 'sin filas nuevas' y siguió de largo. Esa es la trampa para la que existe la heurística de ritmo del adapter, reconstruida para esta herramienta:\n" +
        "\n" +
        "**Una ventana está terminada solo cuando su timestamp más reciente llega al final que pediste. Un tiempo agotado, un error o `row_count: 0` en una ventana con actividad significan que sigues atrasado, nunca 'nada nuevo'.** Mantén las ventanas de StatusData en un día o menos por llamada, reintenta una vez si se agota el tiempo y luego divide la ventana a la mitad. Sin adivinar, sin esperas fijas." },
      /*3 tool*/ { summary: "ventana de 3.2 h en una llamada · el timestamp máximo llega al límite pedido" },
      /*4 assistant*/ { text: "Al día en una llamada: 3.2 horas de lecturas de estado está muy por debajo del límite de un día, `row_count` coincide con el CSV y la lectura más reciente llega al final de la ventana que pedí: esa es la *prueba* de que estamos al día, así que el ciclo se gana su propia condición de parada.\n" +
        "\n" +
        "Una regla operativa más del adapter, que la impone con una protección por nombre de máquina; nosotros la adoptamos como disciplina: **un solo escritor por almacén**. Dos sesiones de agente refrescando las mismas tablas intercalarán cargas y se corromperán mutuamente las marcas de agua. Una sesión es dueña del refresco; todo lo demás solo lee." },
      /*5 warehouse*/ { compactSubtitle: "Salud + puesta al día",
        note: "Corre la vista de salud al inicio de cada refresco: es la diferencia entre encontrar un hueco ahora y encontrarlo en el reporte del mes que viene.",
        stages: [null,
          { notes: [null, null, null, null, null, null, null, null, null, null, null, null, "control de confianza", "control de confianza", "control de confianza", "control de confianza"] },
          { notes: [null, null, null, null, "50 retirados · 51 redivididos"] }] },
    ],
    choices: [
      { label: "✅ Continuar a los controles de calidad",
        say: "Bien. Ahora agrega los controles de calidad y la detección de huecos." },
      { label: "⏱ ¿Por qué marcas de agua y no GetFeed?",
        say: "Un paso atrás: ¿por qué este almacén usa marcas de agua en lugar de la API de feed oficial de Geotab?" },
      { label: "↩︎ Volver al ciclo de refresco",
        say: "Vuelve al paso de refresco incremental." },
      { label: "⚡ Volver al simulador de flota",
        say: "Llévame de vuelta al simulador principal." },
    ],
  },
  "warehouse-enrichment": {
    h: "6e75b2a6",
    events: [
      /*0 assistant*/ { text: "Buena observación: **`FaultData` y `StatusData` no traen coordenadas**. En el modelo de Geotab, la ubicación vive en `LogRecord`; una falla solo conoce su dispositivo y su timestamp. El API Adapter dedica **dos servicios en segundo plano completos** a interpolar lat/lon/velocidad/rumbo desde los LogRecords cercanos hacia las filas de fallas y de estado.\n" +
        "\n" +
        "En un almacén columnar eso es una sola consulta. El **`ASOF JOIN`** de DuckDB toma, para cada falla, el ping GPS más cercano en o antes del timestamp de la falla, por dispositivo:" },
      /*1 tool*/ { summary: "cada falla ubicada en una sola consulta" },
      /*2 assistant*/ { text: "Las **4,912 fallas obtuvieron coordenadas**, y la distribución de la brecha dice que la coincidencia es honesta: mediana de 2 segundos al ping más cercano, p95 de 23 segundos. (La skill validó este mismo patrón en vivo con **822,203 eventos, 100% emparejados**: aguanta a escala.)\n" +
        "\n" +
        "Una trampa, y es la misma lección de datos tardíos que enseñaron los viajes: **el GPS también llega tarde**. Una falla registrada hace 30 segundos puede no tener todavía en silver los pings que la rodean, así que la unión tomaría un ping de hace minutos. O bien **solo enriqueces eventos más antiguos que un pequeño margen**, o simplemente **reconstruyes este mart en cada refresco**: a este tamaño la reconstrucción es barata, así que eso es lo que programamos." },
      /*3 warehouse*/ { compactSubtitle: "Fallas ubicadas",
        note: "El adapter necesita dos servicios de interpolación dedicados para esto; el almacén lo hace en una consulta. Es el momento más claro de 'por qué un almacén' en toda la construcción.",
        stages: [null, null, { notes: [null, null, null, null, "unido con ASOF al ping GPS previo más cercano"] }] },
    ],
    choices: [
      { label: "📊 Mostrar lo que ya podemos responder",
        say: "Muestra qué nuevas preguntas de flota puede responder ahora este almacén." },
      { label: "✅ Agregar controles de calidad",
        say: "Ahora agrega controles de calidad, controles de actualización y detección de huecos para que pueda confiar en este almacén." },
      { label: "↩︎ Volver al espejo operativo",
        say: "Vuelve a la vista del espejo operativo." },
      { label: "⚡ Volver al simulador de flota",
        say: "Llévame de vuelta al simulador principal." },
    ],
  },
  "warehouse-deletions": {
    h: "b2afc27a",
    events: [
      /*0 assistant*/ { text: "No por sí solo, y esta es una de las trampas más silenciosas de la replicación incremental. **Una eliminación nunca aparece en una extracción incremental.** Una zona eliminada no llega marcada como 'eliminada'; simplemente deja de aparecer. Los ciclos con marca de agua solo ven filas *nuevas*, así que `dim_zone` seguiría sirviendo tan tranquila una zona que ya no existe.\n" +
        "\n" +
        "La respuesta del adapter, que este almacén ya sigue sin haber dicho por qué, es que **las dimensiones reciben una instantánea completa periódica, nunca una incremental**. Por eso cada dim aquí es `Get` → `CREATE OR REPLACE`: sin bronze, sin marca de agua. Cada refresco reemplaza el padrón completo, así que una desaparición *es* la señal. También es la razón por la que **las dimensiones se cargan antes que los hechos**: las filas de hechos nunca deberían llegar antes que las filas que las decodifican.\n" +
        "\n" +
        "Dos refinamientos:\n" +
        "- Geotab a menudo **retira en lugar de eliminar**: `activeFrom`/`activeTo` en Users y similares. Conserva las filas retiradas con sus fechas: el historial todavía se une a ellas.\n" +
        "- El atajo del subconjunto hereda la regla: si conservas solo los ~56 diagnósticos que tus fallas realmente referencian (de 65K), ese subconjunto también debe **derivarse completo de nuevo** en cada refresco, o un diagnóstico recién referenciado nunca aparece." },
      /*1 tool*/ { summary: "control de huérfanos: hechos que apuntan a filas de dimensión faltantes" },
      /*2 assistant*/ { text: "El hábito general que enseña el adapter: antes de cargar cualquier entidad nueva, pregúntate **\"¿esta fila cambia después de crearse?\"**\n" +
        "\n" +
        "- **Nunca** (GPS, estado, excepciones, fallas, `DriverChange`) → anexar + deduplicar por la clave natural.\n" +
        "- **Sí: se reemplaza** (`Trip`: se redivide con un id completamente nuevo) → el paso de conciliación que ya viste.\n" +
        "- **Sí: se actualiza en el lugar** (`DVIRLog`: un defecto luego obtiene su estado de reparación) → vuelve a extraer una ventana reciente, gana la última versión.\n" +
        "- **Dimensiones** (Device, User, Zone, Rule, Diagnostic) → instantánea completa; las eliminaciones se resuelven por construcción.\n" +
        "\n" +
        "Una fila de esa lista es engañosa: `DriverChange` es en sí de solo anexar, pero su *llegada* dispara redivisiones de viajes: un evento inmutable que modifica otra tabla." },
    ],
    choices: [
      { label: "🧩 Cómo se redividen los viajes",
        say: "Recuérdame cómo funciona la conciliación de redivisión de viajes." },
      { label: "✅ Continuar a los controles de calidad",
        say: "Ahora agrega controles de calidad, controles de actualización y detección de huecos para que pueda confiar en este almacén." },
      { label: "↩︎ Volver al espejo operativo",
        say: "Vuelve a la vista del espejo operativo." },
      { label: "⚡ Volver al simulador de flota",
        say: "Llévame de vuelta al simulador principal." },
    ],
  },
  "warehouse-downsample": {
    h: "8e5295d4",
    events: [
      /*0 assistant*/ { text: "Sí, pero *dónde* submuestreas decide si alguna vez puedes cambiar de opinión.\n" +
        "\n" +
        "El API Adapter ofrece muestreo al momento de la ingesta: un intervalo mínimo de 1–3600 s por dispositivo para LogRecords y StatusData. Es efectivo, y su propia documentación trae la advertencia que importa: **lo que descartas en la ingesta nunca se puede recuperar con un backfill.** Eliges un piso de 60 s hoy, necesitas granularidad de 10 s el próximo trimestre: ese historial ya no existe.\n" +
        "\n" +
        "La versión de almacén de esa misma palanca es más segura: **mantén bronze completo y submuestrea en la derivación de silver o en el mart gold.** El almacenamiento es la parte barata (~54 bytes por ping, recuerda); lo que realmente ajustas es el tamaño del mart y el costo de escaneo:" },
      /*1 tool*/ { summary: "piso de 30 segundos aplicado en el mart; bronze intacto" },
      /*2 assistant*/ { text: "Un mart 78% más pequeño para dashboards y preguntas diarias, mientras **cada fila original sigue a un `CREATE TABLE` de distancia**: cambia el piso a 10 s el próximo trimestre y reconstruye.\n" +
        "\n" +
        "Una advertencia honesta antes de apoyarte en esa reversibilidad: solo dura lo que dure bronze. Si más adelante agregas una **ventana de depuración de bronze** (por ejemplo, una ventana móvil de 7–30 días) para limitar el almacenamiento, entonces para el historial depurado el submuestreo se vuelve tan permanente como el del adapter. Así que el orden de las decisiones importa: **elige tu piso de granularidad antes de que la depuración alcance** el historial que te importa.\n" +
        "\n" +
        "Para esta flota de 50 vehículos nada de esto es obligatorio: todo el almacén ocupa 35.2 MiB frente a 10 GB gratis. Esta palanca existe para el día en que la flota sea 10× y `status_data` sea la razón por la que se movió la línea de almacenamiento." },
      /*3 warehouse*/ { compactSubtitle: "Mart submuestreado",
        note: "El adapter muestrea en la ingesta y nunca puede hacer backfill; el almacén muestrea en la derivación y sí puede. La misma palanca, con el perfil de arrepentimiento opuesto.",
        stages: [null,
          { notes: [null, null, null, null, null, null, null, null, null, null, null, null, "control de confianza", "control de confianza", "control de confianza", "control de confianza"] },
          { notes: [null, null, null, null, "50 retirados · 51 redivididos"] }] },
    ],
    choices: [
      { label: "📊 Mostrar lo que ya podemos responder",
        say: "Muestra qué nuevas preguntas de flota puede responder ahora este almacén." },
      { label: "💵 Volver a la estimación de costos",
        say: "Muestra de nuevo la estimación de costos." },
      { label: "⚡ Volver al simulador de flota",
        say: "Llévame de vuelta al simulador principal." },
    ],
  },
  "ep-roi": {
    h: "b8a7b27c",
    events: [
      /*0 system*/ { text: "Cruzando seguridad, combustible, ralentí y mantenimiento para totalizar la oportunidad recuperable…" },
      /*1 assistant*/ { text: "Preguntaste a dónde se va el dinero: déjame totalizar la oportunidad *recuperable* en todo lo que hemos revisado, manteniendo cada número conservador. Un caso de ROI que exagera se desarma en la sala, así que uso el extremo bajo de cada rango." },
      /*2 tool*/ { summary: "datos de 12 meses para el modelo de ahorro · ≈$498k en combustible · 17.3 mpg" },
      /*3 assistant*/ { text: "Aquí está el dinero, totalizado para la flota de Las Vegas: unos **$75,500 al año recuperables, aproximadamente $1,510 por vehículo**:\n" +
        "\n" +
        "- **Exceso de velocidad → combustible: ~$33,000.** Un 6–8% de una factura de combustible de ~$498k/año, cerrando la brecha entre tus 17.3 mpg y el rendimiento nominal. *Solución: la regla de límite señalizado en toda la flota + alerta.*\n" +
        "- **Colisiones y seguro: ~$28,000** (ponderado por riesgo). Coaching a los tres conductores con múltiples factores, más el crédito de prima por telemática que dan las aseguradoras a un programa de scorecard. *Solución: coaching de conductores + scorecard.*\n" +
        "- **Mantenimiento y tiempo fuera de servicio: ~$12,000.** Servicio preventivo en lugar de reactivo y menos días fuera de servicio no planeados. *Solución: recordatorios de mantenimiento + triaje por severidad.*\n" +
        "- **Ralentí: ~$2,500.** Un recorte de 20–30% sobre los $10.9k/año que hoy quemas estacionado. *Solución: una regla de ralentí.*\n" +
        "\n" +
        "Dos advertencias honestas para que esto aguante el escrutinio: la **línea de colisiones es un valor esperado, no un ahorro asegurado** (trátala como el premio, no como la factura), y **no conté doble** el solapamiento entre las líneas de combustible y ralentí (un pie derecho más tranquilo ayuda a ambas; la línea de exceso de velocidad ya absorbe la ganancia de combustible por estilo de manejo).\n" +
        "\n" +
        "El patrón que vale la pena llevar arriba: las dos palancas más grandes, combustible y colisiones, son el *mismo comportamiento*: velocidad y agresividad. Así que no son cuatro proyectos compitiendo por presupuesto; es **un solo programa de seguridad** (política de velocidad + coaching) que cubre ~80% del total, y las piezas de mantenimiento y ralentí vienen detrás. ¿Quieres que lo ponga en una página que puedas reenviarle a tu jefe?" },
      /*4 chart*/ { title: "Ahorro anual recuperable por palanca · flota de Las Vegas (USD, conservador)",
        bars: ["Exceso de velocidad → combustible", "Colisiones y seguro", "Mantenimiento y tiempo fuera de servicio", "Ralentí"] },
    ],
    choices: [
      { label: "📄 Redactar el resumen de una página para mi jefe",
        say: "Conviértelo en un caso de negocio de una página que pueda reenviarle a mi jefe." },
      { label: "🛠️ Empaquetarlo como una skill trimestral de ROI",
        say: "Empaqueta esto en una skill reutilizable que reconstruya el caso de ROI con datos en vivo cada trimestre." },
      { label: "🔔 Empezar por la palanca más grande: alerta de velocidad",
        say: "Empieza por la palanca más grande: configura la alerta por exceder el límite señalizado en toda la flota." },
      { label: "🧑‍🏫 Dar coaching a los conductores de alto riesgo",
        say: "Identifica a los conductores que necesitan coaching y redacta un resumen que pueda enviar a su gerente." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-roi-onepager": {
    h: "9f8cf5f1",
    events: [
      /*0 system*/ { text: "Este flujo usa dos conectores: Geotab + Gmail." },
      /*1 assistant*/ { text: "Redactando un caso de negocio de una página con los números que acabamos de obtener: resumen ejecutivo, las cuatro palancas con cifras conservadoras, el primer paso recomendado y las advertencias honestas para que aguante en la sala. Lo dejo en Borradores, sin enviarlo." },
      /*2 tool*/ { summary: "Resumen de una página guardado en Borradores (NO enviado)" },
      /*3 assistant*/ { text: "Listo: el resumen de una página está en Borradores (abre la tarjeta para leerlo). Abre con la cifra principal, desglosa las cuatro palancas, hace una sola recomendación clara y, lo más importante, plantea él mismo las advertencias, para que tu director vea que ya lo pusiste a prueba. Esa es la versión que consigue un sí.\n" +
        "\n" +
        "(La demo apunta a un buzón de prueba, nunca a un destinatario real.)" },
    ],
    choices: [
      { label: "📤 Enviarlo al director",
        say: "Se ve bien: envía el caso de negocio ahora." },
      { label: "🔔 Arrancar la palanca #1 en Geotab ya",
        say: "Configura la alerta por exceder el límite señalizado en toda la flota y envíala a un gerente." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Déjame probar otra cosa." },
    ],
  },
  "ep-roi-send": {
    h: "d503101a",
    events: [
      /*0 tool*/ { summary: "Enviado a ops-director@test-mailbox.example" },
      /*1 assistant*/ { text: "Enviado. Tu director ya tiene un caso de negocio con costos y advertencias, construido con datos de flota en vivo, no con una diapositiva de un proveedor, y con una sola petición clara. Cuando estés listo para actuar con la aprobación, puedo montar la regla de velocidad, la lista de coaching y los recordatorios de mantenimiento en unos minutos." },
      /*2 endcard*/ { lines: ["Conector MCP de Geotab", "De la telemetría a la sala de juntas, en una sola conversación."] },
    ],
    choices: [
      { label: "🔔 Arrancar la palanca #1: la alerta de velocidad",
        say: "Ahora configura la alerta por exceder el límite señalizado en toda la flota y envíala a un gerente." },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "carto-fleet": {
    h: "8fdd435a",
    events: [
      /*0 system*/ { text: "Dos servidores MCP conectados: **Geotab** (base de datos `demo_vegas`, una flota demo de 50 vehículos en Las Vegas) y **CARTO** (conexión `carto_dw`, que además puede consultar los datasets públicos Kontur Population y Spatial Features de CARTO)." },
      /*1 assistant*/ { text: "Primero reviso la guía de consultas de Geotab, luego cuento los vehículos y obtengo la última posición de cada uno." },
      /*2 tool*/ { summary: "guía de consultas seguras: contar primero, luego DeviceStatusInfo con un selector de propiedades" },
      /*3 tool*/ { summary: "50 vehículos" },
      /*4 tool*/ { summary: "50 posiciones · 22 en marcha · 28 estacionados · todos comunicando" },
      /*5 map*/ { title: "La flota ahora mismo · 7:08 pm hora de Las Vegas (30 sep)",
        summary: "22 en marcha (azul) · 28 estacionados (puntos rojos, más grande = más vehículos)",
        layerLabel: "Vehículos · última posición",
        disclosure: "Mapa creado en CARTO Builder · © CARTO, © colaboradores de OpenStreetMap · instantánea del 1 oct 2026, ~02:08 UTC" },
      /*6 assistant*/ { text: "**50 vehículos: 22 en marcha, 28 estacionados**, todos alrededor de Las Vegas. Los 50 reportaron en los últimos minutos, así que esto está actualizado a las 7:08 pm hora de Las Vegas (30 sep)." },
    ],
    choices: [
      { label: "📍 Agrupar los vehículos estacionados en hubs",
        say: "Agrupa los vehículos estacionados en hubs." },
      { label: "❓ ¿Qué es CARTO?",
        say: "¿Qué es CARTO y qué hace aquí?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Muéstrame otra cosa." },
    ],
  },
  "carto-what-is": {
    h: "f278b3d3",
    events: [
      /*0 assistant*/ { text: "CARTO es una plataforma de analítica de ubicación que ejecuta SQL espacial en tu almacén de datos. Aquí la uso para agrupar los vehículos estacionados, ver qué hay a su alrededor y calcular hasta dónde puedes llegar manejando en 15 minutos." },
    ],
    choices: [
      { label: "📍 Agrupar los vehículos estacionados en hubs",
        say: "Agrupa los vehículos estacionados en hubs." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Muéstrame otra cosa." },
    ],
  },
  "carto-hubs": {
    h: "220a95ce",
    events: [
      /*0 assistant*/ { text: "Paso las 28 posiciones de estacionamiento directamente a una consulta en tu conexión de CARTO, agrupadas en hexágonos H3 de resolución 8 (unos 0.7 km² cada uno). Varios vehículos en un mismo hexágono suelen indicar un patio compartido." },
      /*1 tool*/ { summary: "5 celdas con varios vehículos · 25 de 28 vehículos estacionados" },
      /*2 map*/ { title: "Cinco hubs · vehículos estacionados por celda H3",
        summary: "25 de 28 vehículos estacionados están en cinco celdas",
        layerLabel: "H3 res 8 · residentes",
        disclosure: "Dibujado por el asistente a partir de los resultados de consultas CARTO de esta sesión · residentes: Kontur Population (H3 res 8) · instantánea del 1 oct 2026, ~02:08 UTC",
        pins: ["Oeste · 6", "Centro · 5", "Sureste · 5", "Sur · 4", "Norte · 5"] },
      /*3 assistant*/ { text: "**Cinco hubs.** 25 de los 28 vehículos estacionados están en uno de cinco puntos; los otros 3 están estacionados solos. Nombré los hubs según dónde quedan en el mapa.\n" +
        "\n" +
        "Pero esto es una sola instantánea a eso de las 7 pm, así que no puedo asegurar que sean patios. Algunos podrían ser el sitio de un cliente o un estacionamiento compartido. Unas semanas de datos de estacionamiento, o tu lista de bases, lo resolverían.\n" +
        "\n" +
        "Con los hubs listos podemos planear el siguiente. Puedo empezar por lo que hay alrededor de cada hub y a cuántas personas llega cada uno, o ir directo a tus clientes." },
    ],
    choices: [
      { label: "🏙️ ¿Qué hay alrededor de cada hub?",
        say: "¿Qué hay alrededor de cada hub?" },
      { label: "🧾 Planear el próximo hub según mis clientes",
        say: "Adelantémonos: quiero que el próximo hub atienda a mis clientes. ¿Mis propios viajes pueden mostrar dónde están?" },
      { label: "❓ ¿Qué es CARTO?",
        say: "¿Qué es CARTO y qué hace aquí?" },
    ],
  },
  "carto-context": {
    h: "d7f83539",
    events: [
      /*0 assistant*/ { text: "Voy a contar residentes (Kontur Population) más tiendas, restaurantes, turismo y luz nocturna (Spatial Features) dentro de 3 anillos de hexágonos alrededor de cada hub, unos 2.5 km a la redonda." },
      /*1 tool*/ { summary: "5 hubs × residentes, comercio, comida y bebida, turismo, luz nocturna" },
      /*2 map*/ { title: "Qué tipo de lugar es cada hub",
        summary: "Hexágonos más oscuros = más residentes · etiquetas = qué predomina a ~2.5 km de cada hub: viviendas, comercios y restaurantes, o una mezcla",
        layerLabel: "H3 res 8 · residentes",
        disclosure: "Dibujado por el asistente a partir de los resultados de consultas CARTO de esta sesión · residentes: Kontur Population (H3 res 8) · instantánea del 1 oct 2026, ~02:08 UTC",
        pins: ["Oeste · viviendas", "Centro · mixto", "Sureste · mixto", "Sur · comercios", "Norte · viviendas"] },
      /*3 chart*/ { title: "Viviendas en el norte y el oeste, comercio y vida nocturna en el sur · a ~2.5 km de cada hub",
        columns: ["Residentes (k)", "Comercios", "Restaurantes", "Turismo", "Luz nocturna"],
        rows: ["Norte", "Oeste", "Centro", "Sureste", "Sur"],
        note: "Más oscuro = más alto que los otros hubs en esa medida · turismo = lugares turísticos · luz nocturna = índice de brillo satelital" },
      /*4 assistant*/ { text: "**Cada hub está en un tipo de lugar distinto.** **Sur** es el núcleo comercial: 271 comercios y restaurantes por cada 1,000 residentes, además de la mayor actividad turística y luz nocturna. **Norte** y **Oeste** son sobre todo viviendas: ~55k y ~70k residentes cerca, pero solo 5 y 16 comercios y restaurantes por cada 1,000 de ellos. Centro y Sureste son una mezcla.\n\nEso define para qué sirve cada hub: los residenciales, para entregas a domicilio; Sur, para entregas a comercios, restaurantes y hoteles." },
    ],
    choices: [
      { label: "🚗 ¿A quién alcanza cada hub en 15 min?",
        say: "¿A cuántas personas puede llegar cada hub en 15 minutos en auto?" },
    ],
  },
  "carto-reach": {
    h: "a2bb9e7b",
    events: [
      /*0 assistant*/ { text: "Las calles deciden hasta dónde llegas en realidad, así que voy a obtener un área de 15 minutos en auto para cada hub y luego contar a las personas dentro." },
      /*1 tool*/ { summary: "Oeste · área de 15 min en auto (GeoJSON)" },
      /*2 tool*/ { summary: "Centro · área de 15 min en auto (GeoJSON)" },
      /*3 tool*/ { summary: "Sureste · área de 15 min en auto (GeoJSON)" },
      /*4 tool*/ { summary: "Sur · área de 15 min en auto (GeoJSON)" },
      /*5 tool*/ { summary: "Norte · área de 15 min en auto (GeoJSON)" },
      /*6 assistant*/ { text: "Vienen como GeoJSON, así que simplifico un poco los cinco polígonos, los meto en la consulta como geometría y cuento los residentes dentro de cada uno." },
      /*7 tool*/ { summary: "1.65M residentes a 15 min · 80% de 2.07M" },
      /*8 map*/ { title: "Áreas de 15 minutos en auto desde cada hub",
        summary: "1.65M residentes (80%) a 15 min de un hub",
        layerLabel: "H3 res 8 · residentes",
        disclosure: "Dibujado por el asistente a partir de los resultados de consultas CARTO de esta sesión · residentes: Kontur Population (H3 res 8) · áreas de manejo simplificadas · instantánea del 1 oct 2026, ~02:08 UTC",
        pins: ["Oeste", "Centro", "Sureste", "Sur", "Norte"] },
      /*9 chart*/ { title: "Residentes alcanzables en 15 min en auto (miles)",
        bars: ["Centro", "Sureste", "Sur", "Oeste", "Norte"] },
      /*10 assistant*/ { text: "**Unas 1.65M personas viven a menos de 15 minutos en auto de al menos un hub**, aproximadamente el 80% de los 2.07M del área que estoy contando: celdas pobladas dentro de 55 anillos H3 (unos 50 km) del centro de Las Vegas. Centro alcanza a más (680k) y Norte a menos (405k).\n" +
        "\n" +
        "Las cifras por hub suman más de 1.65M porque las áreas de manejo se solapan." },
    ],
    choices: [
      { label: "➕ ¿Dónde ayudaría más un sexto hub?",
        say: "¿Dónde agregaría más alcance un sexto hub?" },
    ],
  },
  "carto-site": {
    h: "e38a3167",
    events: [
      /*0 assistant*/ { text: "Revisar los tiempos de manejo de cada punto posible tomaría cientos de llamadas, así que lo hago en dos pasos. Primero, una preselección rápida por distancia en línea recta: considero sin cobertura un vecindario si está a más de 8 km del hub más cercano, y califico cada punto posible según cuántos residentes sin cobertura viven a menos de 8 km. Luego, una revisión real de tiempo de manejo para el ganador." },
      /*1 tool*/ { summary: "las 5 mejores celdas · 225k residentes sin cobertura a menos de 8 km de la #1" },
      /*2 assistant*/ { text: "Para ver por qué ganan esas cinco, traigo cada celda con su distancia al hub más cercano y su puntaje:" },
      /*3 tool*/ { summary: "2,090 celdas · distancia al hub más cercano + puntaje" },
      /*4 assistant*/ { text: "Las celdas rojas están a más de 8 km de todos los hubs, así que cuentan como sin cobertura. El segundo mapa califica cada punto según cuántos de esos residentes viven a menos de 8 km." },
      /*5 map*/ { title: "Huecos · a más de 8 km del hub más cercano",
        summary: "Rojo = celdas pobladas a más de 8 km en línea recta de todos los hubs · anillos punteados = 8 km alrededor de cada hub",
        layerLabel: "H3 res 8 · sin cobertura (> 8 km)",
        disclosure: "Dibujado por el asistente a partir de los resultados de consultas CARTO de esta sesión · residentes: Kontur Population (H3 res 8) · instantánea del 1 oct 2026, ~02:08 UTC" },
      /*6 map*/ { title: "Puntaje de candidatos · residentes sin cobertura a menos de 8 km",
        summary: "Más oscuro = más residentes sin cobertura a menos de 8 km · los cinco mejores candidatos, en un círculo",
        layerLabel: "H3 res 8 · puntaje de candidato",
        disclosure: "Dibujado por el asistente a partir de los resultados de consultas CARTO de esta sesión · residentes: Kontur Population (H3 res 8) · instantánea del 1 oct 2026, ~02:08 UTC",
        pins: ["Top 5"] },
      /*7 assistant*/ { text: "Los cinco mejores son celdas vecinas a unos 2 km entre sí, y sus puntajes difieren menos de 2%. Así que la respuesta es esta zona de la ciudad, no una celda exacta. Reviso la mejor por tiempo de manejo:" },
      /*8 tool*/ { summary: "Mejor celda · área de 15 min en auto (GeoJSON)" },
      /*9 tool*/ { summary: "+181k residentes con nueva cobertura · cobertura 80% → 88.5%" },
      /*10 map*/ { title: "Sexto hub propuesto · área de 15 minutos en auto",
        summary: "+181k residentes nuevos a 15 min · cobertura → 88.5%",
        layerLabel: "H3 res 8 · residentes",
        disclosure: "Dibujado por el asistente a partir de los resultados de consultas CARTO de esta sesión · residentes: Kontur Population (H3 res 8) · áreas de manejo simplificadas · instantánea del 1 oct 2026, ~02:08 UTC",
        pins: ["Hub 6"] },
      /*11 assistant*/ { text: "**La mejor zona está justo al este de Centro, alrededor de 36.17°N, 115.06°O.** Un hub ahí pondría a **181k personas más** a menos de 15 minutos en auto, llevando la cobertura del 80% al 88.5%.\n" +
        "\n" +
        "Los 225k y los 181k miden cosas distintas. 225k son personas a más de 8 km en línea recta de cualquier hub que viven a menos de 8 km del sitio. 181k son personas dentro de la nueva área de 15 minutos en auto que no están ya dentro de una de las cinco existentes. (Las dos medidas tampoco coinciden hoy: 8 km en línea recta desde un hub cubren el 68%; las áreas de 15 minutos en auto, cerca del 80%.)\n" +
        "\n" +
        "Esa es la respuesta si el nuevo hub debe atender a la mayor cantidad de residentes. Otro objetivo lo mueve: zonas de mayores ingresos, zonas con muchos comercios y restaurantes, o tus propios clientes." },
    ],
    choices: [
      { label: "🗺️ Ponerlo en un mapa que pueda compartir",
        say: "Ponlo en un mapa que pueda compartir." },
      { label: "💰 Ponderarlo por ingresos o comercios",
        say: "¿Y si el nuevo hub debe atender zonas de mayores ingresos, o con muchos comercios y restaurantes, en lugar de solo a la mayor cantidad de personas?" },
      { label: "🧾 Ponderarlo por mis clientes",
        say: "¿Y si el nuevo hub debe atender a mis clientes? ¿Mis propios viajes pueden mostrar dónde están?" },
      { label: "🧐 ¿Qué debería verificar?",
        say: "¿Qué debería verificar antes de actuar con esto?" },
    ],
  },
  "carto-data": {
    h: "6e2ef1e8",
    events: [
      /*0 assistant*/ { text: "Kontur solo cuenta residentes, así que para ingresos o comercios necesito otros datos. Primero reviso qué hay en tu conexión de CARTO." },
      /*1 tool*/ { summary: "sin coincidencias en esta conexión" },
      /*2 assistant*/ { text: "No hay nada suscrito en tu cuenta, pero los datasets públicos de CARTO se pueden consultar directamente, que es como leí los residentes de Kontur. Busco en el catálogo lo que quiero medir." },
      /*3 tool*/ { summary: "5 coincidencias · la mejor: Households By Income Quintiles (Michael Bauer International)" },
      /*4 tool*/ { summary: "licencia: Premium data" },
      /*5 assistant*/ { text: "La mejor coincidencia es un dataset premium con licencia, así que requiere un acuerdo comercial con CARTO. Los comercios y restaurantes son gratis: están en la tabla pública Spatial Features de CARTO." },
    ],
    choices: [
      { label: "💸 ¿Hay datos de ingresos gratis?",
        say: "El premium no me entra en el presupuesto. ¿Hay algo gratis que pueda usar para los ingresos?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Muéstrame otra cosa." },
    ],
  },
  "carto-explore": {
    h: "352caea7",
    events: [
      /*0 assistant*/ { text: "Déjame ver qué te ofrece el lado de CARTO antes de sugerir nada." },
      /*1 tool*/ { summary: "1 conexión · carto_dw (BigQuery)" },
      /*2 tool*/ { summary: "áreas de manejo y rutas activas · quedan 14,991 de 15,000 llamadas del servicio de ubicación" },
      /*3 tool*/ { summary: "151 datasets demográficos públicos para EE. UU." },
      /*4 tool*/ { summary: "172 datasets premium para EE. UU. (todas las categorías)" },
      /*5 assistant*/ { text: "Tienes una conexión de CARTO que puede ejecutar SQL espacial, un servicio de tiempos de manejo con casi toda su cuota anual disponible y un catálogo público de unos 151 datasets demográficos (más los premium, si los compras).\n\nCon Geotab al lado, esa es justo la primera pregunta correcta: **¿dónde debería ir la nueva base?** Son dos pasos:\n1. **Encontrar tus hubs:** dónde está la flota ahora mismo y dónde se juntan los vehículos estacionados.\n2. **Elegir a quién debe atender el nuevo hub:** a la mayor cantidad de residentes a 15 minutos en auto, a zonas de mayores ingresos o con muchos comercios y restaurantes, o a tus propios clientes. Cada objetivo pone el hub en un lugar distinto.\n\nEmpecemos por el paso 1." },
    ],
    choices: [
      { label: "📍 Empezar: ¿dónde está mi flota ahora mismo?",
        say: "Empecemos. ¿Dónde está mi flota ahora mismo?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Muéstrame otra cosa." },
    ],
  },
  "carto-trips": {
    h: "e5fbef1f",
    events: [
      /*0 assistant*/ { text: "Dónde terminan tus propios viajes muestra lo que tus vehículos realmente hacen. Los viajes son de alto volumen, así que primero miro una ventana corta." },
      /*1 tool*/ { summary: "534 viajes en 6 horas · cada uno con su punto de parada" },
      /*2 assistant*/ { text: "**Tus viajes confirman los hubs.** Los 534 puntos de parada caen en 6 lugares: los cinco hubs que encontramos con los vehículos estacionados, más uno. Así que son lugares de trabajo reales.\n\nPero no me dicen quiénes son tus clientes: un punto de parada es un lugar, no una cuenta, y aquí todos terminan en tus propios sitios. Los sitios de clientes guardados como zonas en MyGeotab servirían, pero lo más probable es que las cuentas y sus pedidos estén en tu CRM, así que ahí es lo más rápido empezar." },
    ],
    choices: [
      { label: "🧾 Traer mis clientes desde Salesforce",
        say: "Mis clientes están en Salesforce. ¿Puedes traerlos y usar esos?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Muéstrame otra cosa." },
    ],
  },
  "carto-customers": {
    h: "f2094279",
    events: [
      /*0 assistant*/ { text: "Tus clientes viven en Salesforce, así que traigo la dirección de entrega de cada cuenta y cuántos pedidos hizo en los últimos 90 días." },
      /*1 tool*/ { summary: "12 cuentas · 953 pedidos en 90 días" },
      /*2 system*/ { text: "La llamada a Salesforce y estos clientes son **ilustrativos**: empresas y cantidades de pedidos inventadas, en lugar de tu CRM. La geocodificación y la búsqueda de sitio de abajo sí se ejecutaron de verdad en CARTO." },
      /*3 assistant*/ { text: "Las direcciones son solo texto, así que las convierto en coordenadas en una sola llamada." },
      /*4 tool*/ { summary: "12 de 12 con coincidencia · todas a nivel de calle (confianza 1.0)" },
      /*5 assistant*/ { text: "Ahora la misma búsqueda de sitio con los pedidos como objetivo. Mediré qué tan lejos está cada pedido del hub más cercano, luego probaré cada celda poblada como hub nuevo y me quedaré con la que más acorte esa distancia." },
      /*6 tool*/ { summary: "distancia promedio 5.72 km → 3.16 km con el mejor hub nuevo" },
      /*7 map*/ { title: "Tus cuentas y el hub más cercano",
        summary: "Rojo = cuenta a más de 5 km de su hub más cercano · verde = a menos de 5 km · tamaño del punto = pedidos · guiones grises = viaje al hub más cercano hoy · líneas azul marino = viaje al hub propuesto",
        layerLabel: "Cuentas · distancia al hub más cercano",
        disclosure: "Dibujado por el asistente a partir de los resultados de consultas CARTO de esta sesión · los clientes son ilustrativos · distancias en línea recta",
        pins: ["Henderson · 37% de los pedidos", "Hub propuesto · Green Valley"] },
      /*8 assistant*/ { text: "**Un hub nuevo cerca de Green Valley, en Henderson (36.02°N, 115.08°O), reduce la distancia promedio que recorre un pedido de 5.72 km a 3.16 km, cerca de un 45% menos.** El mapa muestra por qué: tus cuentas de Henderson son el 37% de los pedidos y están a 6 a 10 km del hub más cercano, mientras que los clientes del centro y de Summerlin ya están a unos 2.5 km de uno.\n\nPero aquí es donde ya vendes. Para ver dónde podrías vender más, lo compararía con dónde viven los residentes de mayores ingresos." },
    ],
    choices: [
      { label: "🔍 ¿Dónde podría vender más?",
        say: "Ahí es donde vendo hoy. ¿Dónde podría vender más?" },
      { label: "🧐 ¿Qué debería verificar?",
        say: "¿Qué debería verificar antes de actuar con esto?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Muéstrame otra cosa." },
    ],
  },
  "carto-potential": {
    h: "fa31a188",
    events: [
      /*0 assistant*/ { text: "Los pedidos muestran dónde ya vendes. Para encontrar dónde podrías vender más, estimo los residentes de mayores ingresos de cada hexágono con dos datasets públicos: los residentes de Kontur por la proporción de hogares que ganan $100k o más en ese sector censal (Encuesta sobre la Comunidad Estadounidense, ACS, de la Oficina del Censo). Luego me quedo solo con los que viven a más de 5 km de cualquiera de tus clientes actuales. Ese es tu espacio sin atender. Por último, califico cada hub posible según cuánto de eso queda a menos de 8 km." },
      /*1 tool*/ { summary: "201,147 de 515,898 residentes de mayores ingresos (39%) están a más de 5 km de cualquier cliente" },
      /*2 map*/ { title: "Dónde vendes hoy vs. dónde podrías vender más",
        summary: "Naranja = residentes de mayores ingresos a más de 5 km de cualquier cliente (más oscuro = más) · puntos verdes = clientes (más grande = más pedidos) · azul = hubs · anillos punteados = 8 km alrededor de cada opción de hub",
        layerLabel: "H3 res 8 · espacio sin atender",
        disclosure: "Dibujado por el asistente a partir de los resultados de consultas CARTO de esta sesión · residentes: Kontur Population (H3 res 8) · ingresos: ACS 2015–2019 por sector censal · los clientes son ilustrativos",
        pins: ["Atender · Green Valley", "Crecer · Suroeste"] },
      /*3 chart*/ { title: "Residentes de mayores ingresos sin atender a menos de 8 km del hub",
        bars: ["Opción de los clientes (Henderson)", "Opción del espacio sin atender (suroeste)"] },
      /*4 assistant*/ { text: "**Dos hubs distintos, y ambos sirven.** Green Valley, en Henderson, atiende a los clientes que ya tienes y acorta un 45% el viaje promedio de un pedido. El suroeste del valle (36.03°N, 115.22°O) tiene unas 4 veces más residentes de mayores ingresos sin ningún cliente cerca (43,538 vs 10,987), así que ahí es donde crecerías.\n\nEl 39% de los residentes de mayores ingresos del área vive a más de 5 km de cualquier cuenta, así que hay espacio. Muchas flotas usan el primer hub para atender ahora y el segundo como base para una campaña de ventas." },
    ],
    choices: [
      { label: "🗺️ Ponerlo en un mapa que pueda compartir",
        say: "Ponlo en un mapa que pueda compartir." },
      { label: "🧐 ¿Qué debería verificar?",
        say: "¿Qué debería verificar antes de actuar con esto?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Muéstrame otra cosa." },
    ],
  },
  "carto-objective": {
    h: "d878749d",
    events: [
      /*0 assistant*/ { text: "Corro la misma búsqueda con tres pesos distintos: residentes (como antes), **residentes de mayores ingresos** (un dato demográfico) y **comercios y restaurantes** (un indicador del tránsito diurno)." },
      /*1 tool*/ { summary: "3 objetivos · la mejor celda de cada uno" },
      /*2 tool*/ { summary: "Ganador de mayores ingresos · área de 15 min en auto (GeoJSON)" },
      /*3 map*/ { title: "Tres objetivos, tres sextos hubs distintos",
        summary: "Rojo = celdas pobladas a más de 8 km de todos los hubs · rombos = mejor hub nuevo por objetivo: azul marino = residentes, morado = comercios + restaurantes, naranja = residentes de mayores ingresos",
        layerLabel: "H3 res 8 · mejor celda por objetivo",
        disclosure: "Dibujado por el asistente a partir de los resultados de consultas CARTO de esta sesión · residentes: Kontur Population · ingresos: ACS 2015–2019 por sector censal · comercios: Spatial Features · instantánea del 1 oct 2026, ~02:08 UTC",
        pins: ["Residentes", "Comercios + restaurantes", "Mayores ingresos"] },
      /*4 assistant*/ { text: "**El objetivo cambia la respuesta.** Para residentes sigue siendo justo al este de Centro (36.17°N, 115.06°O). Para residentes de mayores ingresos se mueve al sureste del valle, hacia Henderson (36.02°N, 115.02°O), a unos 17 km, y los comercios y restaurantes caen a unos 3 km de ahí.\n\nUna nota: el ingreso es el promedio de cada sector censal, así que describe la zona y no a las personas que atenderán tus conductores, y dejé fuera raza y etnia a propósito." },
    ],
    choices: [
      { label: "🤔 ¿Entonces cuál debería elegir?",
        say: "¿Entonces cuál debería elegir?" },
      { label: "🗺️ Poner las tres opciones en un mapa que pueda compartir",
        say: "Pon las tres opciones en un mapa que pueda compartir." },
      { label: "🧾 ¿Y mis clientes reales?",
        say: "Todo eso son datos públicos. ¿Y si el hub debe atender a mis clientes reales? ¿Mis propios viajes pueden mostrar dónde están?" },
      { label: "🧐 ¿Qué debería verificar?",
        say: "¿Qué debería verificar antes de actuar con esto?" },
    ],
  },
  "carto-data-free": {
    h: "d42bfceb",
    events: [
      /*0 assistant*/ { text: "Sí. La Encuesta sobre la Comunidad Estadounidense (ACS) de la Oficina del Censo es pública y gratuita, así que uso esa:" },
      /*1 tool*/ { summary: "ACS DP03 Selected Economic Characteristics · sector censal · público" },
      /*2 assistant*/ { text: "Los sectores censales son el nivel más fino. Son polígonos, no hexágonos, así que cada celda toma el sector donde cae. Reviso qué tan bien coinciden:" },
      /*3 tool*/ { summary: "datos 2019: 100% de los residentes con coincidencia en un sector con datos de ingresos" },
      /*4 assistant*/ { text: "Todas las celdas coinciden, ya que las tablas de 2019 usan los mismos límites de sectores que los de tu conexión, y uno por celda los comercios y restaurantes de Spatial Features.\n\nUn consejo para la próxima: busca en el catálogo por lo que quieres medir, revisa la licencia y prueba la unión antes de depender de ella.\n\nAsí que ahora puedo calificar el sexto hub de tres formas: por **residentes** (como antes), por **residentes de mayores ingresos** y por **comercios y restaurantes**." },
    ],
    choices: [
      { label: "⚖️ Comparar residentes, ingresos y comercios",
        say: "Corre la búsqueda del sexto hub de tres formas (residentes, residentes de mayores ingresos, y comercios y restaurantes) y muéstrame dónde cae cada una." },
      { label: "↩︎ Preguntar otra cosa",
        say: "Muéstrame otra cosa." },
    ],
  },
  "carto-objective-pick": {
    h: "a2212f3e",
    events: [
      /*0 assistant*/ { text: "Depende de para qué sea el hub, pero los puntajes ayudan. Elegir por residentes conservaría solo el 64% del mejor puntaje de ingresos y el 60% del mejor puntaje de comercios. La opción por comercios y restaurantes es la que mejor aguanta: conserva el 78% del mejor puntaje de residentes y el 92% del mejor puntaje de ingresos, así que si no te decides, es la más equilibrada, del lado de Henderson junto a la opción por ingresos." },
      /*1 chart*/ { title: "Los residentes de mayores ingresos son los que más a menudo quedan lejos de los hubs actuales · porcentaje a más de 8 km de todos los hubs (%)",
        bars: ["Residentes de mayores ingresos", "Residentes", "Comercios + restaurantes"] },
      /*2 assistant*/ { text: "La brecha apunta en la misma dirección: el 35.9% de los residentes de mayores ingresos vive a más de 8 km de todos los hubs, frente al 32.6% de todos los residentes y el 19.4% de los comercios y restaurantes. Un hub del lado de Henderson cierra la brecha más grande." },
    ],
    choices: [
      { label: "🗺️ Poner las tres opciones en un mapa que pueda compartir",
        say: "Pon las tres opciones en un mapa que pueda compartir." },
      { label: "🧾 ¿Y mis clientes reales?",
        say: "Todo eso son datos públicos. ¿Y si el hub debe atender a mis clientes reales? ¿Mis propios viajes pueden mostrar dónde están?" },
      { label: "🧐 ¿Qué debería verificar?",
        say: "¿Qué debería verificar antes de actuar con esto?" },
      { label: "↩︎ Preguntar otra cosa",
        say: "Muéstrame otra cosa." },
    ],
  },
  "carto-map-goals": {
    h: "641b7614",
    events: [
      /*0 assistant*/ { text: "Pondré las tres opciones en un solo mapa, coloreadas por objetivo, sobre tus cinco hubs y la distancia de cada celda al hub más cercano. Primero lo reviso contra el formato de mapas de CARTO y luego lo guardo en privado en Builder." },
      /*1 tool*/ { summary: "formato de mapa: datasets, capas, estilos" },
      /*2 tool*/ { summary: "paquete válido · 3 datasets · prueba en seco del SQL OK" },
      /*3 tool*/ { summary: "mapa privado de Builder creado" },
      /*4 tool*/ { summary: "mapa interactivo en el chat (solo en hosts con MCP Apps)" },
      /*5 tool*/ { summary: "plantilla de URL del workspace para enlaces de Builder" },
      /*6 system*/ { text: "`view_map` muestra el mapa interactivo en el chat solo en apps compatibles con MCP Apps; en las demás recibes el enlace. El mapa es privado para la cuenta de CARTO que lo creó, así que el simulador no puede mostrarlo." },
      /*7 assistant*/ { text: "Lo guardé como un **mapa privado en Builder**: las tres opciones coloreadas por objetivo (azul marino residentes, naranja residentes de mayores ingresos, morado comercios y restaurantes) sobre tus hubs, con cada celda sombreada según su distancia al hub más cercano. Si no apareció arriba, ábrelo desde el enlace: `https://<your-carto-workspace>/builder/<mapId>`. Compártelo desde ahí cuando estés listo." },
      /*8 endcard*/ { lines: ["Geotab MCP + CARTO MCP", "La misma pregunta, tres objetivos, tres respuestas. El asistente escribió el SQL."] },
    ],
    choices: [
      { label: "🧐 ¿Qué debería verificar?",
        say: "¿Qué debería verificar antes de actuar con esto?" },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "carto-map-sites": {
    h: "fb9b068e",
    events: [
      /*0 assistant*/ { text: "Pondré las dos opciones en un solo mapa: el hub que atiende a tus clientes (Green Valley, Henderson) y el que hace crecer el mercado (el suroeste), con tus hubs, tus cuentas y el espacio sin atender detrás. Primero lo reviso contra el formato de mapas de CARTO y luego lo guardo en privado en Builder." },
      /*1 tool*/ { summary: "formato de mapa: datasets, capas, estilos" },
      /*2 tool*/ { summary: "paquete válido · 4 datasets · prueba en seco del SQL OK" },
      /*3 tool*/ { summary: "mapa privado de Builder creado" },
      /*4 tool*/ { summary: "mapa interactivo en el chat (solo en hosts con MCP Apps)" },
      /*5 tool*/ { summary: "plantilla de URL del workspace para enlaces de Builder" },
      /*6 system*/ { text: "`view_map` muestra el mapa interactivo en el chat solo en apps compatibles con MCP Apps; en las demás recibes el enlace. El mapa es privado para la cuenta de CARTO que lo creó, así que el simulador no puede mostrarlo. La capa de cuentas usa los clientes ilustrativos." },
      /*7 assistant*/ { text: "Lo guardé como un **mapa privado en Builder**: la opción para atender en verde y la opción para crecer en naranja, sobre tus hubs, tus cuentas con tamaño según los pedidos y el espacio sin atender sombreado por residentes de mayores ingresos. Si no apareció arriba, ábrelo desde el enlace: `https://<your-carto-workspace>/builder/<mapId>`. Compártelo desde ahí cuando estés listo." },
      /*8 endcard*/ { lines: ["Geotab MCP + CARTO MCP", "De “¿dónde está mi flota?” a “¿dónde crezco?”. El asistente escribió el SQL."] },
    ],
    choices: [
      { label: "🧐 ¿Qué debería verificar?",
        say: "¿Qué debería verificar antes de actuar con esto?" },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "carto-map": {
    h: "b0ffb4cf",
    events: [
      /*0 assistant*/ { text: "Primero leo el formato de mapas de CARTO en lugar de adivinar nombres de campos, valido el mapa contra él y luego lo guardo en Builder. Lo dejo privado para que tú elijas con quién compartirlo." },
      /*1 tool*/ { summary: "formato de mapa: datasets, capas, estilos" },
      /*2 tool*/ { summary: "paquete válido · 3 datasets · prueba en seco del SQL OK" },
      /*3 tool*/ { summary: "mapa privado de Builder creado" },
      /*4 tool*/ { summary: "mapa interactivo en el chat (solo en hosts con MCP Apps)" },
      /*5 tool*/ { summary: "plantilla de URL del workspace para enlaces de Builder" },
      /*6 system*/ { text: "`view_map` muestra el mapa interactivo en el chat solo en apps compatibles con MCP Apps; en las demás recibes el enlace. El mapa es privado para la cuenta de CARTO que lo creó, así que el simulador no puede mostrarlo." },
      /*7 assistant*/ { text: "Lo guardé como un **mapa privado en Builder**: los vehículos (azul en marcha, rojo estacionados), los cinco hubs más el sexto sitio propuesto, y la distancia al hub más cercano. Si no apareció arriba, ábrelo desde el enlace: `https://<your-carto-workspace>/builder/<mapId>`. Compártelo desde ahí cuando estés listo.\n" +
        "\n" +
        "El siguiente paso es agregar las áreas de tiempo de manejo: las guardaría en una tabla con `execute_query` y apuntaría el mapa a esa tabla." },
      /*8 endcard*/ { lines: ["Geotab MCP + CARTO MCP", "Preguntas en lenguaje natural, un mapa para compartir. El asistente escribió el SQL."] },
    ],
    choices: [
      { label: "🧐 ¿Qué debería verificar?",
        say: "¿Qué debería verificar antes de actuar con esto?" },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  "carto-caveats": {
    h: "aef11d5e",
    events: [
      /*0 assistant*/ { text: "Algunas cosas, antes de que alguien actúe con esto:\n" +
        "- **Los hubs son inferidos** a partir de una sola instantánea nocturna, no de tu lista de bases.\n" +
        "- **Cada opción es una zona, no una dirección.** Las celdas vecinas tienen casi el mismo puntaje, y la zonificación, los patios disponibles y la renta todavía hay que revisarlos.\n" +
        "- **La mayoría de las distancias son en línea recta.** Solo unos pocos puntos pasaron por una revisión de tiempo de manejo, así que revisa los tiempos de manejo de tu lista corta antes de decidir.\n" +
        "- **Los residentes no son demanda.** Residentes, ingresos y comercios describen la zona; tus propios clientes y pedidos son un mejor objetivo cuando los tienes.\n" +
        "- **El ingreso, donde se usó, es un promedio por sector censal.** Describe el vecindario, no a las personas que atenderán tus conductores.\n" +
        "- **Los hexágonos se cuentan por su centro**, así que los bordes son aproximados.\n" +
        "- **Los tiempos de manejo suponen un auto y una sola hora del día.** El tráfico cambia según la hora, así que vuelve a correrlos para tu hora de más actividad." },
    ],
    choices: [
      { label: "↩︎ Volver a donde estábamos",
        say: "Gracias. Sigamos donde lo dejamos." },
      { label: "⚡ Probar otro",
        say: "Muéstrame otra cosa." },
      { label: "↻ Reiniciar" },
    ],
  },
  },
};

// ---------------------------------------------------------------------------
// Altitude: unlisted, standalone API walkthrough (window.ALTITUDE_CONVERSATIONS).
// Same positional rules as above. Tool names, args, results, inline code,
// link targets and <example-segment-id> stay English.
//
// Every number-bearing string is built by window.ALTITUDE_ES_TEXT(dec) from
// SAMPLE_DATA.altitude, so the numbers can't drift from the English. es-419
// calls it with "." and es-ES (sparse layer) with "," for Spain's decimals.
window.ALTITUDE_ES_TEXT = function (dec) {
  var Ad = window.SAMPLE_DATA.altitude, N = Ad.noaa, X = N.example, R = Ad.datedResponseExcerpt;
  function f2(x) { return Number(x).toFixed(2).replace(".", dec); }
  function f1(x) { return (Math.round(x * 10 + 1e-6) / 10).toFixed(1).replace(".", dec); }
  function num(x) { return String(x).replace(".", dec); }
  function mm(x) { return Number(x).toFixed(1).replace(".", dec) + " mm"; }
  function signed(x) { return (x < 0 ? "−" : "+") + f2(Math.abs(x)); }
  function bin(h) { return Ad.hourlyBins.filter(function (b) { return b.hour === h; })[0]; }
  function date(iso, year) {
    return new Date(iso + "T12:00:00Z").toLocaleDateString("es", { day: "numeric", month: "long", year: year ? "numeric" : undefined, timeZone: "UTC" });
  }
  var slow = bin(Ad.slowestHour), busy = bin(Ad.busiestHour), pm = bin("16:00–17:00");
  var rest = Ad.hourlyBins.slice(3);
  var crossMin = Math.min.apply(Math, rest.map(function (b) { return b.crossing; }));
  var crossMax = Math.max.apply(Math, rest.map(function (b) { return b.crossing; }));
  var speedMin = Math.min.apply(Math, rest.map(function (b) { return b.speed; }));
  var speedMax = Math.max.apply(Math, rest.map(function (b) { return b.speed; }));
  var fastest = Ad.hourlyBins.reduce(function (best, b) { return b.speed > best.speed ? b : best; });
  var pct = Math.round((busy.passes / slow.passes - 1) * 100);
  var range = date(Ad.dateFrom) + " al " + date(Ad.dateTo, true);
  var excl = date(Ad.excludedDates[0].date);
  var len = num(Ad.lengthMiles);
  return {
    introBody: "Sigue una pregunta sobre un tramo de " + len + " millas de la " + Ad.road + " en dirección noreste, en San Francisco. Combinamos seis semanas de invierno de datos históricos agregados de tráfico de la API de Geotab Altitude (del " + range + ") con registros horarios de precipitación de la NOAA en el Aeropuerto Internacional de San Francisco (SFO).",
    locate: "Acerquémonos a un **tramo de " + len + " millas de la " + Ad.road + " en dirección noreste** (" + Ad.roadName + ") cerca de Ocean Avenue en San Francisco, rumbo al centro. Fijar tanto el tramo corto como un solo sentido importa: el tráfico de entrada tiene hora pico por la mañana, el de salida por la tarde, y mezclarlos oculta el patrón.",
    mapSummary: "Punto de referencia aproximado para un tramo de autopista de " + len + " millas en dirección noreste; no es geometría medida del tramo ni posiciones de vehículos en vivo.",
    hours: "La lluvia no es lo único que frena este tramo: también lo hace el trayecto de la mañana. Para ver ese patrón cotidiano por sí solo, en lugar de pedir un \"día típico\" ya promediado, solicitamos **observaciones horarias con fecha** para días hábiles (lunes a viernes) del **" + range + "**, excluyendo el **" + excl + " (Día de Martin Luther King Jr.)**: eso da **" + Ad.weekdays + " días hábiles** y **" + Ad.datedRows + " horas diurnas** (de 7 a. m. a 7 p. m., hora del Pacífico en invierno).",
    hourFields: [
      { label: "Tramo y sentido", value: Ad.road + " cerca de Ocean Ave · dirección noreste (NE)" },
      { label: "Longitud del tramo", value: num(R.corridorLength) + " millas" },
      { label: "Pasadas muestreadas", value: String(R.observedCount) },
      { label: "Velocidad media de recorrido", value: f2(R.travelSpeedAvg) + " mph" },
      { label: "Tiempo medio de cruce", value: f2(R.travelTimeAvg) + " segundos" },
      { label: "Cruce p50 / p85 de la hora", value: f2(R.p50) + " s / " + f2(R.p85) + " s" },
    ],
    hookText: "Fíjate bien en esa lectura del viernes a las 8 a. m.: el tráfico avanzaba a **" + f2(R.travelSpeedAvg) + " mph** (menos de " + Math.ceil(R.travelTimeAvg) + " segundos para cruzar). Si juzgaras la hora pico por una sola mañana de viernes, pensarías que a las 8 a. m. todo fluye. Agrupemos los **" + Ad.weekdays + " días hábiles** por hora del reloj para ver qué pasa en realidad.",
    contrast: "**No: la hora más lenta y la hora con más pasadas muestreadas no son la misma.**\n\nEn " + Ad.weekdays + " días hábiles de invierno, de **8 a 9 a. m.** hubo las velocidades más bajas (**" + f2(slow.speed) + " mph**) y los cruces más largos (**" + f2(slow.crossing) + " s** en promedio; **" + f2(slow.p85) + " s** en el extremo lento). Una hora después, de **9 a 10 a. m.** se registraron **" + pct + " % más pasadas muestreadas** (**" + f2(busy.passes) + "** frente a **" + f2(slow.passes) + "** por hora de día hábil), y aun así el tráfico volvió a **" + f2(busy.speed) + " mph** (**" + f2(busy.crossing) + " s**).",
    contrastAria: "Tiempo de cruce en segundos. Tiempo medio de cruce: 08:00–09:00 " + f2(slow.crossing) + ", 09:00–10:00 " + f2(busy.crossing) + ". Cruce p85 horario promedio: 08:00–09:00 " + f2(slow.p85) + ", 09:00–10:00 " + f2(busy.p85) + ".",
    contrastNote: "Eje de segundos compartido en " + Ad.weekdays + " días hábiles (del " + range + ", sin el " + excl + "). El p85 muestra el 15 % más lento de los cruces dentro de cada hora, promediado en " + Ad.weekdays + " fechas; no es un percentil combinado. Datos históricos agregados de tráfico: Geotab Altitude.",
    contrastBars: ["08:00–09:00 (" + f2(slow.speed) + " mph)", "09:00–10:00 (" + f2(busy.speed) + " mph)"],
    whyText: "¿Cómo puede una hora con *menos* pasadas muestreadas avanzar mucho más lento? Dos razones comunes: la congestión severa limita cuántos vehículos logran pasar un cuello de botella en una hora, y la mezcla de flotas comerciales en la muestra de Altitude suele alcanzar su pico justo después del atasco de las 8 a. m. Fíjate también en cómo el p85 del extremo lento sube a **" + Math.round(slow.p85) + " segundos** a las 8 a. m.: las mañanas muy congestionadas elevan el tiempo medio de cruce muy por encima de ese viernes fluido que acabamos de ver.",
    profile: "Al ampliar la vista a las " + Ad.daytimeHours + " horas diurnas (" + Ad.datedRows + " filas de días hábiles, " + Ad.weekdays + " por franja) se ve lo marcado que es ese embudo de las 8 a. m. A partir de las 10 a. m., los tiempos de cruce se estabilizan en **" + f1(crossMin) + "–" + f1(crossMax) + " segundos** (~" + Math.round(speedMin) + "–" + Math.round(speedMax) + " mph) el resto del día, incluso durante un segundo repunte de pasadas muestreadas de **4 a 5 p. m.** (**" + f2(pm.passes) + " pasadas**, **" + f2(pm.speed) + " mph**).",
    profileCrossNote: "Mismo peso para cada uno de los " + Ad.weekdays + " días hábiles por hora (hora del Pacífico en invierno). Las velocidades medias van de " + f2(slow.speed) + " mph (08:00) a " + f2(fastest.speed) + " mph (" + fastest.hour.slice(0, 5) + ").",
    weather: "Para comparar la lluvia con el tráfico en este mismo tramo de " + len + " millas de la " + Ad.road + ", combinamos dos fuentes. Geotab Altitude aporta tráfico horario con fecha de **todos los días de la semana** (hábiles y fines de semana, del " + range + "; " + N.eligibleTrafficHours + " horas diurnas con al menos " + N.minPasses + " pasadas muestreadas). Las **observaciones meteorológicas de la NOAA en el Aeropuerto Internacional de San Francisco (SFO)**, a unas **" + num(N.distanceMiles) + " millas al sur**, nos dicen cuáles de esas horas tuvieron lluvia.\n\nCada hora en que SFO registró al menos **" + mm(N.thresholdMm) + "** de precipitación se empareja con la hora seca más cercana del **mismo día de la semana y la misma hora** dentro de " + N.maxDaysApart + " días, exigiendo **" + mm(0) + " (no traza)** en esa hora y en las dos anteriores, y excluyendo el " + excl + " (Día de Martin Luther King Jr.) como control seco. Comparar casos equivalentes evita que la hora pico de la mañana pase por un efecto de la lluvia.",
    timelineAria: "Un par de ejemplo. Ambas filas comparan " + X.interval + " en viernes: SFO registró " + mm(X.wet.mm) + " el " + X.wet.date + " y " + mm(X.dry.mm) + " el " + X.dry.date + ". Las casillas secas anteriores son verificaciones, no horas de tráfico comparadas.",
    timelineSummary: "Ambas filas comparan " + X.interval + " PST en viernes. SFO registró " + mm(X.wet.mm) + " el 31 de enero (" + f2(X.wet.speed) + " mph, " + f2(X.wet.crossing) + " s, " + X.wet.passes + " pasadas) frente a " + mm(X.dry.mm) + " el 24 de enero (" + f2(X.dry.speed) + " mph, " + f2(X.dry.crossing) + " s, " + X.dry.passes + " pasadas). Las dos casillas anteriores del 24 de enero solo confirman que el día seco no venía de una lluvia que se estaba secando.",
    wetLabel: "Precipitación en SFO (" + mm(X.wet.mm) + ")",
    dryLabel: "Control seco emparejado (" + mm(X.dry.mm) + ")",
    timelineNote: "Este único par muestra precipitación ligera (" + mm(X.wet.mm) + ") para ilustrar cómo funciona el emparejamiento; no es el promedio de " + N.pairs + " pares. Los reportes de SFO llegan a las HH:56 UTC, se convierten a la hora del Pacífico en invierno y se alinean con el final de la hora. La estación está a ~" + num(N.distanceMiles) + " millas de la " + Ad.road + "; la alineación en PST invernal tiene respaldo empírico, mientras que el comportamiento con horario de verano (DST) no está verificado.",
    result: "**Las horas con lluvia en SFO fueron notablemente más lentas en este tramo.**\n\nEn **" + N.pairs + " pares de horas emparejadas** (que abarcan **" + N.wetDates + " fechas con lluvia** y **" + N.clusters + " episodios de precipitación**, incluidas horas de tormenta más intensas en febrero), la " + Ad.road + " en dirección noreste promedió **" + f2(Math.abs(N.diff.speed)) + " mph menos** y tardó **" + f2(N.diff.crossing) + " segundos más** en cruzarse cuando SFO registró ≥ " + mm(N.thresholdMm) + " de precipitación. El tiempo de cruce del extremo lento (p85 horario promedio) se alargó **" + f2(N.diff.p85) + " segundos**, casi un 50 % más.",
    resultTitle: "Tiempo de cruce en la " + Ad.road + " · " + N.pairs + " pares emparejados (segundos)",
    resultAria: "Tiempo de cruce en segundos en " + N.pairs + " pares emparejados. Tiempo medio de cruce: seco comparable " + f2(N.dry.crossing) + ", precipitación en SFO " + f2(N.wet.crossing) + ". Cruce p85 horario promedio: seco comparable " + f2(N.dry.p85) + ", precipitación en SFO " + f2(N.wet.p85) + ".",
    resultSeries: ["Seco comparable", "Precipitación en SFO (≥" + mm(N.thresholdMm) + ")"],
    resultNote: "Mismo peso para cada uno de los " + N.pairs + " pares emparejados (" + N.wetDates + " fechas con lluvia, " + N.clusters + " episodios). El p85 horario promedio es un promedio de los p85 horarios con fecha, no un percentil combinado.",
    speedNote: "Solo descriptivo: no prueba que la precipitación causara la desaceleración. SFO está a ~" + num(N.distanceMiles) + " millas (una estación de referencia, no condiciones medidas en la " + Ad.road + "). Al desplazar la alineación del reloj ±1 h, las velocidades siguen siendo más bajas (" + N.sensitivity.map(function (x) { return signed(x.speed); }).join(" / ") + " mph). Observaciones de estación: NOAA NCEI Global Hourly / ISD (SFO " + N.stationLabel + "); filtradas, alineadas y emparejadas para esta reproducción. No implica respaldo de la NOAA.",
    scope: "Mantén claro el alcance: **" + N.pairs + " pares en " + N.wetDates + " fechas con lluvia** muestran una asociación invernal clara, no una prueba de que la lluvia por sí sola causara cada desaceleración; además, las mediciones de un aeropuerto a " + num(N.distanceMiles) + " millas pueden diferir del pavimento exacto de la autopista.",
    shows: "En este tramo de " + len + " millas de la " + Ad.road + " en dirección noreste (del " + range + "), " + N.pairs + " pares de horas emparejadas promediaron " + f2(Math.abs(N.diff.speed)) + " mph menos y " + f2(N.diff.crossing) + " s más de cruce cuando SFO registró precipitación. En " + Ad.weekdays + " días hábiles, de 8 a 9 a. m. hubo los cruces más largos (" + f2(slow.crossing) + " s; p85 " + f2(slow.p85) + " s), mientras que de 9 a 10 a. m. hubo más pasadas muestreadas (" + f2(busy.passes) + ") y velocidades más altas (" + f2(busy.speed) + " mph).",
  };
};
window.SIM_I18N["es-419"].altitude = { ui: {}, nodes: {} };
window.SIM_I18N["es-419"].altitude.ui = {
  "meta.title": "Altitude — Recorrido de la API",
  "hdr.sub": "Recorrido grabado de la API · no en vivo",
  "hdr.connect": "Guía de la API de Altitude",
  "conn.off": "Ejemplo grabado · sin conexión",
  "conn.geotab": "Pasos de API grabados · sin conexión",
  "empty.kicker": "Recorrido grabado de Altitude",
  "empty.title": "Explora una pregunta sobre tráfico agregado.",
  "empty.body": "Elige prompts para reproducir resultados históricos agregados con solicitudes documentadas de la API.",
  "footer.note": "<strong>Recorrido grabado de la API.</strong> Datos históricos agregados de tráfico: Geotab Altitude. Observaciones de estación: NOAA NCEI Global Hourly / ISD (no implica respaldo). Mapa base © colaboradores de OpenStreetMap (ODbL). Sin conexión en vivo a la API ni credenciales. Esta lección independiente de API no es un conector MCP.",
  "tool.calling": "Mostrando {name}…",
  "tool.aria": "Paso de API grabado {name}: mostrar la solicitud y la respuesta de ejemplo",
  "tool.hint": "Estos son <strong>ejemplos de API grabados</strong>, no llamadas en vivo. Expande una tarjeta para revisar la estructura documentada de la solicitud y los campos seleccionados de la respuesta. Los trabajos reales requieren acceso autorizado a la API, sondeo y paginación.",
  "settings.playbackBody": "Elige qué tan rápido se reproduce la conversación de API grabada.",
  "speed.realisticCopy": "Reproducción grabada más lenta, no una garantía de latencia. Haz clic en la transcripción para adelantar.",
  "endcard.foot": "Flujo de trabajo grabado con datos agregados · no es una conexión en vivo",
  "endcard.cta": "Lee la guía de la API de Altitude →",
};
var altitudeEsT = window.ALTITUDE_ES_TEXT(".");
var altitudeEsAd = window.SAMPLE_DATA.altitude;
window.SIM_I18N["es-419"].altitude.nodes = {
  "altitude": {
    h: "34546bea",
    events: [
      /*0 intro*/ { kicker: "Geotab Altitude · recorrido grabado de la API",
        title: "¿La lluvia frena una autopista de San Francisco?",
        body: altitudeEsT.introBody,
        points: [
          "**Ve dos API en acción.** Las tarjetas desplegables muestran cada solicitud a Altitude y a la NOAA, además de los campos seleccionados de la respuesta detrás de cada resultado.",
          "**Compara pares justos.** Cada hora con lluvia se empareja con una hora seca del mismo día de la semana y a la misma hora, para que la hora pico de la mañana no pase por un efecto de la lluvia.",
          "**Luego profundiza.** Mira cuánto frena este tramo el trayecto diario por sí solo y lo que los datos no pueden probar.",
        ],
        note: "Grabado: sin llamadas en vivo a la API, cuentas conectadas ni credenciales. Esta lección independiente de API no es un conector MCP.",
        invite: "Haz la primera pregunta abajo para empezar." },
    ],
    choices: [
      { label: "¿La lluvia frena la I-280?",
        say: "¿La lluvia frena este tramo de la I-280 en dirección noreste? Compara las horas con lluvia con las horas secas." },
    ],
  },
  "altitude-locate": {
    h: "efe78e9f",
    events: [
      /*0 assistant*/ { text: altitudeEsT.locate },
      /*1 map*/ { title: "Ubicación esquemática · I-280 en dirección noreste cerca de Ocean Avenue",
        layerLabel: "Ubicación aproximada · norte ↑",
        pins: ["I-280 NE · cerca de Ocean Ave"],
        summary: altitudeEsT.mapSummary,
        disclosure: "Mapa base público: © colaboradores de OpenStreetMap · ODbL · openstreetmap.org/copyright. Ilustración estática, no un mapa en vivo." },
      /*2 tool*/ { summary: "Ejemplo grabado · trabajo aceptado" },
      /*3 tool*/ { summary: "Ejemplo grabado · el sondeo llega a DONE" },
      /*4 tool*/ { summary: "Ejemplo grabado · búsqueda del tramo (campos seleccionados)" },
      /*5 assistant*/ { text: "Altitude convierte la ubicación en un tramo de vía con sentido. Pedir la dirección +1 sigue la orientación noreste de ese tramo. Ahora busquemos las horas en que llovió y obtengamos el tráfico de esas mismas horas." },
    ],
    choices: [{ label: "Buscar las horas con lluvia",
      say: "Busca las horas en que llovió en SFO y compáralas con horas secas en este tramo." }],
  },
  "altitude-hours": {
    h: "2f0449f9",
    events: [
      /*0 assistant*/ { text: altitudeEsT.hours },
      /*1 tool*/ { summary: "Ejemplo grabado · trabajo aceptado" },
      /*2 tool*/ { summary: "Ejemplo grabado · el sondeo llega a DONE" },
      /*3 tool*/ { summary: "Ejemplo grabado · una fila horaria con fecha (campos seleccionados)" },
      /*4 hour-card*/ { kicker: "Una hora de día hábil con fecha · campos seleccionados",
        title: "Viernes 31 de enero de 2025 · 08:00–09:00 PST",
        ariaLabel: "Una hora de día hábil con fecha en la I-280 cerca de Ocean Ave, dirección noreste",
        fields: altitudeEsT.hourFields,
        note: "Es una sola mañana de viernes, no el promedio de " + altitudeEsAd.weekdays + " días hábiles. Las pasadas muestreadas no son el tráfico total de la vía ni vehículos únicos." },
      /*5 assistant*/ { text: altitudeEsT.hookText },
    ],
    choices: [{ label: "Agrupar los " + altitudeEsAd.weekdays + " días hábiles por hora" }],
  },
  "altitude-contrast": {
    h: "4ee5310c",
    events: [
      /*0 assistant*/ { text: altitudeEsT.contrast },
      /*1 dotplot*/ { title: "Tiempo de cruce · 08:00–09:00 frente a 09:00–10:00 (segundos)",
        ariaLabel: altitudeEsT.contrastAria,
        series: ["08:00–09:00 (la más lenta)", "09:00–10:00 (la más muestreada)"],
        unit: "segundos",
        items: ["Tiempo medio de cruce", "Cruce p85 horario promedio"],
        note: altitudeEsT.contrastNote },
      /*2 chart*/ { title: "Pasadas muestreadas medias por hora de día hábil (pasadas)",
        bars: altitudeEsT.contrastBars,
        note: "Las pasadas muestreadas van en su propio eje, separado del tiempo de cruce. Reflejan los vehículos observados por Altitude, no el tráfico total de la vía ni vehículos únicos." },
      /*3 assistant*/ { text: altitudeEsT.whyText },
    ],
    choices: [
      { label: "Ver las 12 horas diurnas (7 a. m. a 7 p. m.)" },
      { label: "¿Qué podemos concluir y qué no?" },
    ],
  },
  "altitude-profile": {
    h: "927df0d5",
    events: [
      /*0 assistant*/ { text: altitudeEsT.profile },
      /*1 chart*/ { title: "Tiempo medio de cruce por hora de día hábil (segundos)",
        note: altitudeEsT.profileCrossNote },
      /*2 chart*/ { title: "Pasadas muestreadas medias por hora de día hábil (pasadas)",
        note: "Pasadas muestreadas ≠ tráfico total ni vehículos únicos. Las filas nulas se excluyen, nunca se cuentan como cero (las " + altitudeEsAd.daytimeHours + " franjas diurnas de días hábiles tuvieron " + altitudeEsAd.weekdays + "/" + altitudeEsAd.weekdays + " filas utilizables)." },
    ],
    choices: [
      { label: "¿Qué podemos concluir y qué no?" },
    ],
  },
  "altitude-weather": {
    h: "7c442e08",
    events: [
      /*0 assistant*/ { text: altitudeEsT.weather },
      /*1 tool*/ { summary: "Extracto grabado de NOAA/SFO · 24 de enero frente a 31 de enero, " + altitudeEsAd.noaa.example.interval + " PST" },
      /*2 tool*/ { summary: "Ejemplo grabado · trabajo aceptado" },
      /*3 tool*/ { summary: "Ejemplo grabado · el sondeo llega a DONE" },
      /*4 tool*/ { summary: "Ejemplo grabado · la hora húmeda de ejemplo como fila con fecha (campos seleccionados)" },
      /*5 timeline*/ { title: "La misma hora del viernes, con una semana de diferencia (un par de ejemplo)",
        ariaLabel: altitudeEsT.timelineAria,
        summary: altitudeEsT.timelineSummary,
        wetLabel: altitudeEsT.wetLabel, dryLabel: altitudeEsT.dryLabel,
        matchedLabel: "Hora emparejada", guardLabel: "Verificación seca previa", notUsedLabel: "No comparada", endsLabel: "termina",
        note: altitudeEsT.timelineNote },
    ],
    choices: [{ label: "Comparar los " + altitudeEsAd.noaa.pairs + " pares emparejados" }],
  },
  "altitude-weather-result": {
    h: "43b4faba",
    events: [
      /*0 assistant*/ { text: altitudeEsT.result },
      /*1 dotplot*/ { title: altitudeEsT.resultTitle,
        ariaLabel: altitudeEsT.resultAria,
        series: altitudeEsT.resultSeries,
        unit: "segundos",
        items: ["Tiempo medio de cruce", "Cruce p85 horario promedio"],
        note: altitudeEsT.resultNote },
      /*2 chart*/ { title: "Velocidad media horaria · " + altitudeEsAd.noaa.pairs + " pares emparejados (mph)",
        bars: ["Seco comparable", "Precipitación en SFO"],
        note: altitudeEsT.speedNote },
      /*3 assistant*/ { text: altitudeEsT.scope },
    ],
    choices: [
      { label: "¿Qué más frena este tramo? Mira la hora pico diaria" },
      { label: "¿Qué debo tener en cuenta antes de actuar?" },
    ],
  },
  "altitude-limits": {
    h: "1864a0ef",
    events: [
      /*0 assistant*/ { text: "Antes de extender este método a otro corredor u otra temporada, separa lo que los números realmente respaldan de lo que dejan abierto." },
      /*1 hour-card*/ { kicker: "Límites", title: "Lo que establece este recorrido",
        ariaLabel: "Resumen de lo que muestra el recorrido, lo que no prueba y lo que conviene verificar después",
        fields: [
          { label: "Lo que muestra", value: altitudeEsT.shows },
          { label: "Lo que no prueba", value: "Tráfico total de la vía o vehículos únicos, patrones en el sentido opuesto o en toda la ciudad, causalidad por la lluvia, condiciones del pavimento en la I-280, porcentajes de exceso del límite de velocidad, ni resultados de seguridad en entregas o eventos bruscos." },
          { label: "Qué verificar después", value: "La zona horaria oficial de la API de Altitude y su comportamiento con el horario de verano (DST) antes de abarcar cambios de hora, la geometría direccional exacta de cualquier tramo nuevo y observaciones meteorológicas más cercanas al estudiar tormentas localizadas." },
        ],
        note: "Datos históricos agregados de tráfico: Geotab Altitude. Observaciones de estación: NOAA NCEI Global Hourly / ISD (SFO, no implica respaldo). Mapa base: © colaboradores de OpenStreetMap (ODbL). Los datos agregados nunca identifican conductores individuales ni viajes vinculados." },
    ],
    choices: [{ label: "¿Cómo puedo probar esto en mis propias vías?" }],
  },
  "altitude-next": {
    h: "759b0e2b",
    events: [
      /*0 assistant*/ { text: "Buenas preguntas siguientes para ejecutar con tu propio acceso autorizado a Altitude: compara el **sentido opuesto, hacia el suroeste**, en la I-280 (donde el viaje de la tarde alcanza su pico), prueba una ventana más amplia de varios meses después de confirmar el manejo del horario de verano, o compara dos corredores paralelos con el mismo flujo direccional.\n\nPara ejecutar trabajos en vivo sobre tu propia geografía autorizada, sigue la [guía de configuración de la API de Altitude](https://altitudehelp.geotab.com/api-guide/getting-started/before-you-begin#Getting-Altitude-Credentials). Guarda tu clave de API en un backend protegido o almacén de secretos; nunca pegues credenciales en un chat. Este simulador no conecta una cuenta." },
    ],
    choices: [{ label: "Reiniciar este recorrido de Altitude" }],
  },
};
