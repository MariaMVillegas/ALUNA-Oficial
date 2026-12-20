import { useViewState } from "./navigation";
import { SkeletonScreen } from "./Skeletons";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, GraduationCap, MapPin, Search, ShieldCheck, SlidersHorizontal, UserRound, UsersRound, Video } from "lucide-react";
import { Tabs, TabItem, type TabsRef } from "flowbite-react";
import type { dataService } from "../application/services";
import type { Row } from "../domain/models";
import { dayInLima, formatDate, formatTime, parseDateTime } from "../i18n/formats";
import { Empty, Feedback, Field } from "./ui";
import { apiAsset } from "../infrastructure/http";
import { UserPortrait } from "./UserPortrait";

type Professional = Awaited<ReturnType<typeof dataService.professionals>>[number];
type LoadState<T> = { data: T | null; loading: boolean; error: string };

const longDate = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", timeZone: "America/Lima" });
const modalitiesOf = (slots: Row[]) => [...new Set(slots.map((slot) => String(slot.modality)))];
const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export function Portrait({ person, className = "directory-portrait", src }: { person: Professional; className?: string; src?: string }) {
  const initials = person.name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("");
  const publicSrc = person.photoVersion ? apiAsset(`/professionals/${encodeURIComponent(person.id)}/photo?v=${encodeURIComponent(person.photoVersion)}`) : undefined;
  return <UserPortrait className={className} initials={initials} src={src ?? publicSrc} />;
}

