import { useState, type SubmitEvent } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Search, SlidersHorizontal, Video } from "lucide-react";
import type { dataService } from "../application/services";
import type { Row } from "../domain/models";
import { dayInLima, formatDate, formatTime, parseDateTime } from "../i18n/formats";
import { Empty, Feedback, Field } from "./ui";
import { apiAsset } from "../infrastructure/http";
import { UserPortrait } from "./UserPortrait";

type Professional = Awaited<ReturnType<typeof dataService.professionals>>[number];
type LoadState<T> = { data: T | null; loading: boolean; error: string };
type SubmitBooking = (event: SubmitEvent<HTMLFormElement>, slotId: string, clearSelection: () => void) => void;

const longDate = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", timeZone: "America/Lima" });
const modalitiesOf = (slots: Row[]) => [...new Set(slots.map((slot) => String(slot.modality)))];
const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

function Portrait({ person }: { person: Professional }) {
  const initials = person.name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("");
  const src = person.photoVersion ? apiAsset(`/professionals/${encodeURIComponent(person.id)}/photo?v=${encodeURIComponent(person.photoVersion)}`) : undefined;
  return <UserPortrait className="directory-portrait" initials={initials} src={src} />;
}

function ProfessionalProfile({ person, slots, busy, back, onSubmit }: {
  person: Professional;
  slots: LoadState<Row[]>;
  busy: boolean;
  back: () => void;
  onSubmit: SubmitBooking;
}) {
  const [modality, setModality] = useState("");
  const [selected, setSelected] = useState("");
  const rows = slots.data ?? [];
  const modalities = modalitiesOf(rows);
  const shown = rows.filter((item) => !modality || item.modality === modality);
  const groups = new Map<string, Row[]>();
  for (const item of shown) {
    const day = dayInLima(parseDateTime(item.starts_at));
    const group = groups.get(day) ?? [];
    group.push(item);
    groups.set(day, group);
  }
  const selection = shown.find((item) => item.id === selected);

  return <div className="professional-directory">
    <button type="button" className="directory-link" onClick={back}><ArrowLeft size={17} aria-hidden="true" /> Volver a profesionales</button>
    <div className="directory-profile-layout">
      <section className="directory-profile" aria-label="Perfil profesional">
        <div className="directory-identity">
          <Portrait person={person} />
          <div><h2 translate="no">{person.name}</h2>{person.specialty && <p className="directory-specialty" translate="no">{person.specialty}</p>}</div>
        </div>
        <div className="directory-profile-information">
          <h3>Información profesional</h3>
          <dl>
            {person.specialty && <div><dt>Especialidad</dt><dd translate="no">{person.specialty}</dd></div>}
            {person.license && <div><dt>Colegiatura</dt><dd translate="no">{person.license}</dd></div>}
            <div><dt>Modalidades disponibles</dt><dd>{slots.loading ? "Cargando…" : slots.error ? "No se pudieron consultar" : modalities.join(" · ") || "Sin horarios publicados"}</dd></div>
          </dl>
        </div>
        {person.professionalDescription && <div className="directory-profile-information">
          <h3>Sobre mí</h3>
          <p className="directory-description" translate="no">{person.professionalDescription}</p>
        </div>}
        {person.professionalHeadline && <blockquote className="directory-headline" translate="no">{person.professionalHeadline}</blockquote>}
      </section>
      <section className="directory-agenda">
        <h3>Agenda con <span translate="no">{person.name}</span></h3>
        <Feedback state={slots} />
        {!!modalities.length && <fieldset className="directory-modality">
          <legend>Modalidad</legend>
          <div className="directory-chips">
            <button type="button" aria-pressed={!modality} onClick={() => { setModality(""); setSelected(""); }}>Todas</button>
            {modalities.map((value) => <button type="button" key={value} aria-pressed={modality === value} onClick={() => { setModality(value); setSelected(""); }}>{value}</button>)}
          </div>
        </fieldset>}
        {!slots.loading && !slots.error && <Empty items={shown} message="Este profesional no tiene horarios disponibles por ahora." />}
        {!!shown.length && <form onSubmit={(event) => onSubmit(event, selection?.id ?? "", () => setSelected(""))}>
          <fieldset className="directory-sessions">
            <legend>Selecciona una sesión</legend>
            {[...groups].map(([day, group]) => <div key={day}>
              <p>{longDate.format(parseDateTime(group[0].starts_at))}</p>
              <div className="directory-chips">
                {group.map((item) => {
                  const time = formatTime(parseDateTime(item.starts_at));
                  return <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => setSelected(item.id)} aria-label={`${time} · ${item.modality}`}>{time}{!modality && modalities.length > 1 && <small>{item.modality}</small>}</button>;
                })}
              </div>
            </div>)}
          </fieldset>
          <Field label="Motivo de la cita"><input name="motive" maxLength={500} required /></Field>
          <button className="aluna-button-primary" disabled={busy || slots.loading || !selection}>Agendar cita</button>
        </form>}
      </section>
    </div>
  </div>;
}

