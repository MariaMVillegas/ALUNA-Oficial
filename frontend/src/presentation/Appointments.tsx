import { Navigation, confirmDiscard, useViewState, Back, useExitGuard, useFormChanges } from "./navigation";
import { WeeklySchedule } from "./WeeklySchedule";
import { SkeletonScreen } from "./Skeletons";
import { useContext, useEffect, useRef, useState, type SubmitEvent } from "react";
import { Tabs, TabItem, type TabsRef } from "flowbite-react";
import { ArrowLeft, ArrowRight, CalendarDays, CalendarPlus, Check, ChevronDown, Clock, History, Search, ShieldCheck, UserRound, Video } from "lucide-react";
import { dataService, currentUser } from "../application/services";
import { HttpError } from "../infrastructure/http";
import { useLoad, useAction } from "../application/hooks";
import { dateLabel, type DirectoryProfessional, type Role, type Row } from "../domain/models";
import { dayInLima, formatDate, formatTime, parseDateTime } from "../i18n/formats";
import { normalizeSearch } from "../application/search";
import { Panel, Field, Feedback, Empty, Confirm, Pagination, StatusBadge } from "./ui";
import { ProfessionalDirectory, ProfessionalProfile, Portrait } from "./ProfessionalDirectory";
import "./student-appointments.css";

const weekday = new Intl.DateTimeFormat("es-PE", { weekday: "short", timeZone: "America/Lima" });
const bookingSteps = ["Profesional", "Horario", "Confirmación"] as const;

type BookingReceipt = { name: string; schedule: string; modality: string };