export function ProfessionalProfile({ person, slots, back, onSelect, photoSrc }: {
  person: Professional;
  slots: LoadState<Row[]>;
  back: () => void;
  onSelect?: (slot?: Row) => void;
  photoSrc?: string;
}) {
  const [day, setDay] = useViewState("ProfessionalDirectory.day", "");
  const [selected, setSelected] = useViewState("ProfessionalDirectory.selected", "");
  const [modality, setModality] = useViewState("profile.modality", "");
  const heading = useRef<HTMLHeadingElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const tabsControl = useRef<TabsRef>(null);
  useEffect(() => {
    heading.current?.focus();
    const active = tabs.current?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]');
    if (active) active.tabIndex = 0;
  }, []);

  const available = (slots.data ?? []).filter((item) => item.professional_id === person.id
    && Number.isFinite(parseDateTime(item.starts_at).getTime()));
  const modalities = modalitiesOf(available);
  const rows = available.filter((item) => !modality || item.modality === modality);
  const days = new Map<string, Date>();
  for (const row of rows) {
    const date = parseDateTime(row.starts_at);
    days.set(dayInLima(date), date);
  }
  const currentDay = days.has(day) ? day : days.keys().next().value ?? "";
  const hours = rows.filter((item) => dayInLima(parseDateTime(item.starts_at)) === currentDay);
  const selection = hours.find((item) => item.id === selected);

  const details = (title: string, value?: string | null) => <section className="profile-text">
    <h3>{title}</h3>
    {value ? <p translate="no">{value}</p> : <p className="text-muted">Información aún no publicada.</p>}
  </section>;

  return <article className="specialist-profile" aria-label="Perfil del especialista">
    <aside className="specialist-profile-sidebar booking-card">
      <button type="button" className="booking-secondary" onClick={back}>
        <ArrowLeft size={17} aria-hidden="true" /> {onSelect ? "Volver a profesionales" : "Volver a editar"}
      </button>
      <Portrait person={person} src={photoSrc} className="directory-portrait specialist-photo" />
      <div translate="no"><strong>{person.name}</strong>{person.specialty && <p className="specialist-badge">{person.specialty}</p>}</div>
    </aside>
    <div className="booking-card specialist-main">
      <header className="specialist-identity">
        <span className="booking-hero-icon"><UserRound size={27} aria-hidden="true" /></span>
        <div translate="no"><h2 ref={heading} tabIndex={-1}>{person.name}</h2>{person.specialty && <p>{person.specialty}</p>}</div>
      </header>
      <div className="specialist-content">
        <div className="specialist-information">
          <div className="student-appointment-tabs specialist-tabs" ref={tabs} onKeyDownCapture={(event) => {
            if (!(event.target instanceof HTMLButtonElement) || event.target.getAttribute("role") !== "tab") return;
            const buttons = Array.from(tabs.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
            const current = buttons.indexOf(event.target);
            if (current < 0) return;
            const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1
              : event.key === "ArrowRight" ? (current + 1) % buttons.length
              : event.key === "ArrowLeft" ? (current - 1 + buttons.length) % buttons.length : null;
            if (next === null) return;
            event.preventDefault();
            event.stopPropagation();
            tabsControl.current?.setActiveTab(next);
            requestAnimationFrame(() => {
              buttons.forEach((button, index) => { button.tabIndex = index === next ? 0 : -1; });
              buttons[next]?.focus();
            });
          }}>
            <Tabs aria-label="Información profesional" variant="underline" ref={tabsControl}>
              <TabItem active title="Sobre mí" icon={UserRound}>
                {details("Sobre mí", person.professionalDescription)}
                {person.professionalHeadline && <blockquote className="directory-headline" translate="no">{person.professionalHeadline}</blockquote>}
                {person.license && <p className="directory-license"><strong>Colegiatura</strong> <span translate="no">{person.license}</span></p>}
              </TabItem>
              <TabItem title="Formación" icon={GraduationCap}>
                {details("Formación académica", person.professionalEducation)}
                {details("Experiencia profesional", person.professionalExperience)}
              </TabItem>
              <TabItem title="Áreas de atención" icon={UsersRound}>
                {details("Áreas de atención", person.professionalCareAreas)}
              </TabItem>
            </Tabs>
          </div>
          <aside className="booking-privacy"><ShieldCheck size={21} aria-hidden="true" />
            <div><strong>Confidencialidad</strong><p>Respeta la confidencialidad y las normas de convivencia de ALUNA.</p></div>
          </aside>
        </div>
        <aside className="directory-agenda specialist-agenda">
          <h3><CalendarDays size={20} aria-hidden="true" /> Disponibilidad</h3>
          <Feedback state={slots} skeleton="slots" />
          {slots.data && <Empty items={available} message="Este profesional no tiene horarios disponibles por ahora." />}
          {!!modalities.length && <Field label="Modalidad">
            <select value={modality} onChange={(event) => { setModality(event.target.value); setDay(""); setSelected(""); }}>
              <option value="">Todas</option>
              {modalities.map((value) => <option key={value}>{value}</option>)}
            </select>
          </Field>}
          {!!days.size && <>
            <Field label="Fecha disponible">
              <select value={currentDay} onChange={(event) => { setDay(event.target.value); setSelected(""); }}>
                {[...days].map(([key, date]) => <option key={key} value={key}>{longDate.format(date)}</option>)}
              </select>
            </Field>
            <fieldset>
              <legend>Horarios disponibles</legend>
              <div className="directory-chips">{hours.map((item) => {
                const time = formatTime(parseDateTime(item.starts_at));
                return <button key={item.id} type="button" aria-pressed={selection?.id === item.id}
                  onClick={() => setSelected(item.id)} aria-label={`${time} · ${item.modality}`}>{time}<small>{item.modality}</small></button>;
              })}</div>
            </fieldset>
          </>}
          <button type="button" className="aluna-button-primary" disabled={!onSelect} onClick={() => onSelect?.(selection)}>
            <CalendarDays size={18} aria-hidden="true" /> Seleccionar profesional
          </button>
        </aside>
      </div>
    </div>
  </article>;
}

