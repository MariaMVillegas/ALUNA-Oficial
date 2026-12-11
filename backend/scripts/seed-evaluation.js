import { mkdir, readFile, writeFile, chmod } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import jpeg from "jpeg-js";
import { hashPassword, verifyPassword } from "../src/infrastructure/security.js";

const privateDirectory = resolve(".private-data");
const credentialsPath = resolve(privateDirectory, "evaluation-credentials.csv");
const userIdPrefix = "60000000-0000-4000-8000-";
const demoUsers = new Map([
  ["10000000-0000-4000-8000-000000000001", { name: "Administrador ALUNA", email: "admin@aluna.test", role: "admin", phone: "", career: "", specialty: "", license: "" }],
  ["10000000-0000-4000-8000-000000000002", { name: "Profesional Demo 1", email: "profesional1@aluna.test", role: "professional", phone: "", career: "", specialty: "Psicología educativa", license: "" }],
  ["10000000-0000-4000-8000-000000000003", { name: "Profesional Demo 2", email: "profesional2@aluna.test", role: "professional", phone: "", career: "", specialty: "Orientación psicológica", license: "" }],
  ["10000000-0000-4000-8000-000000000004", { name: "Estudiante Demo 1", email: "estudiante1@aluna.test", role: "student", phone: "", career: "Ingeniería Informática", specialty: "", license: "" }],
  ["10000000-0000-4000-8000-000000000005", { name: "Estudiante Demo 2", email: "estudiante2@aluna.test", role: "student", phone: "", career: "Ingeniería Informática", specialty: "", license: "" }],
]);
const prefixes = {
  slots: "61000000-0000-4000-8000-",
  appointments: "62000000-0000-4000-8000-",
  moods: "63000000-0000-4000-8000-",
  activities: "64000000-0000-4000-8000-",
  questionnaire_versions: "65000000-0000-4000-8000-",
  questionnaires: "66000000-0000-4000-8000-",
  questionnaire_assignments: "67000000-0000-4000-8000-",
  questionnaire_consents: "68000000-0000-4000-8000-",
  questionnaire_reviews: "69000000-0000-4000-8000-",
  content: "6a000000-0000-4000-8000-",
  posts: "6b000000-0000-4000-8000-",
  comments: "6c000000-0000-4000-8000-",
  notifications: "6d000000-0000-4000-8000-",
  session_notes: "6e000000-0000-4000-8000-",
};

