import type { Role } from "../domain/models";
import type { ReactNode } from "react";

function repeat(count: number, render: (index: number) => ReactNode) {
  return Array.from({ length: count }, (_, index) => render(index));
}

function Block({ shape = "" }: { shape?: string }) {
  return <span className={`skeleton-line sk-block ${shape}`} />;
}

function Copy() {
  return <div className="sk-copy"><Block shape="sk-heading" /><Block shape="medium" /></div>;
}

function Fields() {
  return <div className="sk-stack">
    {repeat(3, i => <div className="sk-copy" key={i}><Block shape="short" /><Block shape="sk-field" /></div>)}
    <Block shape="sk-button" />
  </div>;
}

function PanelShape({ children }: { children: ReactNode }) {
  return <div className="soft-card live-panel"><Block shape="sk-heading" />{children}</div>;
}

function Toolbar() {
  return <div className="grid gap-3 sm:grid-cols-2"><Block shape="sk-field" /><Block shape="sk-field" /></div>;
}

// Only use styles available before the private page's JS and CSS arrive.
function PageShape({ page, role }: { page: string; role: Role }) {
  if (page.startsWith("Cuestionarios:") || page === "Cuestionario inicial")
    return <PanelShape>{layouts.question()}</PanelShape>;

  switch (page) {
    case "Inicio":
      return <div className="aluna-dashboard">
        <div className="dashboard-greeting"><div className="sk-stack">
          <Block shape="short" /><Copy /><Block shape="sk-button" />
        </div></div>
        {role === "student" && <PanelShape><Copy /><Block shape="sk-button" /></PanelShape>}
        {role === "admin" && layouts.metrics()}
        <div className={`dashboard-bento dashboard-bento-${role}`}>
          {role !== "admin" && <PanelShape>{layouts.overview()}</PanelShape>}
          <PanelShape><div className="dashboard-shortcuts">{repeat(4, i => <Block key={i} shape="sk-field" />)}</div></PanelShape>
          {role === "student" && <>
            <PanelShape>{layouts.chart()}</PanelShape>
            <PanelShape>{layouts.activity()}{layouts.overview()}</PanelShape>
          </>}
        </div>
      </div>;
    case "Mi perfil":
    case "Configuración":
      return <><Block shape="sk-heading" /><div className="grid gap-5 md:grid-cols-[1fr_3fr]">
        <PanelShape><Block shape="sk-photo" /><Copy /></PanelShape>
        <PanelShape><Toolbar /><Fields /></PanelShape>
      </div>{role === "admin" && <PanelShape>{table(3)}</PanelShape>}</>;
    case "Usuarios":
    case "Profesionales":
    case "Administradores":
      return <div className="account-manager"><PanelShape>
        {layouts.accountStats()}<Toolbar />{table(page === "Profesionales" ? 5 : 4)}
      </PanelShape></div>;
    case "Mis citas":
      return <><Block shape="sk-heading" /><Toolbar /><Block shape="sk-field" />
        <div className="aluna-columns">
          <PanelShape><Toolbar />{repeat(3, i => <div className="flex items-center gap-3" key={i}>
            <Block shape="sk-tile" /><Copy /><Block shape="sk-button" />
          </div>)}</PanelShape>
          <PanelShape><Block shape="sk-field" /><Copy /></PanelShape>
        </div></>;
    case "Agenda":
    case "Atención":
      return <><Toolbar /><PanelShape>{page === "Agenda" && <Fields />}{layouts.schedule()}</PanelShape></>;
    case "Pacientes":
      return <PanelShape><Block shape="sk-field" />{layouts.contacts()}</PanelShape>;
    case "Cuestionario":
    case "Cuestionarios":
      if (role === "professional") return <PanelShape><Block shape="sk-field" /><Toolbar />{layouts.responses()}</PanelShape>;
      return <><div className="soft-card sk-stack p-6"><Copy /><Block shape="medium" /></div>
        <Toolbar /><PanelShape><div className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-4">
          <Block shape="sk-tile" /><div className="min-w-0 flex-1"><Copy /></div><Block shape="sk-button" />
        </div></PanelShape>
        <div className="aluna-columns"><PanelShape><Copy /><Block shape="sk-button" /></PanelShape><PanelShape><Copy /><Block shape="sk-button" /></PanelShape></div>
      </>;
    case "Evaluaciones y seguimiento":
      return <><PanelShape><Toolbar />{layouts.records()}</PanelShape><PanelShape>{layouts.summaries()}</PanelShape></>;
    case "Gestión de cuestionarios":
      return <><PanelShape><Block shape="sk-button" />{layouts.records()}</PanelShape><PanelShape><Fields /></PanelShape></>;
    case "Bienestar":
      return <><Block shape="sk-field" /><div className="aluna-columns">
        <PanelShape><Fields /></PanelShape><PanelShape>{layouts.chart()}</PanelShape>
      </div></>;
    case "Actividades":
      return <PanelShape>{layouts.progress()}<div className="wellbeing-activities">
        {repeat(4, i => <div className="wellbeing-activity" key={i}><Block shape="sk-tile" /><Copy /></div>)}
      </div></PanelShape>;
    case "Muro":
      return <PanelShape><Toolbar />{layouts.posts()}</PanelShape>;
    case "Moderación":
      return <PanelShape>{layouts.records()}</PanelShape>;
    case "Recursos":
    case "Cuentos":
      return <PanelShape><Toolbar />{library(page === "Cuentos")}</PanelShape>;
    case "Notificaciones":
    case "Consultas y alertas":
      return <PanelShape><Toolbar />{layouts.notifications()}</PanelShape>;
    case "Búsqueda":
      return <PanelShape><Block shape="medium" />{layouts.results()}</PanelShape>;
    default:
      return <PanelShape><Copy /><Toolbar />{layouts.summaries()}</PanelShape>;
  }
}

