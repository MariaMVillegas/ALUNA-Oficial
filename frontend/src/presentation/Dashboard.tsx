import {
  ArrowRight, Bell, BookOpen, CalendarDays, ClipboardList, Heart, ShieldCheck, UsersRound,
} from "lucide-react";
import { useLoad } from "../application/hooks";
import { currentUser, dataService } from "../application/services";
import { activities, dateLabel, type Role } from "../domain/models";
import { dayInLima, formatDate, parseDateTime, wallDate } from "../i18n/formats";
import { RegionalFormats } from "./Accessibility";
import { QuestionnaireCard } from "./Questionnaires";
import { MoodTrend, moodLabels } from "./MoodTrend";
import { Empty, Feedback, ReadFeedbackGroup, Panel, StatusBadge } from "./ui";

type Navigate = (page: string) => void;
const quickLinks = {
  student: [["Bienestar", Heart], ["Mis citas", CalendarDays], ["Recursos", BookOpen], ["Cuentos", BookOpen]],
  professional: [["Agenda", CalendarDays], ["Pacientes", UsersRound], ["Atención", ClipboardList], ["Consultas y alertas", Bell]],
  admin: [["Usuarios", UsersRound], ["Profesionales", UsersRound], ["Administradores", ShieldCheck], ["Moderación", ClipboardList]],
} as const;
const metricLabels: Record<string, string> = {
  students: "Usuarios", professionals: "Profesionales", admins: "Administradores",
  pending: "Publicaciones pendientes", upcoming: "Próximas citas",
};

function Upcoming({ role, navigate, count }: { role: "student" | "professional"; navigate: Navigate; count?: number }) {
  const appointments = useLoad(async () =>
    (await dataService.appointmentsPage({ page: 1, pageSize: 5, q: "", status: "confirmed" })).items,
  );
  const upcoming = appointments.data
    ?.filter((item) => item.status === "confirmed" && parseDateTime(item.starts_at).getTime() >= Date.now())
    .sort((a, b) => parseDateTime(a.starts_at).getTime() - parseDateTime(b.starts_at).getTime());
  return (
    <Panel title="Próximas citas" className="bento-appointments">
      {count !== undefined && <span className="aluna-category dashboard-count">{count} <span>Citas programadas</span></span>}
      <Feedback state={appointments} context="Próximas citas" skeleton="overview" />
      {appointments.data && <Empty items={upcoming ?? []} message="No tienes próximas citas." />}
      {upcoming?.slice(0, 3).map((item) => (
        <div className="dashboard-list-row" key={item.id}>
          <span className="aluna-icon-tile"><CalendarDays size={20} aria-hidden="true" /></span>
          <div>
            <strong translate="no">{role === "student" ? item.professional_name : item.student_name}</strong>
            <p>{dateLabel(item.starts_at)} · {item.modality}</p>
          </div>
          <StatusBadge status={item.status} />
        </div>
      ))}
      <button className="aluna-link-button" onClick={() => navigate(role === "student" ? "Mis citas" : "Agenda")}>
        {role === "student" ? "Mis citas" : "Abrir agenda"} <ArrowRight size={16} aria-hidden="true" />
      </button>
    </Panel>
  );
}

function StudentOverview({ navigate }: { navigate: Navigate }) {
  const moods = useLoad(() => dataService.list("moods"));
  const completions = useLoad(() => dataService.list("activities"));
  const catalog = useLoad(async () =>
    (await dataService.contentPage({ page: 1, pageSize: 12, q: "", kind: "resource" })).items,
  );
  const latest = moods.data?.[0];
  const activitiesToday = completions.data?.filter((item) => item.day === dayInLima(new Date()));
  const nextActivity = activitiesToday && activities.find((activity) => !activitiesToday.some((item) => item.activity === activity));
  const resources = catalog.data?.filter((item) => item.published && item.kind === "resource").slice(0, 3);
  return (
    <>
      <Panel title="Tu bienestar" className="bento-mood">
        <Feedback state={moods} context="Tu bienestar" skeleton="chart" />
        {latest && <p className="dashboard-last-mood">Último estado de ánimo <strong>{moodLabels[Number(latest.mood) - 1]}</strong></p>}
        {moods.data && <MoodTrend rows={moods.data} />}
        <button className="aluna-link-button" onClick={() => navigate("Bienestar")}>Registrar mi ánimo <ArrowRight size={16} aria-hidden="true" /></button>
      </Panel>
      <Panel title="Actividades y recursos" className="bento-resources">
        <Feedback state={completions} context="Actividades" skeleton="activity" />
        {activitiesToday && <div className="dashboard-activity-count"><strong>{activitiesToday.length}</strong><span>Actividades realizadas hoy</span></div>}
        {nextActivity && <button className="dashboard-suggestion" onClick={() => navigate("Actividades")}>
          <Heart size={18} aria-hidden="true" /><span><small>Actividad sugerida</small><strong>{nextActivity}</strong></span><ArrowRight size={15} aria-hidden="true" />
        </button>}
        <Feedback state={catalog} context="Recursos" skeleton="overview" />
        {catalog.data && <Empty items={resources ?? []} message="Todavía no hay recursos publicados." />}
        {resources?.map((item) => <div className="dashboard-list-row" key={item.id}><span className="aluna-icon-tile"><BookOpen size={18} aria-hidden="true" /></span><div><strong translate="no">{item.title}</strong><p>{item.category}</p></div></div>)}
        <button className="aluna-link-button" onClick={() => navigate("Recursos")}>Explorar recursos <ArrowRight size={16} aria-hidden="true" /></button>
      </Panel>
    </>
  );
}