const firstNames = [
  "Camila", "Valeria", "Mateo", "Luciana", "Thiago", "Alessia", "Sebastian",
  "Mariana", "Diego", "Daniela", "Nicolas", "Ximena", "Joaquin", "Fernanda",
  "Gabriel", "Renata", "Adrian", "Brenda", "Alonso", "Fiorella", "Leonardo",
  "Milagros", "Rodrigo", "Andrea", "Santiago", "Paola", "Emilio", "Rocio",
  "Martin", "Ariana", "Cristian", "Tatiana", "Enzo", "Micaela", "Fabian",
  "Yessica", "Alvaro", "Jimena", "Bruno", "Cecilia", "Marco", "Noelia",
  "Esteban", "Patricia", "Dario", "Elena", "Franco", "Gabriela", "Hugo",
  "Irene", "Javier", "Karen", "Luis", "Nadia", "Oscar", "Pilar", "Raul",
  "Silvia", "Tomas", "Ursula", "Victor", "Wendy", "Yuri", "Zarela",
];
const surnames = [
  "Salazar", "Paredes", "Quispe", "Huaman", "Mendoza", "Caceres", "Rojas",
  "Vargas", "Flores", "Castillo", "Chavez", "Medina", "Valdivia", "Sanchez",
  "Torres", "Espinoza", "Navarro", "Aguilar", "Carrasco", "Guzman", "Reyes",
  "Cruz", "Vega", "Campos", "Ramos", "Herrera", "Fernandez", "Palomino",
  "Condori", "Zevallos", "Lopez", "Romero", "Tapia", "Poma", "Soto",
  "Benavides", "Delgado", "Arias", "Cornejo", "Mamani", "Cisneros", "León",
  "Ibarra", "Nuñez", "Villanueva", "Montoya", "Acosta", "Prado", "Bustamante",
  "Sifuentes", "Saavedra", "Luna", "Ponce", "Mejia", "Ortiz", "Dávila",
  "Barrientos", "Salinas", "Valle", "Alarcon", "Gamarra", "Peña", "Ochoa",
  "Pacheco", "Córdova", "Escalante", "Acuña", "Aguirre", "Cárdenas", "Lazo",
  "Montalvo", "Vílchez", "Cabrera", "Bravo", "Robles", "Cueva", "Sarmiento",
  "Zapata", "Tello", "Calle", "Bellido", "Ricalde", "Córdova", "Becerra",
  "Ugarte", "Del Carpio", "Málaga", "Carhuancho", "Lévano", "Huayta",
  "Guevara", "Pareja", "Rivera", "Córdova", "Linares", "Salcedo", "Matos",
  "Loayza", "Córdova", "Yupanqui",
];
const careers = [
  "Psicología", "Medicina Humana", "Enfermería", "Ingeniería de Sistemas",
  "Ingeniería Civil", "Ingeniería Ambiental", "Administración", "Contabilidad",
  "Derecho", "Educación Inicial", "Educación Primaria", "Educación Secundaria",
  "Comunicación", "Arquitectura", "Nutrición", "Obstetricia", "Trabajo Social",
  "Economía", "Biología", "Farmacia y Bioquímica", "Turismo", "Diseño Gráfico",
  "Ciencias de la Computación", "Ingeniería Industrial", "Sociología",
  "Antropología", "Medicina Veterinaria", "Zootecnia", "Marketing",
  "Relaciones Internacionales", "Lingüística", "Matemática", "Física",
  "Química", "Ingeniería Electrónica", "Ingeniería Agrónoma", "Odontología",
  "Ciencias Políticas", "Gestión Pública", "Arte y Diseño",
];
const specialties = [
  "Psicología educativa", "Psicología clínica", "Orientación psicológica",
  "Psicología de la salud", "Psicología comunitaria", "Psicología familiar",
  "Psicología cognitivo-conductual", "Psicología humanista",
  "Psicología organizacional", "Desarrollo socioemocional",
  "Orientación vocacional", "Intervención en ansiedad", "Terapia de pareja",
  "Acompañamiento en duelo", "Neuropsicología", "Psicología infantojuvenil",
  "Mindfulness y regulación emocional", "Psicología intercultural",
  "Prevención del estrés académico", "Habilidades para la vida",
];
const focusAreas = [
  "manejo del estrés académico y hábitos de autocuidado",
  "regulación emocional y estrategias de afrontamiento",
  "transiciones vitales y adaptación a la vida universitaria",
  "autoestima, límites saludables y comunicación asertiva",
  "orientación vocacional y toma de decisiones",
  "relaciones interpersonales y construcción de redes de apoyo",
  "descanso, organización del tiempo y bienestar cotidiano",
  "ansiedad ante evaluaciones y confianza personal",
];
const moodNotes = [
  "Hoy hice una pausa para observar cómo me sentía y reconocer lo que necesito.",
  "Pude organizar mis pendientes en pasos pequeños y realistas.",
  "Conversar con alguien de confianza me ayudó a sentir acompañamiento.",
  "Estoy practicando descansar sin exigirme resolver todo de inmediato.",
  "Noté que moverme un poco y tomar agua mejoró mi energía.",
  "Tuve un día retador, pero pude tratarme con paciencia.",
  "Agradezco un momento sencillo que me dio tranquilidad.",
  "Estoy aprendiendo a pedir apoyo cuando una tarea se siente difícil.",
  "Reconocí un avance pequeño en mis estudios y me di crédito por ello.",
  "Una respiración pausada me ayudó a regresar al presente.",
];
const activities = [
  "Respirar conscientemente", "Caminar", "Tomar agua", "Pausa de descanso",
];
const questionnaireThemes = [
  "Hábitos de descanso", "Redes de apoyo", "Bienestar académico",
  "Autocuidado cotidiano", "Manejo del tiempo", "Regulación emocional",
  "Adaptación universitaria", "Comunicación asertiva", "Motivación personal",
  "Concentración y estudio", "Confianza personal", "Pausas saludables",
  "Equilibrio semanal", "Convivencia universitaria", "Toma de decisiones",
  "Reconocimiento de fortalezas", "Organización de pendientes",
  "Conexión con actividades significativas", "Solicitud de apoyo",
  "Reflexión sobre bienestar",
];
const questionPrompts = [
  "¿Con qué frecuencia logras descansar lo suficiente para tus actividades?",
  "¿Qué tan fácil te resulta reconocer cuándo necesitas una pausa?",
  "¿Con qué frecuencia organizas tus tareas en pasos manejables?",
  "¿Sientes que cuentas con alguien de confianza para conversar?",
  "¿Qué tan satisfecho te sientes con el equilibrio entre estudio y descanso?",
  "¿Con qué frecuencia realizas una actividad que disfrutas?",
  "¿Qué tan cómodo te resulta pedir ayuda cuando la necesitas?",
  "¿Con qué frecuencia reconoces tus avances, incluso si son pequeños?",
];
const answerOptions = ["Nunca o casi nunca", "Algunas veces", "A menudo", "Casi siempre"];
const postTopics = [
  ["Apoyo", "Esta semana estoy intentando dividir mis pendientes en pasos pequeños. ¿Qué estrategias les ayudan a empezar sin sentirse abrumados?"],
  ["Logros", "Hoy me di un momento para descansar antes de continuar con mis estudios. Parece sencillo, pero para mí fue un avance importante."],
  ["Dudas", "¿Cómo organizan su semana cuando coinciden evaluaciones y trabajos en grupo? Estoy buscando una forma más amable de planificar."],
  ["Consejos", "Una idea que me ha servido: anotar tres prioridades realistas para el día y dejar espacio para una pausa."],
  ["Apoyo", "Recordatorio para quien lo necesite: no es obligatorio tener todo resuelto hoy. Podemos avanzar a nuestro propio ritmo."],
  ["Logros", "Pude pedir orientación en un curso que me costaba y encontré una manera distinta de estudiar. Me alegra haberlo intentado."],
  ["Dudas", "¿Qué hacen para desconectarse un rato después de varias horas frente a la computadora? Agradezco ideas sencillas."],
  ["Consejos", "Si una tarea se siente enorme, probar con diez minutos de inicio puede hacerla más abordable. A cada quien le funciona algo distinto."],
];
const commentTexts = [
  "Gracias por compartirlo; a veces escuchar otras experiencias ayuda a sentirse acompañado.",
  "Me parece una idea práctica. La voy a probar esta semana y adaptar a mi horario.",
  "También me funciona poner una pausa breve entre actividades.",
  "Qué bueno que reconociste ese avance. Los pasos pequeños también cuentan.",
  "Gracias por plantear la pregunta. Me interesa leer las sugerencias del grupo.",
  "Una lista corta me ayuda a empezar sin intentar hacerlo todo a la vez.",
  "Recordar que podemos pedir apoyo cambia bastante la perspectiva.",
  "Estoy aprendiendo a dejar un espacio para descansar, incluso en semanas ocupadas.",
  "Aprecio el tono amable de este recordatorio.",
  "Probar diferentes estrategias y quedarse con la que se adapta a uno puede ayudar.",
];
const notificationTexts = [
  "Tienes una nueva actividad de bienestar para explorar.",
  "Hay una reflexión nueva en la comunidad de ALUNA.",
  "Recuerda que puedes revisar tus registros de bienestar cuando lo necesites.",
  "Tu espacio de autocuidado está listo para una nueva visita.",
  "Hay un recurso de bienestar emocional disponible en la biblioteca.",
  "Una pausa breve también puede formar parte de un día productivo.",
  "Puedes revisar tus próximos horarios de atención desde el directorio.",
  "Gracias por participar en la comunidad universitaria.",
];
const storySeeds = [
  ["La banca junto al molle", "Amistad", "Lucía llegó al campus con la sensación de que todos ya conocían su camino. En el patio encontró una banca a la sombra de un molle y se sentó unos minutos. Al día siguiente volvió, y una compañera le preguntó si podía compartir el espacio. Hablaron de sus cursos, de lo nuevo y de lo que todavía les daba nervios. No resolvieron todos sus asuntos, pero descubrieron que podían acompañarse mientras aprendían. Lucía entendió que pertenecer no siempre aparece de golpe: a veces empieza con una conversación breve y una banca compartida."],
  ["El cuaderno de las pausas", "Autocuidado", "Mateo llenaba su agenda hasta el último minuto y se sorprendía al terminar agotado. Una tarde abrió un cuaderno nuevo y anotó, junto a cada pendiente, una pausa posible: estirarse, tomar agua o mirar por la ventana. Al principio le pareció poco importante. Después notó que regresaba a sus tareas con más claridad. El cuaderno no hizo desaparecer las responsabilidades; le recordó que él también era parte de su planificación. Desde entonces, cuando el día se volvía intenso, buscaba una pausa pequeña y elegida por él."],
  ["La semilla paciente", "Confianza personal", "Una semilla descansaba bajo la tierra mientras arriba cambiaban las estaciones. No podía ver el jardín ni comparar su crecimiento con el de otras plantas. Solo podía recibir agua, calor y tiempo. Cuando por fin asomó, era pequeña, pero ya había recorrido un largo camino invisible. Quien la cuidaba aprendió que los procesos no siempre se notan desde fuera. A veces crecer consiste en continuar con paciencia, aceptar ayuda y respetar el ritmo propio. La semilla no necesitaba florecer antes de estar lista."],
  ["La ruta de las luces", "Ansiedad", "Al volver tarde de la biblioteca, Elena eligió una ruta conocida y avanzó mirando las luces de las ventanas. En cada esquina se detenía, soltaba los hombros y notaba tres cosas a su alrededor. Sus preocupaciones seguían allí, pero ya no ocupaban todo el espacio de su atención. Al llegar a casa, escribió qué podía resolver al día siguiente y qué podía esperar. No era una solución mágica, sino una forma de volver al presente y darse permiso para terminar la jornada."],
  ["El puente de papel", "Resiliencia", "Un grupo debía presentar un proyecto y una parte importante no salió como esperaban. Se reunieron, revisaron lo que sí habían aprendido y repartieron las tareas de nuevo. Cada persona aportó una idea y pidió ayuda en algo distinto. El puente que construyeron para su presentación era de papel; su colaboración, en cambio, fue firme. Al final comprendieron que equivocarse no borraba el trabajo realizado. Podían revisar, reparar y volver a intentarlo con los recursos que tenían."],
];
const storyEndings = [
  "Antes de irse, anotó una frase que quería recordar: podía volver a intentarlo con calma.",
  "Al cerrar la puerta, sintió que no tenía que apresurar la siguiente parte de su historia.",
  "La tarde siguió su curso y ella eligió llevar consigo la conversación, no la preocupación.",
  "Lo que más le sorprendió fue descubrir que aceptar compañía también era una forma de valentía.",
  "Guardó ese momento como una señal de que incluso los días comunes pueden traer alivio.",
  "No encontró una respuesta definitiva, pero sí una pregunta más amable para hacerse.",
  "A partir de entonces dejó un espacio libre en su agenda para escuchar cómo estaba.",
  "El camino seguía siendo suyo, aunque ahora sabía que podía recorrer algunos tramos acompañado.",
  "Ese pequeño cambio no resolvió todo, pero le dio una manera concreta de empezar.",
  "Cuando llegó la noche, reconoció su esfuerzo y se permitió descansar sin reproches.",
];
const storyContexts = [
  "Una semana después, recordó este momento al prepararse para una actividad nueva.",
  "Al compartirlo con una amiga, encontró palabras distintas para explicar lo que había aprendido.",
  "Con el tiempo, convirtió esta experiencia en un recordatorio para tratarse con paciencia.",
  "En otra ocasión, la situación fue diferente, pero pudo volver a elegir un paso manejable.",
  "Lo que más conservó fue la posibilidad de avanzar sin compararse con otras personas.",
];
const resources = [
  ["Pausa de respiración en tres momentos", "Regulación emocional", "Busca una postura cómoda y deja que la respiración siga su ritmo natural. Observa el aire al entrar y salir durante unos instantes, sin intentar cambiarlo. Luego nota qué sensaciones hay en el cuerpo y qué sonidos llegan desde el entorno. Para cerrar, elige una acción pequeña y amable para continuar tu día. Puedes detener el ejercicio si te resulta incómodo. Esta práctica es una invitación a hacer una pausa, no reemplaza el acompañamiento profesional."],
  ["Plan semanal con espacio para descansar", "Organización", "Anota tus compromisos fijos y elige hasta tres prioridades importantes para cada día. Divide cada prioridad en pasos breves y estima el tiempo con margen para imprevistos. Incluye comidas, sueño y pausas como parte del plan, no como premios que debas ganarte. Al final de la semana, revisa qué funcionó y ajusta sin juzgarte. Una planificación útil es flexible y se adapta a tus circunstancias."],
  ["Mapa personal de redes de apoyo", "Redes de apoyo", "Dibuja tres círculos y escribe en ellos personas, espacios o servicios a los que podrías acudir: alguien de confianza, una tutoría universitaria, bienestar estudiantil o un profesional. Junto a cada opción anota qué tipo de apoyo podrías solicitar. No tienes que compartir el mapa con nadie. Tener alternativas identificadas puede facilitar el primer paso cuando quieras conversar o pedir orientación."],
  ["Descanso consciente entre clases", "Descanso", "Elige un intervalo de cinco minutos entre actividades. Si es posible, cambia de postura, mira a lo lejos y toma agua. Nota si tu cuerpo necesita movimiento o quietud. Antes de volver, identifica cuál es el primer paso de la siguiente tarea. Esta pausa breve no necesita ser perfecta ni productiva: su propósito es darte un momento de transición."],
  ["Reflexión de fortalezas cotidianas", "Autoestima", "Recuerda una situación reciente que hayas afrontado, por pequeña que parezca. Escribe qué hiciste, qué recurso personal utilizaste y qué apoyo recibiste. Puede ser perseverancia, curiosidad, creatividad o pedir ayuda. Reconocer fortalezas no significa ignorar las dificultades; permite mirar también los recursos que ya forman parte de tu experiencia."],
];
const resourcePractices = [
  "Prueba esta propuesta en un momento tranquilo y anota qué parte te resultó más útil.",
  "Adáptala a tus horarios, tus posibilidades y el espacio en el que te encuentres.",
  "Puedes invitar a alguien de confianza si te ayuda contar con compañía.",
  "Elige solo un paso para comenzar; no es necesario completar todo de una vez.",
  "Después, pregúntate qué cambiarías para que la práctica se sienta más cómoda.",
  "Si hoy no es un buen momento, guarda la idea y vuelve a ella cuando te sirva.",
  "Considera qué apoyo o recurso de tu entorno podría facilitar este ejercicio.",
  "Haz una pausa al terminar y reconoce el tiempo que dedicaste a tu bienestar.",
  "Puedes repetir la actividad otro día y observar si tu experiencia cambia.",
  "Si algo te genera incomodidad, detente y busca una alternativa que te resulte segura.",
];
const resourceContexts = [
  "Para una jornada de estudio, prepara el espacio y define un momento breve para probarla.",
  "En una semana con varios compromisos, puedes elegir la versión más sencilla de esta idea.",
  "Si prefieres hacerlo en compañía, acuerda de antemano qué tipo de apoyo te resultaría útil.",
  "Cuando tengas poca energía, adapta el ejercicio para que sea breve y alcanzable.",
  "Al cerrar la semana, revisa qué aprendiste y decide si quieres repetir o cambiar la práctica.",
];
const professionalIntros = [
  "Acompaño procesos de bienestar desde una escucha respetuosa y colaborativa.",
  "Mi trabajo prioriza objetivos acordados y herramientas aplicables a la vida cotidiana.",
  "Ofrezco un espacio confidencial para explorar necesidades y recursos personales.",
  "Trabajo desde una perspectiva centrada en la persona, con atención a su contexto.",
  "Mi práctica combina psicoeducación, reflexión y estrategias de autocuidado.",
];
const education = [
  "Licenciatura en Psicología; formación complementaria en intervención y ética profesional.",
  "Título profesional en Psicología y cursos de actualización en salud mental comunitaria.",
  "Formación universitaria en Psicología; capacitación en orientación y acompañamiento.",
  "Licenciatura en Psicología con estudios de posgrado en bienestar y desarrollo humano.",
  "Título en Psicología; actualización continua en enfoques basados en evidencia.",
];
const experience = [
  "Experiencia ficticia de 6 años en orientación universitaria y atención individual.",
  "Trayectoria ficticia de 8 años en programas de bienestar y prevención comunitaria.",
  "Experiencia ficticia de 5 años en acompañamiento de jóvenes y familias.",
  "Trayectoria ficticia de 10 años en orientación psicológica y talleres educativos.",
  "Experiencia ficticia de 7 años en servicios de apoyo a comunidades universitarias.",
];
const palette = [
  [197, 224, 219], [231, 207, 194], [214, 218, 237], [233, 220, 174],
  [211, 228, 198], [230, 205, 221], [192, 219, 231], [237, 211, 186],
  [210, 208, 235], [221, 229, 203], [234, 205, 199], [196, 224, 214],
];
const skinTones = [
  [232, 190, 151], [197, 139, 102], [155, 101, 72], [239, 205, 170],
  [177, 123, 87], [218, 168, 126], [132, 87, 67], [226, 179, 139],
];
const hairTones = [
  [54, 43, 39], [83, 55, 43], [39, 43, 52], [111, 71, 48],
  [67, 45, 59], [45, 57, 48], [128, 83, 47], [58, 52, 48],
];

