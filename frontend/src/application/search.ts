import { translate } from "../i18n";

export function normalizeSearch(value: string) {
  return value
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const sectionKeywords: Record<string, string> = {
  Inicio: "principal portada home panel resumen",
  Bienestar: "salud mental ánimo estado emocional cuestionario autocuidado",
  "Mis citas": "agenda cita horario reserva consulta sesión psicólogo psicóloga",
  Muro: "comunidad publicaciones posts mensajes foro",
  Cuentos: "cuento audio audios historia historias relatos narraciones escuchar",
  Recursos: "recurso materiales ejercicios guías herramientas actividades",
  Notificaciones: "notificación alertas avisos novedades",
  Configuración: "perfil cuenta ajustes preferencias contraseña",
  Ayuda: "soporte asistencia contacto preguntas frecuentes",
  Agenda: "cita citas horario reserva",
  "Consultas y alertas": "notificaciones avisos",
  Atención: "consulta sesión seguimiento",
  Moderación: "reportes denuncias publicaciones",
};

export type SearchRequest = { query: string; section?: string };

export function findSections(query: string, sections: readonly string[]) {
  const normalized = normalizeSearch(query);
  if (!normalized) return [];
  const terms = normalized.split(" ");

  return sections
    .flatMap((section) => {
      const label = normalizeSearch(section);
      const translatedLabel = normalizeSearch(translate(section, "qu"));
      const words = normalizeSearch(`${section} ${translatedLabel} ${sectionKeywords[section] ?? ""}`).split(" ");
      if (!terms.every((term) => words.some((word) => word.startsWith(term)))) return [];
      const rank = label === normalized || translatedLabel === normalized
        ? 0
        : label.includes(normalized) || translatedLabel.includes(normalized) ? 1 : 2;
      return [{ section, rank }];
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ section }) => section);
}