function Booking({ professional, setProfessional, slots, action, refresh, goUpcoming, onProfileView, onBooked }: {
  onBooked: (receipt: BookingReceipt) => void;
  professional: string;
  setProfessional: (id: string) => void;
  slots: ReturnType<typeof useLoad<Row[]>>;
  action: ReturnType<typeof useAction>;
  refresh: () => Promise<void>;
  goUpcoming: () => void;
  onProfileView: (open: boolean) => void;
}) {
  const professionals = useLoad(() => dataService.professionals());
  const [directoryOpen, setDirectoryOpen] = useViewState("Appointments.directoryOpen", false, true);
  const [profileId, setProfileId] = useViewState("Appointments.profileId", "", true);
  const profileTrigger = useRef<HTMLElement | null>(null);
  const [search, setSearch] = useViewState("booking.search", "");
  const [specialty, setSpecialty] = useViewState("Appointments.specialty", "");
  const [day, setDay] = useViewState("Appointments.day", "");
  const [slot, setSlot] = useViewState("Appointments.slot", "");
  const [motive, setMotive] = useState("");
  const [invalidMotive, setInvalidMotive] = useState(false);
  const nav = useContext(Navigation);
  const [confirmation, setConfirmation] = useViewState("booking.confirm", false, true);
  const step = !professional ? 0 : confirmation && motive ? 2 : 1;
  useExitGuard((target) => !!motive && target?.fields.get("Appointments.professional") !== professional, next => {
    if (confirmDiscard()) { setMotive(""); next(); }
  });
  const stepHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!directoryOpen) return;
    const reload = () => { void professionals.reload(); };
    void professionals.reload();
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [directoryOpen]);

  const people = professionals.data ?? [];
  const person = people.find((candidate) => candidate.id === professional);
  const viewed = people.find((candidate) => candidate.id === profileId);
  useEffect(() => {
    onProfileView(!!viewed);
    if (profileId && professionals.data && !viewed) {
      setProfileId("");
      onProfileView(false);
    }
  }, [profileId, viewed, professionals.data, onProfileView]);
  const specialties = [...new Set(people.flatMap((candidate) => candidate.specialty ? [candidate.specialty] : []))];
  const matches = people.filter((candidate) => normalizeSearch(candidate.name).includes(normalizeSearch(search))
    && (!specialty || specialty === candidate.specialty));
  const available = (slots.data ?? []).filter((item) => item.professional_id === professional
    && parseDateTime(item.starts_at).getTime() > Date.now());
  const dates = new Map(available.map((item) => {
    const date = parseDateTime(item.starts_at);
    return [dayInLima(date), date];
  }));
  const currentDay = dates.has(day) ? day : "";
  const hours = available.filter((item) => !currentDay || dayInLima(parseDateTime(item.starts_at)) === currentDay);
  const selection = hours.find((item) => item.id === slot);

  function move(next: number) {
    if (next === 2 || confirmation) setConfirmation(next === 2);
    requestAnimationFrame(() => stepHeading.current?.focus());
  }

  function choose(candidate: DirectoryProfessional) {
    setProfessional(candidate.id);
    setDay("");
    setSlot("");
    move(1);
  }

  function changeProfessional() {
    if (motive && !confirmDiscard()) return;
    setMotive("");
    if (nav) nav.list(); else setProfessional("");
    setInvalidMotive(false);
    requestAnimationFrame(() => document.getElementById("booking-professionals-title")?.focus());
  }

  function showProfile(candidate: DirectoryProfessional) {
    profileTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setProfileId(candidate.id);
    onProfileView(true);
    void professionals.reload();
  }

  function closeProfile() {
    setProfileId("");
    onProfileView(false);
    requestAnimationFrame(() => profileTrigger.current?.focus());
  }

  function submitBooking(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selection || !person || action.busy || slots.loading) return;
    const source = event.nativeEvent.submitter;
    const data = new FormData(event.currentTarget);
    void action.run(async () => {
      try {
        await dataService.add("appointments", { slot_id: selection.id, motive: data.get("motive") });
      } catch (error) {
        if (error instanceof HttpError) {
          if (error.status === 404 || error.status === 409) {
            setSlot("");
            setDay("");
            move(1);
            void slots.reload();
            throw new Error(error.message === "Ya tienes una cita en ese horario."
              ? "Ya tienes una cita en ese horario. Elige otra hora."
              : "Ese horario ya no está disponible. Elige otro.");
          }
          if (error.retryable) {
            throw new Error("No pudimos confirmar la reserva. Revisa Próximas citas antes de volver a intentarlo.");
          }
        }
        throw error;
      }
      onBooked({ name: person.name, schedule: dateLabel(selection.starts_at), modality: selection.modality });
      setSlot("");
      setDay("");
      if (nav) nav.list(); else setProfessional("");
      setMotive("");
      void refresh();
      goUpcoming();
    }, "Cita reservada.", "success", source ?? undefined);
  }

  const profile = viewed && <ProfessionalProfile key={viewed.id} person={viewed} slots={slots} back={closeProfile}
    onSelect={(item) => {
      setProfessional(viewed.id);
      setDay(item ? dayInLima(parseDateTime(item.starts_at)) : "");
      setSlot(item?.id ?? "");
      setDirectoryOpen(false);
      setProfileId("");
      onProfileView(false);
      move(1);
    }} />;

  if (directoryOpen) return <>{profile}<div hidden={!!viewed}><div className="booking-directory">
    <button type="button" className="booking-secondary" onClick={() => setDirectoryOpen(false)}>
      <ArrowLeft size={16} aria-hidden="true" /> Volver a la reserva
    </button>
    <ProfessionalDirectory professionals={professionals} slots={slots} onProfile={showProfile} />
  </div></div></>;

  return <>{profile}<div hidden={!!viewed}><div className="student-booking">
    {step !== 0 && person ? <section className="booking-card booking-profile">
      <div className="booking-person">
        <Portrait person={person} className="booking-portrait booking-portrait-large" />
        <div className="booking-person-name" translate="no">
          <strong>{person.name}</strong><small>{person.specialty}</small>
        </div>
      </div>
      {person.license && <p><strong>Colegiatura</strong> <span translate="no">{person.license}</span></p>}
      <button type="button" className="booking-secondary" onClick={changeProfessional} disabled={action.busy}>
        <ArrowLeft size={16} aria-hidden="true" /> Cambiar profesional
      </button>
    </section> : <section className="booking-card booking-people" aria-labelledby="booking-professionals-title">
      <header className="booking-people-heading">
        <span className="aluna-icon-tile"><UserRound size={21} aria-hidden="true" /></span>
        <div><h2 id="booking-professionals-title" tabIndex={-1}>Profesionales disponibles</h2>
          <p>Conoce a nuestro equipo y agenda tu cita</p></div>
      </header>
      <div className="booking-filters">
        <label>
          <span className="sr-only">Especialidad</span>
          <select value={specialty} onChange={(event) => setSpecialty(event.target.value)}>
            <option value="">Todas las especialidades</option>
            {specialties.map((value) => <option key={value} translate="no">{value}</option>)}
          </select>
        </label>
        <label className="booking-search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Buscar por nombre o apellido</span>
          <input type="search" value={search} placeholder="Buscar por nombre o apellido…" onChange={(event) => setSearch(event.target.value)} />
        </label>
      </div>
      <Feedback state={professionals} context="Profesionales" skeleton="people" />
      {professionals.data && <Empty items={matches}
        message="No hay profesionales disponibles." filteredMessage="No se encontraron profesionales con estos filtros."
        reset={search || specialty ? () => { setSearch(""); setSpecialty(""); } : undefined} />}
      {!!matches.length && <ul className="booking-people-list">
        {matches.map((candidate) => {
          return <li className="booking-person" key={candidate.id}>
            <Portrait person={candidate} className="booking-portrait" />
            <div className="booking-person-name" translate="no"><strong>{candidate.name}</strong>{candidate.specialty && <small>{candidate.specialty}</small>}</div>
            <div className="booking-person-actions"><button type="button" className="booking-secondary"
              aria-describedby={`booking-person-${candidate.id}`} onClick={() => showProfile(candidate)}>Ver perfil</button>
            <button type="button" className="booking-secondary"
              aria-describedby={`booking-person-${candidate.id}`} onClick={() => choose(candidate)} disabled={action.busy}>
              Seleccionar
            </button></div>
            <span className="sr-only" translate="no" id={`booking-person-${candidate.id}`}>{candidate.name}</span>
          </li>;
        })}
      </ul>}
      {!!people.length && <button type="button" className="directory-link" onClick={() => setDirectoryOpen(true)} disabled={action.busy}>
        Ver directorio de profesionales <ArrowRight size={16} aria-hidden="true" />
      </button>}
    </section>}

    <section className="booking-card booking-process" aria-labelledby="booking-process-title">
      <header><h2 id="booking-process-title">Reserva tu cita</h2></header>
      <ol className="booking-steps" aria-label="Pasos de la reserva">
        {bookingSteps.map((label, index) => <li key={label} aria-current={index === step ? "step" : undefined} data-complete={index < step}>
          <span className="booking-step-number" aria-hidden="true">{index < step ? <Check size={16} /> : index + 1}</span><span>{label}</span>
        </li>)}
      </ol>

      {step === 0 && <>
        <h3 ref={stepHeading} tabIndex={-1}>Selecciona a tu profesional</h3>
        <div className="booking-placeholder"><UserRound size={24} aria-hidden="true" /><p>Selecciona un profesional para continuar.</p></div>
        <aside className="booking-privacy">
          <ShieldCheck size={21} aria-hidden="true" />
          <div><strong>Confidencialidad</strong><p>Respeta la confidencialidad y las normas de convivencia de ALUNA.</p></div>
        </aside>
        <div className="booking-actions">
          <Back />
        </div>
      </>}

      {step === 1 && <>
        <h3 ref={stepHeading} tabIndex={-1}>Elige un horario</h3>
        <Feedback state={slots} context="Disponibilidad" skeleton="slots" />
        {!hours.length && nav?.previousField("Appointments.profileId") === professional && <Back />}
        {!!dates.size && <fieldset className="appointment-picker">
          <legend>Calendario de disponibilidad</legend>
          <div className="appointment-calendar booking-dates">
            <button type="button" aria-pressed={!currentDay} onClick={() => { setDay(""); setSlot(""); }}>Todas las fechas</button>
            {[...dates].sort(([a], [b]) => a.localeCompare(b)).map(([key, date]) => <button type="button" key={key}
              aria-pressed={currentDay === key} aria-label={formatDate(date)} onClick={() => { setDay(key); setSlot(""); }}>
              <span>{weekday.format(date)}</span><strong>{formatDate(date).slice(0, 5)}</strong>
            </button>)}
          </div>
        </fieldset>}
        {slots.data && !slots.loading && !slots.error && !hours.length && <p className="aluna-empty" role="status">No hay horarios disponibles. Prueba otra fecha o profesional.</p>}
        {!!hours.length && <form className="booking-form" onSubmit={(event) => {
          event.preventDefault();
          if (person && selection && !slots.loading && !slots.error) move(2);
        }}>
          <Field label="Horarios disponibles">
            <select name="slot_id" required value={selection?.id ?? ""} onChange={(event) => setSlot(event.target.value)}>
              <option value="" disabled>Elige un profesional y horario</option>
              {hours.map((item) => <option key={item.id} value={item.id}>
                {formatDate(parseDateTime(item.starts_at))} {formatTime(parseDateTime(item.starts_at))} · {item.modality}
              </option>)}
            </select>
          </Field>
          <Field label="Motivo de la cita"><input name="motive" aria-describedby={invalidMotive ? "motive-error motive-help" : "motive-help"}
            aria-invalid={invalidMotive} value={motive}
            onChange={(event) => { setMotive(event.target.value); setInvalidMotive(false); }}
            onInvalid={(event) => { event.preventDefault(); setInvalidMotive(true); event.currentTarget.focus(); }}
            pattern=".*\S.*" maxLength={500} required /></Field>
          {invalidMotive && <p className="auth-field-error" id="motive-error" role="alert">Escribe brevemente el motivo de tu cita.</p>}
          <p id="motive-help" className="text-sm text-muted">Describe brevemente de qué te gustaría conversar. Evita compartir datos personales innecesarios.</p>
          <div className="booking-actions">
            <Back />
            <button className="aluna-button-primary" disabled={!person || !selection || slots.loading || !!slots.error}>Continuar a confirmación <ArrowRight size={16} aria-hidden="true" /></button>
          </div>
        </form>}
      </>}

      {step === 2 && <>
        <h3 ref={stepHeading} tabIndex={-1}>Revisa tu cita</h3>
        {selection && person ? <dl className="booking-summary">
          <div><dt>Profesional</dt><dd translate="no">{person.name}</dd></div>
          <div><dt>Horario</dt><dd>{dateLabel(selection.starts_at)}</dd></div>
          <div><dt>Modalidad</dt><dd>{selection.modality}</dd></div>
          <div><dt>Motivo de la cita</dt><dd translate="no">{motive}</dd></div>
        </dl> : <p className="aluna-empty">El horario seleccionado ya no está disponible.</p>}
        <form onSubmit={submitBooking}>
          <input type="hidden" name="motive" value={motive} />
          <div className="booking-actions">
            <button type="button" className="booking-secondary" disabled={action.busy} onClick={() => move(1)}><ArrowLeft size={16} aria-hidden="true" /> Volver</button>
            <button className="aluna-button-primary" disabled={action.busy || slots.loading || !selection || !person}>Confirmar reserva <Check size={16} aria-hidden="true" /></button>
          </div>
        </form>
      </>}
    </section>
  </div></div></>;
}