const id = (prefix, n) => `${prefix}${String(n).padStart(12, "0")}`;
const slug = (value) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const pick = (items, n) => items[n % items.length];
const personName = (n, offset = 0) => {
  const first = pick(firstNames, n * 7 + offset);
  const surname1 = pick(surnames, n * 13 + offset * 3);
  const surname2 = pick(surnames, n * 17 + 23 + offset * 5);
  return { first, last: `${surname1} ${surname2}`, name: `${first} ${surname1} ${surname2}` };
};
const accountEmail = (person, role, n) =>
  `${slug(person.first)}.${slug(person.last).replaceAll("-", ".")}.${role}${String(n + 1).padStart(3, "0")}@evaluacion.aluna.test`;
export const personRows = () => {
  const people = [];
  const roles = [
    { role: "admin", count: 5, label: "admin", offset: 2 },
    { role: "professional", count: 45, label: "profesional", offset: 8 },
    { role: "student", count: 950, label: "estudiante", offset: 17 },
  ];
  let serial = 1;
  for (const group of roles) {
    for (let n = 0; n < group.count; n += 1) {
      const person = personName(n, group.offset);
      const row = {
        ...person,
        role: group.role,
        id: id(userIdPrefix, serial++),
        email: accountEmail(person, group.label, n),
        phone: `+519${String(10_000_000 + (serial * 7919) % 90_000_000)}`,
      };
      if (group.role === "student") row.career = pick(careers, n * 11 + 3);
      if (group.role === "professional") {
        row.specialty = pick(specialties, n * 7 + 4);
        row.license = `FICTICIO-PSI-${String(n + 1).padStart(4, "0")}`;
        row.professional_description = `${pick(professionalIntros, n)} ${pick(focusAreas, n * 3)}. La información de este perfil y su trayectoria son sintéticas y se usan únicamente para evaluación.`;
        row.professional_headline = `${row.specialty} · atención universitaria`;
        row.professional_education = pick(education, n * 3);
        row.professional_experience = pick(experience, n * 5);
        row.professional_care_areas = `${pick(focusAreas, n)}; ${pick(focusAreas, n + 3)}; ${pick(focusAreas, n + 5)}`;
      }
      people.push(row);
    }
  }
  return people;
};

