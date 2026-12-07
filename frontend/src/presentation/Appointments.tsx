import { useEffect, useState, type SubmitEvent } from "react";
import { ArrowLeft, CalendarDays, ChevronDown, Clock, Plus, UserRound, Video } from "lucide-react";
import { dataService, currentUser } from "../application/services";
import { useLoad, useAction } from "../application/hooks";
import { dateLabel, type Role, type Row } from "../domain/models";
import { dayInLima, formatDate, formatTime, parseDateTime } from "../i18n/formats";
import { Panel, Field, Feedback, Empty, Confirm, StatusBadge } from "./ui";
import { ProfessionalDirectory } from "./ProfessionalDirectory";
import "./student-appointments.css";

const weekday = new Intl.DateTimeFormat("es-PE", { weekday: "short", timeZone: "America/Lima" });

type StudentView = "upcoming" | "history" | "professionals" | "booking";

function Booking({ slots, action, refresh, view, go }: {
  slots: ReturnType<typeof useLoad<Row[]>>;
  action: ReturnType<typeof useAction>;
  refresh: () => Promise<void>;
  view: StudentView;
  go: (view: StudentView) => void;
}) {
  const directoryOpen = view === "professionals";
  const professionals = useLoad(() => dataService.professionals(), [directoryOpen]);
  useEffect(() => {
    if (!directoryOpen) return;
    const refreshDirectory = () => { void professionals.reload(); };
    window.addEventListener("focus", refreshDirectory);
    return () => window.removeEventListener("focus", refreshDirectory);
  }, [directoryOpen]);
  const [professional, setProfessional] = useState("");
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState("");
  const available = (slots.data ?? []).filter((item) => (
    (!professional || item.professional_id === professional)
    && Number.isFinite(parseDateTime(item.starts_at).getTime())
  ));
  const dates = new Map<string, Date>();
  for (const item of available) {
    const date = parseDateTime(item.starts_at);
    if (Number.isFinite(date.getTime())) dates.set(dayInLima(date), date);
  }
  const hours = available.filter((item) => !day || dayInLima(parseDateTime(item.starts_at)) === day);
  const validSlot = hours.some((item) => item.id === slot);
  function submitBooking(event: SubmitEvent<HTMLFormElement>, slotId: string, clearSelection: () => void) {
    event.preventDefault();
    if (!slotId) return;
    const form = event.currentTarget;
    const source = event.nativeEvent.submitter;
    const data = new FormData(form);
    void action.run(async () => {
      await dataService.add("appointments", { slot_id: slotId, motive: data.get("motive") });
      form.reset();
      clearSelection();
      await refresh();
    }, "Cita reservada.", "success", source ?? undefined);
  }

  if (view === "professionals") {
    return <ProfessionalDirectory professionals={professionals} slots={slots} busy={action.busy} onSubmit={submitBooking} />;
  }
  return (
    <div hidden={view !== "booking"}>
    <Panel title="Reservar una cita" className="student-booking">
      {view === "booking" && <button type="button" onClick={() => go("upcoming")}><ArrowLeft size={16} aria-hidden="true" /> Volver a mis citas</button>}
      <Feedback state={professionals} />
      <Empty items={professionals.data} message="No hay profesionales disponibles." />
      <Feedback state={slots} />
      {!!professionals.data?.length && (
        <fieldset className="appointment-picker">
          <legend>Profesionales</legend>
          <div className="appointment-professionals">
            {professionals.data.map((person) => <button type="button" className="appointment-professional" key={person.id}
              aria-pressed={professional === person.id} onClick={() => {
                setProfessional(professional === person.id ? "" : person.id);
                setDay("");
                setSlot("");
              }}>
              <span className="aluna-icon-tile"><UserRound size={20} aria-hidden="true" /></span>
              <span><strong translate="no">{person.name}</strong>{person.specialty && <small translate="no">{person.specialty}</small>}</span>
            </button>)}
          </div>
        </fieldset>
      )}
      <div className="student-booking-schedule">
      {!!dates.size && <fieldset className="appointment-picker">
        <legend>Calendario de disponibilidad</legend>
        <div className="appointment-calendar">
          <button type="button" aria-pressed={!day} onClick={() => { setDay(""); setSlot(""); }}>Todas las fechas</button>
          {[...dates].sort(([a], [b]) => a.localeCompare(b)).map(([key, date]) => <button type="button" key={key}
            aria-pressed={day === key} onClick={() => { setDay(key); setSlot(""); }}>
            <span>{weekday.format(date)}</span><strong>{formatDate(date).slice(0, 5)}</strong>
          </button>)}
        </div>
      </fieldset>}
      <form onSubmit={(event) => submitBooking(event, validSlot ? slot : "", () => {
          setSlot("");
          setDay("");
      })}>
        <Field label="Horarios disponibles">
          <select name="slot_id" required value={validSlot ? slot : ""} onChange={(e) => setSlot(e.target.value)}>
            <option value="" disabled>Elige un profesional y horario</option>
            {hours.map((item) => <option key={item.id} value={item.id}>
              {item.professional_name} · {formatDate(parseDateTime(item.starts_at))} {formatTime(parseDateTime(item.starts_at))} · {item.modality}
            </option>)}
          </select>
        </Field>
        <Field label="Motivo de la cita"><input name="motive" maxLength={500} required /></Field>
        <button className="aluna-button-primary" disabled={action.busy || slots.loading || !validSlot}>Reservar cita</button>
      </form>
      {!slots.loading && !slots.error && !hours.length && <p className="aluna-empty">No hay horarios disponibles para esta selección.</p>}
      </div>
    </Panel>
    </div>
  );
}

