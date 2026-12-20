import { useViewState, useFormChanges } from "./navigation";
import { useEffect, useState } from "react";
import { Activity, Check, ClipboardList, Coffee, Droplets, Frown, Heart, Meh, Smile, SmilePlus, Wind } from "lucide-react";
import { dataService } from "../application/services";
import { useLoad, useAction } from "../application/hooks";
import { activities, dateLabel } from "../domain/models";
import { StudentQuestionnaires } from "./Questionnaires";
import { dayInLima, parseDateTime } from "../i18n/formats";
import { MoodTrend, moodLabels } from "./MoodTrend";
import { Panel, Field, Feedback, Empty, StatusBadge } from "./ui";

const moodIcons = [Frown, Frown, Meh, Smile, SmilePlus];
const activityIcons = [Wind, Activity, Droplets, Coffee];
const tabs = [["Ánimo", Heart], ["Actividades", Activity], ["Cuestionario", ClipboardList]] as const;

export function Wellbeing({ initialTab = "Ánimo", navigate }: { initialTab?: (typeof tabs)[number][0]; navigate: (page: string) => void }) {
  const [tab, setTab] = useViewState("Wellbeing.tab", initialTab);
  const changes = useFormChanges();
  const moods = useLoad(() => dataService.list("moods"));
  const completed = useLoad(() => dataService.list("activities"));
  const action = useAction();
  const [today, setToday] = useState(() => dayInLima(new Date()));
  useEffect(() => {
    const syncDay = () => setToday(dayInLima(new Date()));
    const timer = window.setInterval(syncDay, 15000);
    window.addEventListener("focus", syncDay);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", syncDay); };
  }, []);
  const moodToday = moods.data?.find((item) => dayInLima(parseDateTime(item.created_at)) === today);
  const todayActivities = new Set(completed.data?.filter((item) => item.day === today).map((item) => item.activity));
  return (
    <div className="wellbeing-page">
      <header className="aluna-page-intro">
        <h1>Mi bienestar</h1>
        <p>Registra tu ánimo, explora actividades y revisa tu evolución.</p>
      </header>
      <div className="aluna-tabs" role="group" aria-label="Mi bienestar">
        {tabs.map(([label, Icon]) => <button key={label} type="button" aria-pressed={tab === label} onClick={() => { if (tab !== label) changes.leave(() => setTab(label)); }}><Icon size={18} aria-hidden="true" /> {label}</button>)}
      </div>
      <Feedback state={action} />
      {tab === "Ánimo" && (
        <div className="aluna-columns">
          <Panel title="¿Cómo te sientes hoy?">
            {moodToday ? <div className="aluna-empty">
              <p>Ya registraste tu estado de ánimo hoy. Puedes volver a registrarlo mañana.</p>
              <strong>{moodLabels[Number(moodToday.mood) - 1]}</strong>
            </div> : <form onChange={changes.onChange} onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const data = new FormData(form);
              const source = (e.nativeEvent as SubmitEvent).submitter;
              const saved = await action.run(async () => {
                await dataService.add("moods", { mood: Number(data.get("mood")), note: data.get("note") });
                changes.saved();
                form.reset();
                await moods.reload();
              }, "Estado de ánimo registrado.", "success", source ?? undefined);
              if (!saved) await moods.reload();
            }}>
              <fieldset className="mood-picker">
                <legend className="sr-only">¿Cómo te sientes hoy?</legend>
                {moodLabels.map((label, index) => {
                  const Icon = moodIcons[index];
                  return <label key={label}><input type="radio" name="mood" value={index + 1} required /><span><Icon size={24} aria-hidden="true" /><span>{label}</span></span></label>;
                })}
              </fieldset>
              <Field label="Nota personal (opcional)"><textarea name="note" maxLength={4000} /></Field>
              <button className="aluna-button-primary" disabled={action.busy || moods.loading}>Guardar mi estado</button>
            </form>}
          </Panel>
          <Panel title="Evolución del ánimo">
            <Feedback state={moods} skeleton="chart" />
            {moods.data && <MoodTrend rows={moods.data} />}
            {!!moods.data?.length && <details><summary>Historial</summary>{moods.data.map((item) => (
              <article className="live-row" key={item.id}>
                <strong>{moodLabels[Number(item.mood) - 1]}</strong><small>{dateLabel(item.created_at)}</small>
                <p className="live-content" translate="no">{item.note}</p>
              </article>
            ))}</details>}
          </Panel>
        </div>
      )}
      {tab === "Actividades" && (
        <Panel title="Actividades">
          <p>Marca las actividades que hayas realizado hoy.</p>
          <Feedback state={completed} skeleton="progress" />
          {completed.data && <div className="wellbeing-progress"><label htmlFor="activity-progress">Actividades realizadas hoy</label><progress id="activity-progress" max={activities.length} value={todayActivities.size} /><span>{todayActivities.size}/{activities.length}</span></div>}
          <div className="wellbeing-activities">
            {activities.map((activity, index) => {
              const Icon = activityIcons[index];
              const done = todayActivities.has(activity);
              return <article key={activity} className="wellbeing-activity">
                <span className="aluna-icon-tile"><Icon size={22} aria-hidden="true" /></span><h3>{activity}</h3>
                {done ? <StatusBadge status="completed" label="Realizada" /> : <button
                  disabled={action.busy || completed.loading || !!completed.error}
                  onClick={(event) => void action.run(async () => {
                    await dataService.add("activities", { activity });
                    await completed.reload();
                  }, "Actividad registrada.", "success", event.currentTarget)}
                ><Check size={16} aria-hidden="true" /> Marcar como realizada</button>}
              </article>;
            })}
          </div>
          <details><summary>Historial</summary><Empty items={completed.data} />{completed.data?.map((item) => <p key={item.id}>{item.day} · {item.activity}</p>)}</details>
        </Panel>
      )}
      {tab === "Cuestionario" && <StudentQuestionnaires navigate={navigate} />}
    </div>
  );
}