export function avatar(index) {
  const size = 192;
  const image = Buffer.alloc(size * size * 4);
  const background = pick(palette, index * 5 + 2);
  const skin = pick(skinTones, index * 3 + 1);
  const hair = pick(hairTones, index * 7 + 4);
  const shift = (index % 7) - 3;
  const pixel = (x, y, color) => {
    const offset = (y * size + x) * 4;
    image[offset] = color[0];
    image[offset + 1] = color[1];
    image[offset + 2] = color[2];
    image[offset + 3] = 255;
  };
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const delta = Math.round((y - size / 2) / 18 + (x - size / 2) / 40);
      pixel(x, y, background.map((channel) => Math.max(0, Math.min(255, channel + delta))));
    }
  }
  const ellipse = (cx, cy, rx, ry, color, startY = 0, endY = size) => {
    for (let y = Math.max(startY, Math.floor(cy - ry)); y < Math.min(endY, Math.ceil(cy + ry)); y += 1) {
      for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(size, Math.ceil(cx + rx)); x += 1) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) pixel(x, y, color);
      }
    }
  };
  ellipse(96 + shift, 212, 75, 58, pick(hairTones, index * 11 + 2), 145);
  ellipse(96 + shift, 218, 52, 47, [245, 241, 232], 157);
  ellipse(96 + shift, 165, 17, 26, skin, 134, 192);
  ellipse(96 + shift, 91, 47, 57, hair, 28, 143);
  ellipse(96 + shift, 96, 38, 48, skin, 43, 151);
  ellipse(96 + shift, 52, 41, 22, hair, 27, 77);
  ellipse(61 + shift, 94, 8, 21, hair, 64, 130);
  ellipse(131 + shift, 94, 8, 21, hair, 64, 130);
  const eye = [74, 65, 57];
  ellipse(82 + shift, 96, 3, 3, eye, 90, 103);
  ellipse(110 + shift, 96, 3, 3, eye, 90, 103);
  ellipse(96 + shift, 122, 8, 2, [151, 83, 78], 119, 127);
  const shirtLight = [245, 241, 232];
  const shirtShade = [93, 119, 130];
  for (let bit = 0; bit < 10; bit += 1) {
    const color = (index & (1 << bit)) ? shirtShade : shirtLight;
    ellipse(60 + shift + bit * 8, 174, 2.7, 2.7, color, 170, 179);
  }
  return jpeg.encode({ data: image, width: size, height: size }, 78).data;
}

function credentialsCsv(people, passwords) {
  const header = "Nombre completo,Rol,Correo electrónico,Contraseña de prueba\n";
  const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
  return header + people.map((person) =>
    [person.name, person.role, person.email, passwords[person.role]].map(quote).join(","),
  ).join("\n") + "\n";
}