export function ProfessionalDirectory({ professionals, slots, busy, onSubmit }: {
  professionals: LoadState<Professional[]>;
  slots: LoadState<Row[]>;
  busy: boolean;
  onSubmit: SubmitBooking;
}) {
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [modality, setModality] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [profileId, setProfileId] = useState("");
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
  const profile = people.find((person) => person.id === profileId);
  if (profile) {
    return <ProfessionalProfile key={profile.id} person={profile} slots={{ ...slots, data: schedules.get(profile.id) ?? [] }} busy={busy} back={() => setProfileId("")} onSubmit={onSubmit} />;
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
    <Feedback state={professionals} />
    <Feedback state={slots} />
    {!professionals.loading && !professionals.error && <Empty items={matches} message={people.length ? "No se encontraron profesionales con estos filtros." : "No hay profesionales disponibles."} />}
    <div className="directory-grid">
      {matches.map((person) => {
        const schedule = schedules.get(person.id) ?? [];
        const next = (modality ? schedule.find((item) => item.modality === modality) : schedule[0]);
        return <article className="directory-card" key={person.id}>
          <div className="directory-identity">
            <Portrait person={person} />
            <div><h2 translate="no">{person.name}</h2>{person.specialty && <p className="directory-specialty" translate="no">{person.specialty}</p>}
              <button type="button" className="directory-link" onClick={() => setProfileId(person.id)}>Ver perfil <ArrowRight size={16} aria-hidden="true" /></button>
            </div>
          </div>
          {person.professionalDescription && <p className="directory-description directory-description-preview" translate="no">{person.professionalDescription}</p>}
          {person.professionalHeadline && <p className="directory-headline" translate="no">{person.professionalHeadline}</p>}
          {person.license && <p className="directory-license">Colegiatura <strong translate="no">{person.license}</strong></p>}
          {next ? <div className="directory-card-agenda">
            <div><span>Modalidad</span><div className="directory-modality-icons">{modalitiesOf(schedule).map((value) => {
              const Icon = value === "Presencial" ? MapPin : Video;
              return <span key={value} title={value}><Icon size={18} aria-hidden="true" /><span className="sr-only">{value}</span></span>;
            })}</div></div>
            <div><span>Próxima disponibilidad</span><strong>{formatDate(parseDateTime(next.starts_at))} · {formatTime(parseDateTime(next.starts_at))}</strong></div>
            <button type="button" className="aluna-button-primary" onClick={() => setProfileId(person.id)}>Agendar</button>
          </div> : !slots.loading && !slots.error && <p className="directory-no-slots"><CalendarDays size={17} aria-hidden="true" /> Sin horarios disponibles</p>}
        </article>;
      })}
    </div>
  </section>;
}