const calendarMonth = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" });
const calendarWeekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function AppointmentCalendar({ appointments }: { appointments: Row[] }) {
  const months = new Map<string, Set<number>>();
  for (const item of appointments) {
    const date = dayInLima(parseDateTime(item.starts_at));
    const month = date.slice(0, 7);
    const days = months.get(month) ?? new Set<number>();
    days.add(Number(date.slice(-2)));
    months.set(month, days);
  }
  return [...months].map(([month, markedDays]) => {
    const [year, number] = month.split("-").map(Number);
    const first = new Date(Date.UTC(year, number - 1, 1));
    const offset = (first.getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
    const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, index) => {
      const day = index - offset + 1;
      return day > 0 && day <= days ? day : null;
    });
    return <table className="student-calendar-month" key={month}>
      <caption>{calendarMonth.format(first)}</caption>
      <thead><tr>{calendarWeekdays.map((day) => <th scope="col" key={day}>{day}</th>)}</tr></thead>
      <tbody>{Array.from({ length: cells.length / 7 }, (_, week) => (
        <tr key={week}>{cells.slice(week * 7, week * 7 + 7).map((day, index) => (
          <td key={index}>{day !== null && <span className={markedDays.has(day) ? "has-appointment" : undefined}>{day}{markedDays.has(day) && <span className="sr-only">, cita programada</span>}</span>}</td>
        ))}</tr>
      ))}</tbody>
    </table>;
  });
}