async function writeCredentials(people) {
  const passwords = {
    admin: process.env.EVALUATION_ADMIN_PASSWORD,
    professional: process.env.EVALUATION_PROFESSIONAL_PASSWORD,
    student: process.env.EVALUATION_STUDENT_PASSWORD,
  };
  for (const [role, password] of Object.entries(passwords)) {
    if (!password || password.length < 8 || password.length > 128) {
      throw new Error(`Define EVALUATION_${role.toUpperCase()}_PASSWORD en el entorno privado (8-128 caracteres).`);
    }
  }
  try {
    const existing = await readCredentials(people);
    if (Object.entries(passwords).some(([role, password]) => existing[role] !== password)) {
      throw new Error("Ya existe un CSV con otras credenciales; no se reemplaza para evitar desincronizar cuentas ya creadas.");
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  await mkdir(privateDirectory, { recursive: true, mode: 0o700 });
  await chmod(privateDirectory, 0o700);
  await writeFile(credentialsPath, credentialsCsv(people, passwords), { mode: 0o600 });
  await chmod(credentialsPath, 0o600);
  console.log(`CSV privado generado: ${credentialsPath} (${people.length} cuentas).`);
}

async function readCredentials(people) {
  const csv = await readFile(credentialsPath, "utf8");
  const rows = csv.trimEnd().split("\n").slice(1);
  if (rows.length !== people.length) {
    throw new Error("El CSV privado debe incluir exactamente las 1,000 cuentas del seed.");
  }
  const passwords = {};
  for (let i = 0; i < people.length; i += 1) {
    const columns = rows[i].match(/^"((?:[^"]|"")*)","((?:[^"]|"")*)","((?:[^"]|"")*)","((?:[^"]|"")*)"$/u);
    if (!columns) throw new Error("El CSV privado tiene una fila inválida.");
    const values = columns.slice(1).map((value) => value.replaceAll('""', '"'));
    const [name, role, email, password] = values;
    const person = people[i];
    if (name !== person.name || role !== person.role || email !== person.email || password.length < 8 || password.length > 128) {
      throw new Error(`La fila ${i + 2} del CSV no coincide con las cuentas generadas.`);
    }
    if (passwords[role] && passwords[role] !== password) {
      throw new Error(`Las contraseñas de prueba deben ser comunes para el rol ${role}.`);
    }
    passwords[role] = password;
  }
  return passwords;
}

const nowSql = () => new Date().toISOString().slice(0, 19).replace("T", " ");
const dateSql = (date) => date.toISOString().slice(0, 19).replace("T", " ");
const daySql = (date) => date.toISOString().slice(0, 10);
const insertMany = async (db, table, columns, rows) => {
  if (!rows.length) return 0;
  let inserted = 0;
  const chunkSize = Math.max(1, Math.floor(4000 / columns.length));
  for (let offset = 0; offset < rows.length; offset += chunkSize) {
    const batch = rows.slice(offset, offset + chunkSize);
    const placeholders = batch.map(() => `(${columns.map(() => "?").join(",")})`).join(",");
    const values = batch.flatMap((row) => columns.map((column) => row[column] ?? null));
    const [result] = await db.execute(
      `INSERT IGNORE INTO \`${table}\` (${columns.map((column) => `\`${column}\``).join(",")}) VALUES ${placeholders}`,
      values,
    );
    inserted += result.affectedRows;
  }
  return inserted;
};
const log = (table, count, inserted) => console.log(`${table}: ${inserted} insertados de ${count} previstos.`);

export function buildData(people) {
  const admins = people.filter((person) => person.role === "admin");
  const professionals = people.filter((person) => person.role === "professional");
  const students = people.filter((person) => person.role === "student");
  const timestamp = Date.now();
  const versions = questionnaireThemes.map((theme, index) => {
    const versionId = id(prefixes.questionnaire_versions, index + 1);
    return {
      id: versionId, family_id: versionId, version: 1, title: theme,
      description: `Cuestionario sintético para reflexionar sobre ${theme.toLowerCase()}. No constituye una evaluación diagnóstica.`,
      category: "Bienestar emocional",
      questions: JSON.stringify(questionPrompts.map((text) => ({
        text: `${text} (${theme.toLowerCase()})`, options: answerOptions,
      }))),
      state: "published", created_at: nowSql(),
    };
  });
  const assignmentsRows = students.map((student, index) => ({
    id: id(prefixes.questionnaire_assignments, index + 1),
    student_id: student.id,
    professional_id: professionals[index % professionals.length].id,
    created_at: nowSql(),
  }));
  const slots = [];
  const appointments = [];
  const sessionNotes = [];
  for (let index = 0; index < 500; index += 1) {
    const start = new Date(timestamp - 45 * 86400000 + Math.floor(index / 45) * 5 * 86400000);
    start.setUTCHours(15 + (index % 5), (index % 2) * 30, 0, 0);
    const end = new Date(start.getTime() + 50 * 60000);
    const professional = professionals[index % professionals.length];
    const student = students[(index * 37 + 19) % students.length];
    const slotId = id(prefixes.slots, index + 1);
    const appointmentId = id(prefixes.appointments, index + 1);
    const isPast = start.getTime() < timestamp;
    const status = isPast
      ? (index % 5 === 0 ? "cancelled" : "completed")
      : (index % 5 === 0 ? "cancelled" : "confirmed");
    slots.push({
      id: slotId, professional_id: professional.id, starts_at: dateSql(start),
      ends_at: dateSql(end), modality: index % 3 === 0 ? "Videollamada" : "Presencial",
      location: index % 3 === 0 ? "" : `Consultorio de evaluación ${1 + (index % 12)}, Lima`,
    });
    appointments.push({
      id: appointmentId, slot_id: slotId, student_id: student.id,
      motive: `Espacio de orientación sobre ${pick(focusAreas, index * 3)}.`,
      status, created_at: dateSql(new Date(start.getTime() - 3 * 86400000)),
    });
    if (index < 200 && status === "completed" && index % 4 === 0) {
      sessionNotes.push({
        id: id(prefixes.session_notes, sessionNotes.length + 1),
        appointment_id: appointmentId,
        notes: "Registro sintético de evaluación: se conversó sobre necesidades generales de bienestar y recursos personales. No contiene información clínica real.",
        next_steps: "Revisar una estrategia de autocuidado elegida por la persona y considerar recursos de apoyo disponibles en su comunidad.",
      });
    }
  }
  const responses = [];
  const consents = [];
  const reviews = [];
  for (let index = 0; index < 500; index += 1) {
    const student = students[(index * 19 + 7) % students.length];
    const version = versions[index % versions.length];
    const questionnaireId = id(prefixes.questionnaires, index + 1);
    const answered = JSON.stringify(questionPrompts.map((_, q) => (index + q * 2) % 4));
    const submitted = new Date(timestamp - (index % 120) * 86400000);
    responses.push({
      id: questionnaireId, user_id: student.id, version_id: version.id,
      answers: answered, state: "submitted", submitted_at: dateSql(submitted),
      created_at: dateSql(submitted), revision: 1,
    });
    const consentId = id(prefixes.questionnaire_consents, index + 1);
    consents.push({
      id: consentId, submission_id: questionnaireId,
      policy_version: "questionnaire-sharing-v3", scope: "team",
      granted_at: dateSql(submitted),
    });
    if (index % 2 === 0) {
      reviews.push({
        id: id(prefixes.questionnaire_reviews, reviews.length + 1),
        consent_id: consentId,
        state: index % 4 === 0 ? "reviewed" : "in_review",
        observation: "Revisión sintética para pruebas: las respuestas reflejan una experiencia variada. Explorar los recursos personales y las necesidades actuales con preguntas abiertas.",
        recommendation: "Elegir una acción de autocuidado realista y revisar cómo se sintió después de ponerla en práctica.",
        activity: pick(activities, index),
        suggest_appointment: index % 6 === 0 ? 1 : 0,
        shared_at: dateSql(submitted),
        reviewer_id: professionals[index % professionals.length].id,
      });
    }
  }
  const contentRows = [];
  for (let index = 0; index < 50; index += 1) {
    const [title, category, body] = storySeeds[index % storySeeds.length];
    contentRows.push({
      id: id(prefixes.content, index + 1), kind: "story",
      title: `${title}: relato ${String(index + 1).padStart(2, "0")}`,
      category,
      body: `${body}\n\n${pick(storyEndings, index)}\n\n${pick(storyContexts, Math.floor(index / 10))}`,
      url: "", published: 1, created_at: nowSql(),
    });
  }
  for (let index = 0; index < 50; index += 1) {
    const [title, category, body] = resources[index % resources.length];
    contentRows.push({
      id: id(prefixes.content, index + 51), kind: "resource",
      title: `${title} · guía ${String(index + 1).padStart(2, "0")}`,
      category,
      body: `${body}\n\n${pick(resourceContexts, Math.floor(index / 10))}\n\nPropuesta para practicar: ${pick(resourcePractices, index)}\n\nEste recurso es informativo y no reemplaza el acompañamiento profesional.`,
      url: "", published: 1, created_at: nowSql(),
    });
  }
  const posts = [];
  for (let index = 0; index < 200; index += 1) {
    const [category, body] = postTopics[index % postTopics.length];
    posts.push({
      id: id(prefixes.posts, index + 1),
      user_id: students[(index * 31 + 23) % students.length].id,
      category, body: `${body} (aporte sintético ${String(index + 1).padStart(3, "0")})`,
      status: index % 20 === 0 ? "pending" : index % 23 === 0 ? "hidden" : "published",
      created_at: dateSql(new Date(timestamp - index * 3600000)),
    });
  }
  const comments = [];
  for (let index = 0; index < 500; index += 1) {
    comments.push({
      id: id(prefixes.comments, index + 1),
      post_id: posts[index % posts.length].id,
      user_id: students[(index * 43 + 11) % students.length].id,
      body: `${pick(commentTexts, index * 7)} (respuesta ${String(index + 1).padStart(3, "0")})`,
      status: index % 12 === 0 ? "pending" : index % 17 === 0 ? "hidden" : "published",
      created_at: dateSql(new Date(timestamp - index * 1800000)),
    });
  }
  const moods = [];
  for (let index = 0; index < 1500; index += 1) {
    const created = new Date(timestamp - (index % 90) * 86400000 - (index % 20) * 3600000);
    moods.push({
      id: id(prefixes.moods, index + 1),
      user_id: students[(index * 47 + 5) % students.length].id,
      mood: 1 + ((index * 7 + Math.floor(index / 3)) % 5),
      note: pick(moodNotes, index * 3),
      created_at: dateSql(created),
    });
  }
  const activityRows = Array.from({ length: 30 }, (_, index) => ({
    id: id(prefixes.activities, index + 1),
    user_id: students[(index * 29 + 13) % students.length].id,
    activity: pick(activities, index * 5),
    day: daySql(new Date(timestamp - (index % 21) * 86400000)),
  }));
  const notifications = Array.from({ length: 1000 }, (_, index) => ({
    id: id(prefixes.notifications, index + 1),
    user_id: people[index % people.length].id,
    message: pick(notificationTexts, index * 3),
    is_read: index % 4 === 0 ? 1 : 0,
    created_at: dateSql(new Date(timestamp - index * 120000)),
  }));
  return {
    admins, professionals, students, assignmentsRows, versions, slots, appointments,
    sessionNotes, responses, consents, reviews, contentRows, posts, comments, moods,
    activityRows, notifications,
  };
}

const tableCounts = (data) => [
  ["users", 1000], ["account_profiles", 1000],
  ["questionnaire_assignments", data.assignmentsRows.length],
  ["slots", data.slots.length], ["appointments", data.appointments.length],
  ["session_notes", data.sessionNotes.length], ["moods", data.moods.length],
  ["activity_completions", data.activityRows.length],
  ["questionnaire_versions", data.versions.length],
  ["questionnaires", data.responses.length],
  ["questionnaire_consents", data.consents.length],
  ["questionnaire_reviews", data.reviews.length],
  ["content (cuentos)", 50], ["content (recursos)", 50],
  ["posts", data.posts.length], ["comments", data.comments.length],
  ["notifications", data.notifications.length],
];

const tableForSeedKind = (kind) => kind === "activities" ? "activity_completions" : kind;
export const prefixForSeedTable = (table) => (
  table === "activity_completions" ? prefixes.activities : prefixes[table]
);

async function verifySchema(db) {
  const required = [
    "users", "account_profiles", "questionnaire_assignments", "slots",
    "appointments", "session_notes", "moods", "activity_completions",
    "questionnaire_versions", "questionnaires", "questionnaire_consents",
    "questionnaire_reviews", "content", "posts", "comments", "notifications",
  ];
  const [rows] = await db.query(
    "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()",
  );
  const available = new Set(rows.map((row) => row.TABLE_NAME));
  const missing = required.filter((table) => !available.has(table));
  if (missing.length) throw new Error(`Faltan tablas requeridas del esquema ALUNA: ${missing.join(", ")}.`);
  const [databaseRows] = await db.query("SELECT DATABASE() AS name");
  if (databaseRows[0]?.name !== process.env.DB_NAME) {
    throw new Error("La conexión no corresponde al DB_NAME configurado.");
  }
}

export function validateExistingUsers(rows, people, allowDemoUsers = false, confirmExistingTestData = false) {
  const expectedById = new Map(people.map((person) => [person.id, person]));
  const generated = rows.filter((row) => row.id.startsWith(userIdPrefix));
  const existing = rows.filter((row) => !row.id.startsWith(userIdPrefix));
  if (generated.length !== 0 && generated.length !== people.length) {
    throw new Error("La base contiene una carga parcial de cuentas sintéticas; no se insertó ni modificó ningún registro.");
  }
  const existingRoleCounts = Object.fromEntries(
    ["admin", "professional", "student"].map((role) => [
      role,
      existing.filter((user) => user.role === role).length,
    ]),
  );
  const expectedExistingRoleCounts = { admin: 2, professional: 2, student: 3 };
  if (confirmExistingTestData && Object.entries(expectedExistingRoleCounts)
    .some(([role, count]) => existingRoleCounts[role] !== count)) {
    throw new Error("La base ya no coincide con las siete cuentas de prueba confirmadas; no se modificó ningún registro.");
  }
  let knownDemoUsers = 0;
  let confirmedExistingUsers = 0;
  for (const user of rows) {
    const expected = user.id.startsWith(userIdPrefix)
      ? expectedById.get(user.id)
      : allowDemoUsers ? demoUsers.get(user.id) : null;
    const isGeneratedUser = user.id.startsWith(userIdPrefix);
    const isDemoFixture = !isGeneratedUser && demoUsers.has(user.id);
    const isUserConfirmedAsTestData = !expected && !isGeneratedUser && confirmExistingTestData &&
      user.active === 1 && user.deleted_at === null;
    if (isUserConfirmedAsTestData) {
      confirmedExistingUsers += 1;
      continue;
    }
    if (!expected || expected.email !== user.email || expected.role !== user.role ||
        (expected.name && expected.name !== user.name) ||
        (expected.career !== undefined && expected.career !== user.career) ||
        (expected.specialty !== undefined && expected.specialty !== user.specialty) ||
        (expected.license !== undefined && expected.license !== user.license) ||
        (expected.phone !== undefined && expected.phone !== user.phone) ||
        (isDemoFixture && (user.active !== 1 || user.deleted_at !== null ||
          user.email_verified_at !== null || user.onboarding !== "legacy"))) {
      throw new Error("La base compartida contiene cuentas preexistentes fuera de las identidades sintéticas conocidas; no es seguro exponerlas a las cuentas de evaluación.");
    }
    if (isDemoFixture) knownDemoUsers += 1;
    else if (!isGeneratedUser) {
      throw new Error("La base compartida contiene cuentas no reconocidas; confirma expresamente los datos ficticios antes de continuar.");
    }
  }
  if (confirmExistingTestData && (knownDemoUsers !== 5 || confirmedExistingUsers !== 2)) {
    throw new Error("La base no contiene las cinco cuentas demo y dos cuentas ficticias confirmadas; no se modificó ningún registro.");
  }
  const emailOwners = new Map(rows.map((user) => [user.email.toLowerCase(), user.id]));
  for (const person of people) {
    const owner = emailOwners.get(person.email.toLowerCase());
    if (owner && owner !== person.id) {
      throw new Error("Un correo sintético ya pertenece a otra cuenta; no se modificó ningún registro.");
    }
  }
  return {
    generatedUsers: generated.length,
    knownDemoUsers,
    confirmedExistingUsers,
  };
}

async function ensureNoIdentityCollisions(db, people, allowDemoUsers = false, confirmExistingTestData = false) {
  const [existingUsers] = await db.execute(
    "SELECT id,name,email,role,active,deleted_at,phone,career,specialty,license,email_verified_at,onboarding FROM users",
  );
  const { generatedUsers, knownDemoUsers, confirmedExistingUsers } =
    validateExistingUsers(existingUsers, people, allowDemoUsers, confirmExistingTestData);
  const generatedUsersExist = generatedUsers === people.length;
  if (!generatedUsersExist) {
    for (const [kind, prefix] of Object.entries(prefixes)) {
      const table = tableForSeedKind(kind);
      const [existing] = await db.execute(
        `SELECT id FROM \`${table}\` WHERE id LIKE ? LIMIT 1`,
        [`${prefix}%`],
      );
      if (existing.length) {
        throw new Error(`Base rechazada: ${table} ya contiene identificadores reservados para el seed.`);
      }
    }
  }
  return { generatedUsers, knownDemoUsers, confirmedExistingUsers };
}