function WallPreview({ navigate }: { navigate: Navigate }) {
  const wall = useLoad(dataService.publicPosts, [], true);
  const latest = wall.data?.[0];
  const feedback = <Feedback state={wall} context="Muro" />;
  if (!latest) return feedback;
  return <Panel title="Muro de la comunidad">
    {feedback}
    <small>{wallDate(latest.created_at)}</small>
    <p translate="no" className="live-content line-clamp-3">{latest.body}</p>
    <button className="aluna-link-button" onClick={() => navigate("Muro")}>Muro <ArrowRight size={16} aria-hidden="true" /></button>
  </Panel>;
}

export function Dashboard({ role, navigate }: { role: Role; navigate: Navigate }) {
  const metrics = useLoad(() => dataService.dashboard(), [role], role === "admin");
  const entries = Object.entries(metrics.data ?? {}).filter(([key]) => key !== "upcoming" && metricLabels[key]);
  return (
    <div className="aluna-dashboard">
      <header className="dashboard-greeting">
        <div>
          <time dateTime={dayInLima(new Date())}>{formatDate(new Date())}</time>
          <h1>{`Bienvenido/a, ${currentUser?.name || ""}`}</h1>
          <p>{role === "student" ? "Tu espacio de bienestar, a tu ritmo." : role === "professional" ? "Acompañamiento y seguimiento" : "Gestión de la plataforma"}</p>
          <button className="aluna-button-primary" onClick={() => navigate(role === "student" ? "Bienestar" : role === "professional" ? "Agenda" : "Moderación")}>
            {role === "student" ? "Registrar mi ánimo" : role === "professional" ? "Abrir agenda" : "Ir a moderación"} <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
        <img src="/aluna/banner.png" alt="" width="666" height="222" />
      </header>
      <ReadFeedbackGroup>
      {role === "student" && <QuestionnaireCard navigate={navigate} />}
      <Feedback state={metrics} context={role === "admin" ? "Inicio" : "Citas programadas"} skeleton={role === "admin" ? "metrics" : undefined} />
      {!!entries.length && <div className="dashboard-metrics">
        {entries.map(([key, count]) => {
          const Icon = key === "upcoming" ? CalendarDays : key === "pending" ? ClipboardList : UsersRound;
          return <article className="dashboard-metric" key={key}>
            <span className="aluna-icon-tile"><Icon size={20} aria-hidden="true" /></span>
            <div><p>{metricLabels[key]}</p><strong>{Number(count) || 0}</strong></div>
          </article>;
        })}
      </div>}
      <div className={`dashboard-bento dashboard-bento-${role}`}>
        {role !== "admin" && <Upcoming role={role} navigate={navigate} count={metrics.data?.upcoming} />}
        <Panel title="Accesos rápidos" className="bento-shortcuts">
          <div className="dashboard-shortcuts">
            {quickLinks[role].map(([label, Icon]) => <button key={label} onClick={() => navigate(label)}><Icon size={20} aria-hidden="true" /><span>{label}</span><ArrowRight size={15} aria-hidden="true" /></button>)}
          </div>
        </Panel>
        {role === "student" && <StudentOverview navigate={navigate} />}
      </div>
      {role === "professional" && <WallPreview navigate={navigate} />}
      </ReadFeedbackGroup>
      <details className="dashboard-locales"><summary>Formatos regionales</summary><RegionalFormats /></details>
    </div>
  );
}