function StudentAppointmentCard({ appointment, featured, busy, cancel }: {
  appointment: Row;
  featured?: boolean;
  busy: boolean;
  cancel: () => void;
}) {
  const Modality = appointment.modality === "Videollamada" ? Video : CalendarDays;
  return (
    <article className={`student-appointment ${featured ? "student-appointment-featured" : ""}`}>
      {featured && <span className="aluna-category">Tu próxima sesión</span>}
      <div className="student-appointment-overview">
        <div className="student-appointment-person">
          <span className="avatar large" aria-hidden="true">{String(appointment.professional_name ?? "").trim().charAt(0) || <UserRound size={20} />}</span>
          <div><h3 translate="no">{appointment.professional_name}</h3><StatusBadge status={appointment.status} /></div>
        </div>
        <div className="student-appointment-schedule">
          <p><CalendarDays size={17} aria-hidden="true" /> {dateLabel(appointment.starts_at)}</p>
          <p><Modality size={17} aria-hidden="true" /> {appointment.modality}</p>
        </div>
      </div>
      {appointment.motive && <p>{appointment.motive}</p>}
      {appointment.location && <p>{appointment.location}</p>}
      {appointment.status === "confirmed" && <div className="live-actions"><button disabled={busy} onClick={cancel}>Cancelar cita</button></div>}
    </article>
  );
}
export function Appointments({
  role,
  care = false,
}: {
  role: Role;
  care?: boolean;
}) {
  const [page, setPage] = useViewState("Appointments.page", 1);
  const [query, setQuery] = useViewState("Appointments.query", "");
  const [search, setSearch] = useViewState("Appointments.search", "");
  const [status, setStatus] = useViewState("Appointments.status", "");
  const list = useLoad(
    () => dataService.appointmentsPage({ page, pageSize: 25, q: search, status }),
    [page, search, status],
  );
  const [professional, setProfessional] = useViewState("Appointments.professional", "", true);
  const slots = useLoad(() => care ? Promise.resolve([]) : dataService.slots(professional), [care, professional]);
  const action = useAction();
  const [cancel, setCancel] = useState<Row | null>(null),
    [selected, setSelected] = useViewState<string | null>("Appointments.selected", null, true);
  const manual = useFormChanges();
  const [tab, setTab] = useViewState("booking.tab", 0);
  const tabs = useRef<TabsRef>(null);
  const [viewingProfile, setViewingProfile] = useState(false);
  const [receipt, setReceipt] = useState<BookingReceipt>();
  const tabRegion = useRef<HTMLDivElement>(null);
  const clearFilters = search || status ? () => {
    setQuery(""); setSearch(""); setStatus(""); setPage(1);
  } : undefined;
  const isStudent = role === "student" && !care;
  const rows = list.data?.items ?? [];
  useEffect(() => {
    if (query === search) return;
    const timeout = window.setTimeout(() => {
      setPage(1);
      setSearch(query);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [query]);
  useEffect(() => {
    if (list.data && page > list.data.pages) setPage(list.data.page);
  }, [list.data, page]);
  const tabButtons = () => Array.from(tabRegion.current?.querySelector('[role="tablist"]')
    ?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
  useEffect(() => {
    const active = tabRegion.current?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]');
    if (active) active.tabIndex = 0;
  }, [isStudent]);
  function showTab(index: number) {
    tabs.current?.setActiveTab(index);
    requestAnimationFrame(() => {
      const buttons = tabButtons();
      buttons.forEach((button, position) => { button.tabIndex = position === index ? 0 : -1; });
      buttons[index]?.focus();
    });
  }
  const upcoming = isStudent ? rows
    .filter((item) => item.status === "confirmed" && parseDateTime(item.starts_at).getTime() >= Date.now())
    .sort((a, b) => parseDateTime(a.starts_at).getTime() - parseDateTime(b.starts_at).getTime()) : [];
  const [next, ...others] = upcoming;
  const refresh = () => {
    void list.reload({ feedback: true });
    void slots.reload();
  };
  const renderStudentCard = (item: Row, featured = false) => (
    <StudentAppointmentCard key={item.id} appointment={item} featured={featured} busy={action.busy} cancel={() => setCancel(item)} />
  );
  if (selected) return <Notes id={selected} key={selected} close={() => setSelected(null)} />;
  return (
    <div className={`appointments-page ${isStudent ? "student-appointments" : ""}`}>
      {isStudent ? <header className="student-booking-hero">
        <div className="booking-hero-copy">
          <span className="booking-hero-icon"><CalendarDays size={30} aria-hidden="true" /></span>
          <div><h1>{viewingProfile ? "Perfil del especialista" : "Mis citas"}</h1>
            <p>{viewingProfile ? "Conoce el perfil profesional y agenda tu cita." : "Agenda tu acompañamiento psicológico y cuida de tu bienestar"}</p></div>
        </div>
        <img src="/aluna/hero.png" alt="" width="636" height="714" />
      </header> : <header className="aluna-page-intro">
        <div>
        <h1>{care ? "Atención profesional" : role === "student" ? "Mis citas" : "Agenda profesional"}</h1>
        <p>{role === "student" ? "Encuentra un horario y consulta tus próximas citas." : "Gestiona tu disponibilidad y las sesiones programadas."}</p>
        </div>
      </header>}
      {isStudent && receipt && action.notice === "Cita reservada." ? (
        <div className="live-success flex-col break-words" role="status">
          <strong>Cita reservada.</strong>
          <p>Has dado un paso importante para cuidar tu bienestar.</p>
          <p><span translate="no">{receipt.name}</span> · {receipt.schedule} · {receipt.modality}</p>
          <p>Puedes consultar los detalles en Mis citas.</p>
        </div>
      ) : <Feedback state={action} />}
      <div className="live-actions">
        <Field label="Buscar cita">
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        </Field>
        <Field label="Estado de cita">
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">Todos</option>
            <option value="confirmed">Confirmadas</option>
            <option value="cancelled">Canceladas</option>
            <option value="completed">Completadas</option>
          </select>
        </Field>
      </div>
      {isStudent ? <div className="student-appointment-tabs" data-profile-open={viewingProfile} ref={tabRegion} onKeyDownCapture={(event) => {
        if (!(event.target instanceof HTMLButtonElement) || event.target.getAttribute("role") !== "tab") return;
        const buttons = tabButtons();
        const current = buttons.indexOf(event.target);
        if (current < 0) return;
        const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1
          : event.key === "ArrowRight" ? (current + 1) % buttons.length
          : event.key === "ArrowLeft" ? (current - 1 + buttons.length) % buttons.length : null;
        if (next === null) return;
        event.preventDefault();
        event.stopPropagation();
        showTab(next);
      }}>
        <Tabs aria-label="Vistas de mis citas" variant="underline" ref={tabs} onActiveTabChange={setTab}>
          <TabItem active={tab === 0} title="Reservar cita" icon={CalendarPlus}>
            {tab === 0 && list.error && <Feedback state={list} context="Historial de citas" />}
            <Booking professional={professional} setProfessional={setProfessional} slots={slots} action={action} onBooked={setReceipt} onProfileView={setViewingProfile} goUpcoming={() => showTab(1)} refresh={async () => {
              await list.reload();
            }} />
          </TabItem>
          <TabItem active={tab === 1} title="Próximas citas" icon={Clock}>
          <div className="student-appointment-stack">
          <Feedback state={list} context="Citas" skeleton="upcoming" />
          {next ? renderStudentCard(next, true) : list.data && <div className="student-appointment student-appointment-featured">
            {clearFilters ? <Empty items={[]} filteredMessage="No hay citas con estos filtros." reset={clearFilters} /> : <p role="status">No tienes citas próximas.</p>}
          </div>}
          <details className="disclosure-section">
            <summary>Otras citas {list.data && `(${others.length})`} <ChevronDown size={18} aria-hidden="true" /></summary>
            <div className="student-disclosure-body">
              {list.loading && !list.data && <SkeletonScreen variant="appointments" />}
              <Empty items={list.data && others} message="No hay más citas programadas." />
              {others.map((item) => renderStudentCard(item))}
            </div>
          </details>
          <details className="disclosure-section">
            <summary>Calendario de citas <ChevronDown size={18} aria-hidden="true" /></summary>
            <div className="student-disclosure-body">
              {list.loading && !list.data && <SkeletonScreen variant="slots" />}
              <Empty items={list.data && upcoming} message="No hay citas próximas en el calendario." />
              <AppointmentCalendar appointments={upcoming} />
              {!!upcoming.length && <ul className="student-calendar-list">
                {upcoming.map((item) => <li key={item.id}><span className="aluna-icon-tile"><CalendarDays size={18} aria-hidden="true" /></span><div><strong>{dateLabel(item.starts_at)}</strong><p translate="no">{item.professional_name} · {item.modality}</p></div></li>)}
              </ul>}
            </div>
          </details>
          {list.data && <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={setPage} />}
          <button type="button" className="aluna-button-primary student-appointment-refresh" onClick={refresh}>Actualizar</button>
          </div>
          </TabItem>
          <TabItem active={tab === 2} title="Historial" icon={History}>
          <Panel title="Historial de citas" className="student-appointment-stack">
          <Feedback state={list} context="Citas" skeleton="appointments" />
          <Empty items={list.data && rows} message="Todavía no tienes citas registradas." filteredMessage="No hay citas con estos filtros."
            reset={clearFilters} />
          {rows.map((item) => renderStudentCard(item))}
          {list.data && <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={setPage} />}
          <button type="button" onClick={refresh}>Actualizar</button>
          </Panel>
          </TabItem>
        </Tabs>
      </div> : <Panel
        title={
          care
            ? "Atención profesional"
            : "Historial de citas"
        }
      >
        {!care && role === "professional" && <WeeklySchedule refresh={slots.reload} />}
        {!care && role === "professional" && (
          <form onChange={manual.onChange}
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget,
                d = Object.fromEntries(new FormData(f));
              void action.run(async () => {
                await dataService.add("slots", {
                  ...d,
                  starts_at: new Date(d.starts_at + "-05:00").toISOString(),
                  ends_at: new Date(d.ends_at + "-05:00").toISOString(),
                });
                manual.saved();
                f.reset();
                await slots.reload();
              }, "Horario publicado.");
            }}
          >
            <h3>Publicar disponibilidad</h3>
            <p>Selecciona las horas de Perú (UTC−5).</p>
            <div className="live-grid">
              <Field label="Inicio">
                <input type="datetime-local" name="starts_at" required />
              </Field>
              <Field label="Fin">
                <input type="datetime-local" name="ends_at" required />
              </Field>
            </div>
            <Field label="Modalidad">
              <select name="modality">
                <option value="Videollamada">Videollamada</option>
                <option value="Presencial">Presencial</option>
              </select>
            </Field>
            <Field label="Dirección o enlace de reunión">
              <input name="location" maxLength={500} />
            </Field>
            <button className="aluna-button-primary" disabled={action.busy}>Publicar horario</button>
          </form>
        )}
        <Feedback state={list} context="Citas" skeleton="schedule" />
        <Empty items={list.data && rows} message="Todavía no tienes citas registradas." filteredMessage="No hay citas con estos filtros."
            reset={clearFilters} />
        {rows.map((a) => (
          <article className="live-row appointment-item" key={a.id}>
            <div className="appointment-item-heading"><span className="aluna-icon-tile"><CalendarDays size={19} aria-hidden="true" /></span><strong translate="no">
              {role === "student" ? a.professional_name : a.student_name}
            </strong><StatusBadge status={a.status} /></div>
            <p className="appointment-time"><Clock size={16} aria-hidden="true" /> {dateLabel(a.starts_at)} · {a.modality}</p>
            <p>{a.motive}</p>
            <p>{a.location}</p>
            <div className="live-actions">
              {a.status === "confirmed" && (
                <>
                  <button disabled={action.busy} onClick={() => setCancel(a)}>
                    Cancelar cita
                  </button>
                  {role === "professional" && (
                    <button
                      disabled={action.busy}
                      onClick={() =>
                        void action.run(async () => {
                          await dataService.appointment(a.id, "completed");
                          await list.reload();
                        })
                      }
                    >
                      Completar cita
                    </button>
                  )}
                </>
              )}
              {role === "professional" && (
                <button onClick={() => setSelected(a.id)}>Abrir notas</button>
              )}
            </div>
          </article>
        ))}
        <button
          onClick={refresh}
        >
          Actualizar
        </button>
        {list.data && <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={setPage} />}
        {!care && role === "professional" && (
          <>
            {slots.error && <Feedback state={slots} context="Horarios libres publicados" />}
            <details>
              <summary>Horarios libres publicados</summary>
              {!slots.error && <Feedback state={slots} context="Disponibilidad" skeleton="summaries" />}
              {slots.data && !slots.error && !slots.loading && !slots.data.some(s => s.professional_id === currentUser?.id) &&
                <Empty items={[]} message="No hay horarios disponibles." />}
              {slots.data
                ?.filter((s) => s.professional_id === currentUser?.id)
                .map((s) => (
                  <p key={s.id}>
                    {dateLabel(s.starts_at)} · {s.modality}
                  </p>
                ))}
            </details>
          </>
        )}
      </Panel>}

      {cancel && (
        <Confirm
          message="¿Deseas cancelar esta cita? El horario volverá a estar disponible."
          busy={action.busy}
          error={action.error}
          onCancel={() => setCancel(null)}
          onConfirm={() =>
            void action.run(async () => {
              await dataService.appointment(cancel.id, "cancelled");
              setCancel(null);
              await list.reload();
              await slots.reload();
            }, "Cita cancelada.", "cancel")
          }
        />
      )}
    </div>
  );
}
function Notes({ id, close }: { id: string; close: () => void }) {
  const changes = useFormChanges();
  const data = useLoad(() => dataService.notes(id), [id]),
    action = useAction();
  return (
    <Panel title="Notas de atención">
      <Back label="Volver a citas" onClick={() => changes.leave(close)} />
      <Feedback state={data} skeleton="form" />
      <Feedback state={action} />
      {data.data && (
        <form onChange={changes.onChange}
          onSubmit={(e) => {
            e.preventDefault();
            const d = Object.fromEntries(new FormData(e.currentTarget));
            void action.run(async () => { await dataService.saveNotes(id, d); changes.saved(); });
          }}
        >
          <Field label="Notas privadas del profesional">
            <textarea
              name="notes"
              defaultValue={data.data.notes}
              maxLength={20000}
            />
          </Field>
          <Field label="Próximos pasos">
            <textarea
              name="next_steps"
              defaultValue={data.data.next_steps}
              maxLength={10000}
            />
          </Field>
          <button disabled={action.busy}>Guardar notas</button>
        </form>
      )}

    </Panel>
  );
}
export function Patients() {
  const [page, setPage] = useViewState("Appointments.page", 1);
  const [query, setQuery] = useViewState("Appointments.query", "");
  const [search, setSearch] = useViewState("Appointments.search", "");
  const data = useLoad(
    () => dataService.patientsPage({ page, pageSize: 25, q: search }),
    [page, search],
  );
  useEffect(() => {
    if (query === search) return;
    const timeout = window.setTimeout(() => {
      setPage(1);
      setSearch(query);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [query]);
  useEffect(() => {
    if (data.data && page > data.data.pages) setPage(data.data.page);
  }, [data.data, page]);
  const rows = data.data?.items ?? [];
  return (
    <Panel title="Mis pacientes">
      <Field label="Buscar paciente">
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      </Field>
      <Feedback state={data} context="Pacientes" skeleton="contacts" />
      <Empty items={data.data && rows} message="Todavía no tienes pacientes." filteredMessage="No hay pacientes con esta búsqueda."
        reset={search ? () => { setQuery(""); setSearch(""); setPage(1); } : undefined} />
      {data.data && !rows.length && !search && !data.error && <button type="button" disabled={data.loading} onClick={() => void data.reload()}>Actualizar</button>}
      {rows.map((u) => (
        <div className="live-row" key={u.id}>
          <strong>{u.name}</strong>
          <span>{u.email}</span>
        </div>
      ))}
      {data.data && <Pagination page={data.data.page} pages={data.data.pages} total={data.data.total} onChange={setPage} />}
    </Panel>
  );
}