async function assertSafeRemoval(db) {
  const [externalFavorites] = await db.execute(
    `SELECT f.user_id,f.content_id FROM favorites f
      JOIN content c ON c.id=f.content_id
     WHERE c.id LIKE ? AND f.user_id NOT LIKE ? LIMIT 1`,
    [`${prefixes.content}%`, `${userIdPrefix}%`],
  );
  if (externalFavorites.length) {
    throw new Error("Retirada cancelada: una cuenta preexistente guardó como favorito contenido sintético. No se modificó ningún registro.");
  }
}

async function inspectSharedData(db, people, confirmExistingTestData) {
  const { generatedUsers, knownDemoUsers, confirmedExistingUsers } =
    await ensureNoIdentityCollisions(db, people, true, confirmExistingTestData);
  const fixtureIds = [...demoUsers.keys()];
  const [fixtureProfiles] = await db.execute(
    `SELECT COUNT(*) AS nonempty FROM account_profiles
      WHERE user_id IN (${fixtureIds.map(() => "?").join(",")})
        AND (photo IS NOT NULL OR professional_description<>'' OR professional_headline<>''
          OR professional_education<>'' OR professional_experience<>'' OR professional_care_areas<>'')`,
    fixtureIds,
  );
  if (Number(fixtureProfiles[0].nonempty)) {
    throw new Error("El preflight encontró perfiles/fotos fuera de las cuentas de demostración vacías; no se puede descartar exposición de datos personales.");
  }
  const tables = [
    ["account_profiles", "SELECT COUNT(*) AS count FROM account_profiles p JOIN users u ON u.id=p.user_id WHERE u.id NOT LIKE ?"],
    ["appointments", "SELECT COUNT(*) AS count FROM appointments a JOIN users u ON u.id=a.student_id WHERE u.id NOT LIKE ?"],
    ["appointment notes", "SELECT COUNT(*) AS count FROM session_notes n JOIN appointments a ON a.id=n.appointment_id JOIN users u ON u.id=a.student_id WHERE u.id NOT LIKE ?"],
    ["moods", "SELECT COUNT(*) AS count FROM moods m JOIN users u ON u.id=m.user_id WHERE u.id NOT LIKE ?"],
    ["questionnaires", "SELECT COUNT(*) AS count FROM questionnaires q JOIN users u ON u.id=q.user_id WHERE u.id NOT LIKE ?"],
    ["team-shared questionnaires", "SELECT COUNT(*) AS count FROM questionnaire_consents c JOIN questionnaires q ON q.id=c.submission_id JOIN users u ON u.id=q.user_id WHERE c.scope='team' AND c.revoked_at IS NULL AND u.id NOT LIKE ?"],
    ["posts", "SELECT COUNT(*) AS count FROM posts p JOIN users u ON u.id=p.user_id WHERE u.id NOT LIKE ?"],
    ["comments", "SELECT COUNT(*) AS count FROM comments c JOIN users u ON u.id=c.user_id WHERE u.id NOT LIKE ?"],
  ];
  console.log(`Cuentas de demostración reconocidas: ${knownDemoUsers}`);
  console.log(`Cuentas existentes confirmadas como ficticias: ${confirmedExistingUsers}`);
  console.log(`Cuentas sintéticas ya cargadas: ${generatedUsers}`);
  console.log("Registros vinculados a cuentas preexistentes (sin nombres, correos ni contenido):");
  const foundCounts = {};
  for (const [label, sql] of tables) {
    const [rows] = await db.execute(sql, [`${userIdPrefix}%`]);
    foundCounts[label] = Number(rows[0].count);
    console.log(`- ${label}: ${foundCounts[label]}`);
  }
  const expectedCounts = {
    moods: 1,
    questionnaires: 1,
    "team-shared questionnaires": 1,
    appointments: 0,
    "appointment notes": 0,
    posts: 0,
    comments: 0,
  };
  for (const [label, count] of Object.entries(expectedCounts)) {
    if (foundCounts[label] !== count) {
      throw new Error(`Los datos preexistentes de ${label} ya no coinciden con la revisión confirmada; no se modificó ningún registro.`);
    }
  }
}

