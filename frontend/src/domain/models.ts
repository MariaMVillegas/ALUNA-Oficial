export type Role = "student" | "professional" | "admin";
export interface User {
  idleSeconds?: number;
  sessionId?: string;
  firstName: string;
  lastName: string;
  emailVerified: boolean;
  approved: boolean;
  accessEnabled: boolean;
  invitationPending: boolean;
  demo: boolean;
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  phone?: string;
  career?: string;
  specialty?: string;
  license?: string;
  hasPhoto?: boolean;
}
export interface ProfessionalInformation {
  professionalDescription?: string | null;
  professionalHeadline?: string | null;
  professionalEducation?: string | null;
  professionalExperience?: string | null;
  professionalCareAreas?: string | null;
}
export interface DirectoryProfessional extends Pick<User, "id" | "name" | "specialty" | "license">, ProfessionalInformation {
  photoVersion?: string | null;
}
export interface Row {
  id: string;
  [key: string]: any;
}
export interface ContentItem extends Row {
  kind: "story" | "resource";
  title: string;
  category: string;
  published: boolean | number;
  body: string;
  url?: string | null;
  favorite: boolean;
  created_by?: string;
}
export interface PageResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  pages: number;
}
export interface MyAccount extends User, ProfessionalInformation {
  professionalDescription: string;
  professionalHeadline: string;
  photo: string | null;
}
export interface PublicPost {
  id: string;
  category: string;
  body: string;
  created_at: string;
}
export const activities = [
  "Respirar conscientemente",
  "Caminar",
  "Tomar agua",
  "Pausa de descanso",
];
export const questions = [
  "En las últimas dos semanas, ¿con qué frecuencia te has sentido sin ánimo?",
  "¿Con qué frecuencia te cuesta controlar la preocupación?",
  "¿Has tenido dificultad para concentrarte en tus actividades académicas?",
  "¿Sientes que cuentas con alguien cuando necesitas hablar?",
  "¿Tu descanso ha sido reparador durante la última semana?",
  "¿Has podido disfrutar de las actividades que normalmente te agradan?",
  "¿Te has sentido con energía suficiente para tus actividades cotidianas?",
  "¿Sientes que puedes pedir ayuda cuando la necesitas?",
];
export { formatDateTime as dateLabel } from "../i18n/formats";
export const statusLabel: Record<string, string> = {
  confirmed: "Confirmada",
  cancelled: "Cancelada",
  completed: "Completada",
  pending: "Pendiente",
  published: "Publicada",
  hidden: "Oculta",
};