export function ProfessionalDirectory({ professionals, slots, onProfile }: {
  professionals: LoadState<Professional[]>;
  slots: LoadState<Row[]>;
  onProfile: (person: Professional) => void;
}) {
  const [search, setSearch] = useViewState("ProfessionalDirectory.search", "");
  const [specialty, setSpecialty] = useViewState("ProfessionalDirectory.specialty", "");
  const [modality, setModality] = useViewState("ProfessionalDirectory.modality", "");
  const [availableOnly, setAvailableOnly] = useViewState("ProfessionalDirectory.availableOnly", false);
  const people = professionals.data ?? [];
  const specialties = [...new Set(people.flatMap((person) => person.specialty ? [person.specialty] : []))];
  const schedules = new Map<string, Row[]>();
  const available = (slots.data ?? [])
    .filter((item) => Number.isFinite(parseDateTime(item.starts_at).getTime()))
    .sort((a, b) => parseDateTime(a.starts_at).getTime() - parseDateTime(b.starts_at).getTime());
  for (const item of available) {
    const schedule = schedules.get(item.professional_id) ?? [];
    schedule.push(item);
    schedules.set(item.professional_id, schedule);
  }
  const matches = people.filter((person) => {
    const schedule = schedules.get(person.id) ?? [];
    return normalize(person.name).includes(normalize(search))
      && (!specialty || person.specialty === specialty)
      && (!modality || schedule.some((item) => item.modality === modality))
      && (!availableOnly || schedule.length > 0);
  });

  return <section className="professional-directory" aria-label="Directorio de profesionales">
    <div className="directory-toolbar">
      <label className="directory-search"><Search size={18} aria-hidden="true" /><span className="sr-only">Buscar por nombre o apellido</span>
        <input type="search" value={search} placeholder="Buscar por nombre o apellido…" onChange={(event) => setSearch(event.target.value)} />
      </label>
      <label className="directory-service"><span className="sr-only">Especialidad</span>
        <select value={specialty} onChange={(event) => setSpecialty(event.target.value)}><option value="">Especialidades</option>
          {specialties.map((value) => <option key={value}>{value}</option>)}
        </select>
      </label>
      <details className="directory-filters">
        <summary><SlidersHorizontal size={16} aria-hidden="true" /> Más filtros</summary>
        <div>
          <Field label="Modalidad"><select value={modality} onChange={(event) => setModality(event.target.value)}><option value="">Todas</option>{[...new Set([...modalitiesOf(available), ...(modality ? [modality] : [])])].map((value) => <option key={value}>{value}</option>)}</select></Field>
          <label><input type="checkbox" checked={availableOnly} onChange={(event) => setAvailableOnly(event.target.checked)} /> Solo con horarios disponibles</label>
        </div>
      </details>
    </div>
    <Feedback state={professionals} skeleton="directory" />
    <Feedback state={slots} context="Disponibilidad" />
    {professionals.data && (!(availableOnly || modality) || slots.data) && <Empty items={matches} message={people.length ? "No se encontraron profesionales con estos filtros." : "No hay profesionales disponibles."} />}
    <div className="directory-grid">
      {matches.map((person) => {
        const schedule = schedules.get(person.id) ?? [];
        const next = (modality ? schedule.find((item) => item.modality === modality) : schedule[0]);
        return <article className="directory-card" key={person.id}>
          <div className="directory-identity">
            <Portrait person={person} />
            <div><h2 translate="no">{person.name}</h2>{person.specialty && <p className="directory-specialty" translate="no">{person.specialty}</p>}
              <button type="button" className="directory-link" onClick={() => onProfile(person)}>Ver perfil <ArrowRight size={16} aria-hidden="true" /></button>
            </div>
          </div>
          {person.professionalDescription && <p className="directory-description directory-description-preview" translate="no">{person.professionalDescription}</p>}
          {person.professionalHeadline && <p className="directory-headline" translate="no">{person.professionalHeadline}</p>}
          {person.license && <p className="directory-license">Colegiatura <strong translate="no">{person.license}</strong></p>}
          {slots.loading && !slots.data && <SkeletonScreen variant="agenda" />}
          {next ? <div className="directory-card-agenda">
            <div><span>Modalidad</span><div className="directory-modality-icons">{modalitiesOf(schedule).map((value) => {
              const Icon = value === "Presencial" ? MapPin : Video;
              return <span key={value} title={value}><Icon size={18} aria-hidden="true" /><span className="sr-only">{value}</span></span>;
            })}</div></div>
            <div><span>Próxima disponibilidad</span><strong>{formatDate(parseDateTime(next.starts_at))} · {formatTime(parseDateTime(next.starts_at))}</strong></div>
            <button type="button" className="aluna-button-primary" onClick={() => onProfile(person)}>Agendar</button>
          </div> : slots.data && <p className="directory-no-slots" role="status"><CalendarDays size={17} aria-hidden="true" /> Sin horarios disponibles</p>}
        </article>;
      })}
    </div>
  </section>;
}