async function verifySeed(db, people, passwords) {
  const [roleRows] = await db.execute(
    `SELECT role,COUNT(*) AS total,
            SUM(active=1 AND email_verified_at IS NOT NULL) AS enabled_verified,
            SUM(role='professional' AND active=1 AND email_verified_at IS NOT NULL
                AND professional_approved_at IS NOT NULL) AS approved_professionals
       FROM users WHERE id LIKE ? GROUP BY role`,
    [`${userIdPrefix}%`],
  );
  const [photoRows] = await db.execute(
    `SELECT COUNT(*) AS profiles,
            SUM(photo IS NOT NULL) AS photos,
            SUM(LEFT(photo,2)=UNHEX('FFD8') AND RIGHT(photo,2)=UNHEX('FFD9')) AS valid_jpegs,
            COUNT(DISTINCT SHA2(photo,256)) AS unique_photos
       FROM account_profiles WHERE user_id LIKE ?`,
    [`${userIdPrefix}%`],
  );
  const totals = {};
  for (const [kind, prefix] of Object.entries(prefixes)) {
    const table = tableForSeedKind(kind);
    const [rows] = await db.execute(
      `SELECT COUNT(*) AS total FROM \`${table}\` WHERE id LIKE ?`,
      [`${prefix}%`],
    );
    totals[table] = Number(rows[0].total);
  }
  const [profileTotals] = await db.execute(
    "SELECT COUNT(*) AS total FROM account_profiles WHERE user_id LIKE ?",
    [`${userIdPrefix}%`],
  );
  totals.users = people.length;
  totals.account_profiles = Number(profileTotals[0].total);
  const [verificationRows] = await db.execute(
    `SELECT COUNT(*) AS pending FROM email_verifications
      WHERE user_id LIKE ? AND consumed_at IS NULL`,
    [`${userIdPrefix}%`],
  );
  const [inviteRows] = await db.execute(
    `SELECT COUNT(*) AS pending FROM users
      WHERE id LIKE ? AND (email_verified_at IS NULL OR verification_token_hash IS NOT NULL
        OR (role='professional' AND professional_approved_at IS NULL))`,
    [`${userIdPrefix}%`],
  );
  const samplePeople = ["admin", "professional", "student"]
    .map((role) => people.find((person) => person.role === role));
  const [firstUsers] = await db.execute(
    `SELECT id,email,role,password_hash,active,email_verified_at,professional_approved_at
       FROM users WHERE id IN (${samplePeople.map(() => "?").join(",")})`,
    samplePeople.map((person) => person.id),
  );
  const userById = new Map(firstUsers.map((user) => [user.id, user]));
  const credentialChecks = [];
  for (const role of ["admin", "professional", "student"]) {
    const person = people.find((candidate) => candidate.role === role);
    const user = userById.get(person.id);
    const passwordMatches = user && await verifyPassword(passwords[role], user.password_hash);
    credentialChecks.push({
      role,
      accountPresent: !!user,
      passwordHashMatches: !!passwordMatches,
      activeAndVerified: !!user && !!user.active && !!user.email_verified_at,
      professionalApproved: role !== "professional" || !!user?.professional_approved_at,
    });
  }
  console.log("Cuentas sintéticas por rol:", roleRows);
  console.log("Fotos de perfil:", photoRows[0]);
  console.log("Totales por tablas identificadas por el seed:", totals);
  console.log("Verificaciones/invitaciones pendientes:", {
    emailVerifications: verificationRows[0].pending,
    accounts: inviteRows[0].pending,
  });
  console.log("Credenciales de prueba (sin mostrar contraseñas):", credentialChecks);
  const expectedRoles = { admin: 5, professional: 45, student: 950 };
  for (const [role, count] of Object.entries(expectedRoles)) {
    const row = roleRows.find((candidate) => candidate.role === role);
    if (Number(row?.total ?? 0) !== count ||
        Number(row?.enabled_verified ?? 0) !== count ||
        (role === "professional" && Number(row?.approved_professionals ?? 0) !== count)) {
      throw new Error(`Verificación incompleta para el rol ${role}.`);
    }
  }
  const expected = {
    users: 1000, account_profiles: 1000, slots: 500, appointments: 500,
    moods: 1500, activity_completions: 30, questionnaire_versions: 20,
    questionnaires: 500, questionnaire_assignments: 950,
    questionnaire_consents: 500, questionnaire_reviews: 250,
    content: 100, posts: 200, comments: 500, notifications: 1000,
    session_notes: 40,
  };
  for (const [table, count] of Object.entries(expected)) {
    if (totals[table] !== count) throw new Error(`Verificación incompleta en ${table}: esperado ${count}, encontrado ${totals[table]}.`);
  }
  const photos = photoRows[0];
  if (Number(photos.profiles) !== 1000 || Number(photos.photos) !== 1000 ||
      Number(photos.valid_jpegs) !== 1000 || Number(photos.unique_photos) !== 1000) {
    throw new Error("La cantidad o unicidad de las fotografías de perfil no coincide con lo esperado.");
  }
  if (Number(verificationRows[0].pending) || Number(inviteRows[0].pending) ||
      credentialChecks.some((check) => !check.accountPresent || !check.passwordHashMatches ||
        !check.activeAndVerified || !check.professionalApproved)) {
    throw new Error("Una cuenta, credencial o verificación no pasó la comprobación.");
  }
}

async function removeOwnData(db) {
  const tables = [
    ["questionnaire_reviews", prefixes.questionnaire_reviews],
    ["questionnaire_consents", prefixes.questionnaire_consents],
    ["questionnaires", prefixes.questionnaires],
    ["questionnaire_versions", prefixes.questionnaire_versions],
    ["questionnaire_assignments", prefixes.questionnaire_assignments],
    ["session_notes", prefixes.session_notes],
    ["appointments", prefixes.appointments],
    ["slots", prefixes.slots],
    ["comments", prefixes.comments],
    ["posts", prefixes.posts],
    ["moods", prefixes.moods],
    ["activity_completions", prefixes.activities],
    ["notifications", prefixes.notifications],
    ["content", prefixes.content],
    ["account_profiles", null],
    ["users", null],
  ];
  const removed = [];
  for (const [table, prefix] of tables) {
    let result;
    if (table === "account_profiles") {
      [result] = await db.execute("DELETE FROM account_profiles WHERE user_id LIKE ?", [`${userIdPrefix}%`]);
    } else if (table === "users") {
      [result] = await db.execute("DELETE FROM users WHERE id LIKE ?", [`${userIdPrefix}%`]);
    } else {
      [result] = await db.execute(`DELETE FROM \`${table}\` WHERE id LIKE ?`, [`${prefix}%`]);
    }
    removed.push([table, result.affectedRows]);
  }
  return removed;
}

async function prepareSeed(people, passwords) {
  const data = buildData(people);
  const profiles = people.map((person, index) => ({
    user_id: person.id,
    professional_description: person.professional_description ?? "",
    professional_headline: person.professional_headline ?? "",
    professional_education: person.professional_education ?? "",
    professional_experience: person.professional_experience ?? "",
    professional_care_areas: person.professional_care_areas ?? "",
    photo: avatar(index),
  }));
  const userRows = [];
  for (let index = 0; index < people.length; index += 1) {
    const person = people[index];
    const date = nowSql();
    userRows.push({
      id: person.id, name: person.name, email: person.email,
      password_hash: await hashPassword(passwords[person.role]),
      role: person.role, active: 1, deleted_at: null, phone: person.phone,
      career: person.career ?? "", specialty: person.specialty ?? "",
      license: person.license ?? "", created_at: date,
      first_name: person.first, last_name: person.last,
      email_verified_at: date, terms_accepted_at: date,
      terms_version: "2026-12-05", onboarding: "email",
      professional_approved_at: person.role === "professional" ? date : null,
      verification_token_hash: null, verification_token_expires_at: null,
    });
    if ((index + 1) % 100 === 0) console.log(`Contraseñas protegidas: ${index + 1}/1000`);
  }

  return { data, profiles, userRows };
}