export function WorkspaceFallback({ page, role }: { page: string; role: Role }) {
  return <div role="status" aria-busy="true" data-ui-state="loading">
    <span className="sr-only">Cargando…</span>
    <div className="aluna-skeleton-screen" aria-hidden="true" data-skeleton="workspace">
      <PageShape page={page} role={role} />
    </div>
  </div>;
}
export function SkeletonRows({ columns }: { columns: number }) {
  return repeat(4, i => <tr key={i} className="sk-row" aria-hidden="true">
    {repeat(columns, j => <td key={j}><Block shape={j === columns - 1 ? "sk-button" : "medium"} /></td>)}
  </tr>);
}

function table(columns: number) {
  return <div className="live-scroll"><table><tbody><SkeletonRows columns={columns} /></tbody></table></div>;
}

function library(story: boolean) {
  return <div className="rf21-grid">{repeat(6, i => <div key={i} className="rf21-card">
    <Block shape="sk-cover" />
    <div className="catalog-card-content">
      <Block shape="short" /><Block shape="sk-heading" /><Block /><Block shape="medium" />
      <Block shape={story ? "sk-field" : "sk-button"} />
    </div>
  </div>)}</div>;
}

function stats(accounts: boolean) {
  return <div className={accounts ? "account-stats" : "dashboard-metrics"}>
    {repeat(4, i => <div className={accounts ? "account-stat" : "dashboard-metric"} key={i}>
      <Block shape="sk-tile" /><Copy />
    </div>)}
  </div>;
}

function appointment(featured: boolean) {
  return <div className={featured ? "student-appointment student-appointment-featured" : "student-appointment"}>
    {featured && <Block shape="short" />}
    <div className="student-appointment-overview">
      <div className="student-appointment-person"><Block shape="sk-avatar" /><Copy /></div>
      <div className="student-appointment-schedule"><Copy /></div>
    </div>
    <Block shape="medium" /><Block shape="sk-button" />
  </div>;
}