const studentTabs = [
  ["upcoming", "Próximas citas"],
  ["history", "Historial"],
  ["professionals", "Profesionales"],
] as const;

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
  const list = useLoad(() => dataService.list("appointments")),
    slots = useLoad(() => dataService.list("slots"));
  const action = useAction();
  const [cancel, setCancel] = useState<Row | null>(null),
    [selected, setSelected] = useState<string | null>(null);
  const [studentView, setStudentView] = useState<StudentView>("upcoming");
  const isStudent = role === "student" && !care;
  const upcoming = isStudent ? (list.data ?? [])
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
  return (
    <div className={`appointments-page ${isStudent ? "student-appointments" : ""}`}>
      <header className="aluna-page-intro">
        <div>
        <h1>{care ? "Atención profesional" : role === "student" ? "Mis citas" : "Agenda profesional"}</h1>
        <p>{role === "student" ? "Encuentra un horario y consulta tus próximas citas." : "Gestiona tu disponibilidad y las sesiones programadas."}</p>
        </div>
        {isStudent && studentView !== "booking" && <button type="button" className="aluna-button-primary" onClick={() => setStudentView("booking")}><Plus size={18} aria-hidden="true" /> Reservar cita</button>}
      </header>
      <Feedback state={action} />
      {isStudent ? <>
        {studentView !== "booking" && <div className="underline-tabs student-appointment-tabs" role="group" aria-label="Vistas de mis citas">
          {studentTabs.map(([view, label]) => <button type="button" key={view} className={`utab ${studentView === view ? "utab-active" : ""}`} aria-pressed={studentView === view} onClick={() => setStudentView(view)}>{label}</button>)}
        </div>}
        {studentView === "upcoming" && <div className="student-appointment-stack">
          <Feedback state={list} />
          {next ? renderStudentCard(next, true) : !list.loading && !list.error && <div className="student-appointment student-appointment-featured"><p>No tienes citas próximas.</p></div>}
          <details className="disclosure-section">
            <summary>Otras citas ({others.length}) <ChevronDown size={18} aria-hidden="true" /></summary>
            <div className="student-disclosure-body">
              <Empty items={list.data && others} message="No hay más citas programadas." />
              {others.map((item) => renderStudentCard(item))}
            </div>
          </details>
          <details className="disclosure-section">
            <summary>Calendario de citas <ChevronDown size={18} aria-hidden="true" /></summary>
            <div className="student-disclosure-body">
              <Empty items={list.data && upcoming} message="No hay citas próximas en el calendario." />
              <AppointmentCalendar appointments={upcoming} />
              {!!upcoming.length && <ul className="student-calendar-list">
                {upcoming.map((item) => <li key={item.id}><span className="aluna-icon-tile"><CalendarDays size={18} aria-hidden="true" /></span><div><strong>{dateLabel(item.starts_at)}</strong><p translate="no">{item.professional_name} · {item.modality}</p></div></li>)}
              </ul>}
            </div>
          </details>
          <button type="button" className="aluna-button-primary student-appointment-refresh" onClick={refresh}>Actualizar</button>
        </div>}
        {studentView === "history" && <Panel title="Historial de citas" className="student-appointment-stack">
          <Feedback state={list} />
          <Empty items={list.data} message="Todavía no tienes citas registradas." />
          {list.data?.map((item) => renderStudentCard(item))}
          <button type="button" onClick={refresh}>Actualizar</button>
        </Panel>}
        <Booking slots={slots} action={action} view={studentView} go={setStudentView} refresh={async () => {
          await Promise.all([list.reload(), slots.reload()]);
        }} />
      </> : <Panel
        title={
          care
            ? "Atención profesional"
            : "Historial de citas"
        }
      >
        <Feedback state={list} />
        {!care && role === "professional" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget,
                d = Object.fromEntries(new FormData(f));
              void action.run(async () => {
                await dataService.add("slots", {
                  ...d,
                  starts_at: new Date(String(d.starts_at)).toISOString(),
                  ends_at: new Date(String(d.ends_at)).toISOString(),
                });
                f.reset();
                await slots.reload();
              }, "Horario publicado.");
            }}
          >
            <h3>Publicar disponibilidad</h3>
            <p>Selecciona las horas en la zona horaria de tu computadora.</p>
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
        <Empty items={list.data} message="Todavía no tienes citas registradas." />
        {list.data?.map((a) => (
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
        {!care && role === "professional" && (
          <details>
            <summary>Horarios libres publicados</summary>
            {slots.data
              ?.filter((s) => s.professional_id === currentUser?.id)
              .map((s) => (
                <p key={s.id}>
                  {dateLabel(s.starts_at)} · {s.modality}
                </p>
              ))}
          </details>
        )}
      </Panel>}
      {selected && (
        <Notes id={selected} key={selected} close={() => setSelected(null)} />
      )}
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
  const data = useLoad(() => dataService.notes(id), [id]),
    action = useAction();
  return (
    <Panel title="Notas de atención">
      <Feedback state={data} />
      <Feedback state={action} />
      {data.data && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = Object.fromEntries(new FormData(e.currentTarget));
            void action.run(() => dataService.saveNotes(id, d));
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
      <button onClick={close}>Cerrar notas</button>
    </Panel>
  );
}
export function Patients() {
  const data = useLoad(() => dataService.list("patients"));
  return (
    <Panel title="Mis pacientes">
      <Feedback state={data} />
      <Empty items={data.data} />
      {data.data?.map((u) => (
        <div className="live-row" key={u.id}>
          <strong>{u.name}</strong>
          <span>{u.email}</span>
        </div>
      ))}
    </Panel>
  );
}
