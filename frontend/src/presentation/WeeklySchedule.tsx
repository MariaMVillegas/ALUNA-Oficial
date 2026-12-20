import { useExitGuard } from "./navigation";
import { useState } from "react";
import { dataService, type ScheduleSettings } from "../application/services";
import { useLoad, useAction } from "../application/hooks";
import { Feedback, Field } from "./ui";

type Shift = ScheduleSettings["days"][number];
const labels = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
const minutes = (v: string) => Number(v.slice(0,2)) * 60 + Number(v.slice(3));
const clock = (m: number) => [Math.floor(m / 60), m % 60].map(n => String(n).padStart(2,"0")).join(":");
const rest = (day: Shift) => day.breaks.reduce((t,b) => t + minutes(b.end) - minutes(b.start), 0);
const defaults: ScheduleSettings = { duration:60, days:[], absences:[], modality:"Videollamada", location:"" };

export function WeeklySchedule({ refresh }: { refresh: () => Promise<void> }) {
  const state = useLoad(dataService.getSchedule);
  if (!state.data) return <Feedback state={state} context="Agenda semanal" skeleton="weeklySummary" />;
  if (!state.data.available) return null;
  return <Editor initial={state.data.settings ?? defaults} revision={state.data.revision} refresh={refresh} />;
}

function Editor({ initial, revision, refresh }: { initial: ScheduleSettings; revision: number; refresh: () => Promise<void> }) {
  const [rule, set] = useState(initial);
  const [version, setVersion] = useState(revision);
  const action = useAction();
  const [baseline, setBaseline] = useState(initial);
  useExitGuard(() => JSON.stringify(rule) !== JSON.stringify(baseline));
  function change(day: number, value?: Shift) {
    const days = rule.days.filter(d => d.day !== day);
    if (value) days.push(value);
    set({ ...rule, days });
  }
  return <details className="mb-4">
    <summary>Agenda semanal</summary>
    <form onSubmit={e => {
      e.preventDefault();
      void action.run(async () => {
        const result = await dataService.saveSchedule(rule, version);
        setVersion(result.revision);
        setBaseline(rule);
        await refresh();
      }, "Agenda semanal actualizada.");
    }}>
      <p>Hora de Perú. Se publican los próximos 30 días. Las citas reservadas se conservan.</p>
      <fieldset disabled={action.busy} className="min-w-0 space-y-3">
        <div className="live-grid">
          <Field label="Duración de cita (minutos)">
            <input required type="number" min="5" max="720" value={rule.duration || ""}
              onChange={e => set({...rule, duration:Number(e.target.value)})} />
          </Field>
          <Field label="Modalidad">
            <select value={rule.modality} onChange={e => set({...rule, modality:e.target.value})}>
              <option>Videollamada</option><option>Presencial</option>
            </select>
          </Field>
          <Field label="Dirección o enlace de reunión">
            <input value={rule.location} maxLength={500} onChange={e => set({...rule,location:e.target.value})} />
          </Field>
        </div>
        <p>Marca los días de atención. Desmárcalos todos para pausar la agenda semanal.</p>
        {[1,2,3,4,5,6,0].map(day => {
          const d = rule.days.find(row => row.day === day);
          const net = d ? minutes(d.end) - minutes(d.start) - rest(d) : 0;
          return <fieldset key={day} className="min-w-0 rounded-xl border border-line p-3">
            <legend><label className="flex items-center gap-2">
              <input type="checkbox" checked={!!d} onChange={e => change(day, e.target.checked
                ? {day,start:"09:00",end:"17:00",breaks:[]} : undefined)} />
              {labels[day]}
            </label></legend>
            {d && <>
              <div className="live-grid">
                <Field label="Inicio"><input type="time" required value={d.start} onChange={e => change(day,{...d,start:e.target.value})} /></Field>
                <Field label="Fin"><input type="time" required value={d.end} onChange={e => change(day,{...d,end:e.target.value})} /></Field>
                <Field label="Horas de atención sin descansos">
                  <input type="number" min="0.01" max="23.99" step="any" value={net > 0 ? Number((net/60).toFixed(2)) : ""}
                    onChange={e => {
                      const end = minutes(d.start) + rest(d) + Math.round(Number(e.target.value)*60);
                      change(day,{...d,end:e.target.value && end < 1440 ? clock(end) : ""});
                    }} />
                </Field>
              </div>
              {d.breaks.map((pause,i) => <div className="live-grid" key={i}>
                {(["start","end"] as const).map(key => <Field key={key} label={key === "start" ? "Inicio del descanso" : "Fin del descanso"}>
                  <input type="time" value={pause[key]} required onChange={e => change(day,{...d,
                    breaks:d.breaks.map((b,n) => i === n ? {...b,[key]:e.target.value} : b)})} />
                </Field>)}
                <button type="button" onClick={() => change(day,{...d,breaks:d.breaks.filter((_,n) => n!==i)})}>Quitar descanso</button>
              </div>)}
              <button type="button" className="booking-secondary" disabled={d.breaks.length>=12}
                onClick={() => change(day,{...d,breaks:[...d.breaks,{start:"",end:""}]})}>Añadir descanso</button>
            </>}
          </fieldset>;
        })}
        <h3>Ausencias y días no laborables</h3>
        {rule.absences.map((a,i) => <div key={i} className="live-grid">
          {(["from","to"] as const).map(key => <Field key={key} label={key === "from" ? "Desde" : "Hasta"}>
            <input type="date" required value={a[key]} onChange={e => set({...rule,
              absences:rule.absences.map((v,j) => j===i ? {...v,[key]:e.target.value} : v)})} />
          </Field>)}
          <button type="button" onClick={() => set({...rule,absences:rule.absences.filter((_,j)=>i!==j)})}>Quitar ausencia</button>
        </div>)}
        <button type="button" className="booking-secondary" disabled={rule.absences.length>=100}
          onClick={() => set({...rule, absences:[...rule.absences,{from:"",to:""}]})}>Añadir ausencia</button>
        <button type="submit" className="aluna-button-primary">Guardar agenda semanal</button>
      </fieldset>
      <Feedback state={action} />
    </form>
  </details>;
}