const layouts = {
  resources: () => library(false),
  stories: () => library(true),
  accountStats: () => stats(true),
  metrics: () => stats(false),
  responses: () => table(6),
  recipients: () => table(5),
  form: Fields,
  invitation: () => <>
    <Block shape="medium" />
    <div className="otp-inputs">{repeat(6, i => <Block key={i} shape="sk-field" />)}</div>
    <Block shape="short" /><Block shape="sk-button" />
  </>,
  question: () => <>
    <Copy /><Block /><Block shape="sk-heading" />
    {repeat(3, i => <Block key={i} shape="sk-field" />)}
    <div className="live-actions"><Block shape="sk-button" /><Block shape="sk-button" /></div>
  </>,
  account: () => <div className="account-layout">
    <div className="account-summary"><Block shape="sk-photo" /><Block shape="sk-button" /><Copy /></div>
    <div className="soft-card p-5"><Fields /></div>
  </div>,
  publicPosts: () => <div className="mt-6 grid gap-4 sm:grid-cols-2">
    {repeat(2, i => <div className="soft-card sk-stack p-6" key={i}><Copy /><Block /><Block shape="medium" /></div>)}
  </div>,
  posts: () => repeat(2, i => <div className="live-row community-post sk-stack" key={i}>
    <Copy /><Block /><Block shape="medium" /><div className="live-actions"><Block shape="sk-button" /><Block shape="sk-button" /></div>
  </div>),
  notifications: () => repeat(3, i => <div className="live-row notification-row" key={i}>
    <Block shape="sk-tile" /><div className="sk-copy"><Copy /><Block shape="short" /></div><Block shape="sk-button" />
  </div>),
  directory: () => <div className="directory-grid">{repeat(4, i => <div className="directory-card" key={i}>
    <div className="directory-identity"><Block shape="sk-portrait" /><Copy /></div>
    <Block /><Block shape="medium" /><Block shape="sk-agenda" />
  </div>)}</div>,
  agenda: () => <Block shape="sk-agenda" />,
  slots: () => <div className="appointment-calendar booking-dates">{repeat(4, i => <Block key={i} shape="sk-date" />)}</div>,
  people: () => <div className="booking-people-list">{repeat(3, i => <div className="booking-person" key={i}>
    <Block shape="sk-tile" /><div className="booking-person-name"><Copy /></div>
    <div className="booking-person-actions"><Block shape="sk-button" /><Block shape="sk-button" /></div>
  </div>)}</div>,
  upcoming: () => appointment(true),
  appointments: () => appointment(false),
  weeklySummary: () => <div className="mb-4 flex h-6 items-center"><Block shape="short" /></div>,
  moderationPost: () => <div className="live-row sk-stack min-h-36"><Copy /><Block shape="sk-button" /></div>,
  moderationQueue: () => <div className="aluna-empty"><Block shape="medium" /></div>,
  schedule: () => repeat(2, i => <div key={i} className="live-row appointment-item sk-stack"><Copy /><Block /><Block shape="sk-button" /></div>),
  questionnaires: () => <div className="student-questionnaire-catalog">
    <Block shape="student-questionnaire-icon" />
    <div className="student-questionnaire-summary"><Copy /><Block shape="short" /></div>
    <Block shape="sk-button" />
  </div>,
  record: () => <div className="student-questionnaire-record"><Block shape="sk-tile" /><Copy /><Block shape="sk-button" /></div>,
  overview: () => repeat(2, i => <div className="dashboard-list-row" key={i}><Block shape="sk-tile" /><Copy /></div>),
  chart: () => <Block shape="sk-chart" />,
  progress: () => <><Block shape="medium" /><Block /></>,
  activity: () => <><Block shape="short" /><Block shape="sk-field" /></>,
  action: () => <Block shape="sk-button" />,
  records: () => repeat(3, i => <div className="live-row evaluation-history" key={i}><Copy /><Block shape="sk-button" /></div>),
  results: () => repeat(3, i => <div className="live-row sk-stack" key={i}><Copy /><Block shape="sk-button" /></div>),
  contacts: () => repeat(3, i => <div className="live-row" key={i}><Copy /></div>),
  summaries: () => repeat(3, i => <Block key={i} shape="medium" />),
};

export type SkeletonVariant = keyof typeof layouts;

export function SkeletonScreen({ variant }: { variant: SkeletonVariant }) {
  return <div className="aluna-skeleton-screen" aria-hidden="true" data-skeleton={variant}>
    {layouts[variant]()}
  </div>;
}