async function seed(db, prepared) {
  const { data, profiles, userRows } = prepared;
  const counts = [];
  const add = async (table, columns, rows) => {
    const inserted = await insertMany(db, table, columns, rows);
    counts.push([table, rows.length, inserted]);
    log(table, rows.length, inserted);
  };
  await add("users", [
    "id", "name", "email", "password_hash", "role", "active", "deleted_at",
    "phone", "career", "specialty", "license", "created_at", "first_name",
    "last_name", "email_verified_at", "terms_accepted_at", "terms_version",
    "onboarding", "professional_approved_at", "verification_token_hash",
    "verification_token_expires_at",
  ], userRows);
  await add("account_profiles", [
    "user_id", "professional_description", "professional_headline",
    "professional_education", "professional_experience",
    "professional_care_areas", "photo",
  ], profiles);
  await add("questionnaire_assignments", [
    "id", "student_id", "professional_id", "created_at",
  ], data.assignmentsRows);
  await add("slots", [
    "id", "professional_id", "starts_at", "ends_at", "modality", "location",
  ], data.slots);
  await add("appointments", [
    "id", "slot_id", "student_id", "motive", "status", "created_at",
  ], data.appointments);
  await add("session_notes", [
    "id", "appointment_id", "notes", "next_steps",
  ], data.sessionNotes);
  await add("moods", ["id", "user_id", "mood", "note", "created_at"], data.moods);
  await add("activity_completions", ["id", "user_id", "activity", "day"], data.activityRows);
  await add("questionnaire_versions", [
    "id", "family_id", "version", "title", "description", "category",
    "questions", "state", "created_at",
  ], data.versions);
  await add("questionnaires", [
    "id", "user_id", "answers", "created_at", "version_id", "state",
    "submitted_at", "revision",
  ], data.responses);
  await add("questionnaire_consents", [
    "id", "submission_id", "policy_version", "scope", "granted_at",
  ], data.consents);
  await add("questionnaire_reviews", [
    "id", "consent_id", "state", "observation", "recommendation",
    "activity", "suggest_appointment", "shared_at", "reviewer_id",
  ], data.reviews);
  await add("content", [
    "id", "kind", "title", "category", "body", "url", "published", "created_at",
  ], data.contentRows);
  await add("posts", [
    "id", "user_id", "category", "body", "status", "created_at",
  ], data.posts);
  await add("comments", [
    "id", "post_id", "user_id", "body", "status", "created_at",
  ], data.comments);
  await add("notifications", [
    "id", "user_id", "message", "is_read", "created_at",
  ], data.notifications);
  return { data, counts };
}

function parseArgs(args) {
  const confirmation = args.find((arg) => arg.startsWith("--confirm-database="))?.split("=", 2)[1];
  return {
    credentialsOnly: args.includes("--credentials-only"),
    plan: args.includes("--plan"),
    checkSharedData: args.includes("--check-shared-data"),
    verify: args.includes("--verify"),
    remove: args.includes("--remove"),
    backupConfirmed: args.includes("--backup-confirmed"),
    acknowledgeSharedData: args.includes("--acknowledge-shared-data"),
    confirmExistingTestData: args.includes("--confirm-existing-test-data"),
    confirmation,
  };
}

export function validateDatabaseTarget(database, args, configuredDatabase, readOnly = false) {
  const evaluationDatabase = /^[a-zA-Z0-9_]+_(?:eval|evaluation)$/u.test(database ?? "");
  if (database !== "aluna" && !evaluationDatabase) {
    throw new Error("DB_NAME debe ser exactamente aluna o una base dedicada terminada en _eval o _evaluation.");
  }
  if (args.confirmation !== database || configuredDatabase !== database) {
    throw new Error("Sin conexión: --confirm-database, EVALUATION_DATABASE_NAME y DB_NAME deben coincidir exactamente.");
  }
  if (database === "aluna" && !readOnly && (!args.backupConfirmed || !args.acknowledgeSharedData)) {
    throw new Error("Para usar aluna exige respaldo previo y reconoce explícitamente el acceso de las cuentas admin sintéticas a los datos compartidos.");
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const people = personRows();
  if (args.credentialsOnly) {
    await writeCredentials(people);
    return;
  }
  const database = process.env.DB_NAME;
  if (args.plan) {
    const data = buildData(people);
    console.log("Plan de generación (sin conexión ni escrituras):");
    for (const [table, count] of tableCounts(data)) console.log(`- ${table}: ${count}`);
    return;
  }
  const readOnly = args.checkSharedData || args.verify;
  if (args.checkSharedData && database !== "aluna") {
    throw new Error("--check-shared-data solo se permite para la base compartida aluna.");
  }
  if (database === "aluna" && !args.confirmExistingTestData) {
    throw new Error("Para aluna debes confirmar expresamente que los siete usuarios existentes y sus datos asociados son sintéticos.");
  }
  validateDatabaseTarget(database, args, process.env.EVALUATION_DATABASE_NAME, readOnly);
  if (process.env.DB_SSL !== "true" || !process.env.DB_SSL_CA) {
    throw new Error("Sin conexión: este seed requiere DB_SSL=true y DB_SSL_CA configurado para Aiven.");
  }
  if (database === "aluna" && !readOnly) {
    console.warn("ATENCIÓN: aluna es compartida con Render; las cuentas admin sintéticas podrán acceder a los datos existentes según los permisos actuales del sistema.");
  }
  const passwords = args.remove || args.checkSharedData ? null : await readCredentials(people);
  const { pool } = await import("../src/infrastructure/database.js");
  try {
    const db = await pool.getConnection();
    try {
      await verifySchema(db);
      if (args.checkSharedData) {
        await inspectSharedData(db, people, args.confirmExistingTestData);
        return;
      }
      if (args.verify) {
        await ensureNoIdentityCollisions(
          db, people, database === "aluna", args.confirmExistingTestData,
        );
        await verifySeed(db, people, passwords);
        return;
      }
      const prepared = args.remove ? null : await prepareSeed(people, passwords);
      await db.beginTransaction();
      try {
        if (database === "aluna") {
          await inspectSharedData(db, people, args.confirmExistingTestData);
        } else {
          await ensureNoIdentityCollisions(db, people);
        }
        if (args.remove) {
          await assertSafeRemoval(db);
          for (const [table, count] of await removeOwnData(db)) {
            console.log(`${table}: ${count} datos sintéticos retirados.`);
          }
        } else {
          const { data, counts } = await seed(db, prepared);
          for (const [table, expected, inserted] of counts) {
            const column = table === "users" ? "id" : table === "account_profiles" ? "user_id" : "id";
            const prefix = table === "users" || table === "account_profiles"
              ? userIdPrefix
              : prefixForSeedTable(table);
            const [rows] = await db.execute(
              `SELECT COUNT(*) AS count FROM \`${table}\` WHERE \`${column}\` LIKE ?`,
              [`${prefix}%`],
            );
            if (Number(rows[0]?.count) < expected) {
              throw new Error(`Verificación fallida en ${table}: no están presentes todos los registros previstos.`);
            }
          }
          console.log("\nResumen de datos generados:");
          for (const [table, count] of tableCounts(data)) console.log(`- ${table}: ${count}`);
        }
        await db.commit();
      } catch (error) {
        await db.rollback();
        if (args.remove && (error.code === "ER_ROW_IS_REFERENCED_2" || error.errno === 1451)) {
          throw new Error("Retirada cancelada por una relación externa; se revirtió la transacción y no se modificaron los registros.");
        }
        throw error;
      }
    } finally {
      db.release();
    }
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(`Seed de evaluación detenido: ${error.message}`);
    process.exitCode = 1;
  });
}
