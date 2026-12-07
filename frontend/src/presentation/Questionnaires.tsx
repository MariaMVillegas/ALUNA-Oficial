import { useEffect, useRef, useState } from "react";
import { ClipboardList, LockKeyhole } from "lucide-react";
import {
  evaluationService as service, type StudentEvaluations, type Submission, type Version, type Question, type Answer,
} from "../application/evaluations";
import { useAction, useLoad } from "../application/hooks";
import { dateLabel, questions as originalQuestions } from "../domain/models";
import { Panel, Feedback, Empty, Field, Confirm, StatusBadge } from "./ui";
import { parseDateTime } from "../i18n/formats";

const originalTitle = "Cuestionario de bienestar";
const baseVersion = "00000000-0000-4000-8000-000000000018";
const originalItems = originalQuestions.map((text) => ({ text, options: ["Nunca", "Algunas veces", "Frecuentemente", "Siempre"] }));
export const fromJSON = <T,>(value: T | string): T => typeof value === "string" ? JSON.parse(value) : value;
export const getQuestions = (row: Pick<Submission, "questions">): Question[] => row.questions ? fromJSON(row.questions) : originalItems;
export const evaluationTitle = (row: { title: string | null }) => row.title ?? originalTitle;
export const when = (row: Pick<Submission, "submitted_at" | "created_at">) => dateLabel(row.submitted_at ?? row.created_at);

export function AnswerList({ item }: { item: Pick<Submission, "answers" | "questions"> }) {
  const answers = fromJSON(item.answers);
  return <ol className="evaluation-answers">{getQuestions(item).map((question, index) => (
    <li key={index}><strong>{question.text}</strong><p translate={typeof answers[index] === "string" ? "no" : undefined}>{answerText(question, answers[index])}</p></li>
  ))}</ol>;
}

function candidate(data: StudentEvaluations, version: Version) {
  const rows = data.history.filter((item) => item.version_id === version.id || (!item.version_id && version.id === baseVersion));
  return rows.find((item) => item.state === "draft") ?? rows[0];
}

export function QuestionnaireCard({ navigate }: { navigate: (page: string) => void }) {
  const data = useLoad(service.student);
  const action = useAction();
  const version = data.data?.catalog.find((item) => item.family_id === baseVersion) ?? data.data?.catalog[0];
  const saved = data.data && version ? candidate(data.data, version) : undefined;
  return <Panel title={version?.title ?? originalTitle} className="evaluation-featured">
    <p>{version?.description ?? "Evaluación voluntaria de bienestar emocional."}</p>
    <div className="live-actions"><span className="evaluation-privacy"><LockKeyhole size={16} aria-hidden="true" /> Confidencial</span>
      {version && <StatusBadge status={saved?.state === "submitted" ? "completed" : "pending"}
        label={saved?.state === "submitted" ? "Completado" : saved?.state === "draft" ? "En progreso" : "Pendiente"} />}
      {saved?.state === "submitted" && <small>{when(saved)}</small>}
    </div>
    <Feedback state={data} /><Feedback state={action} />
    {version ? <button className="aluna-button-primary" disabled={action.busy} onClick={(event) => {
      if (saved) navigate("Cuestionarios:" + saved.id);
      else void action.run(async () => {
        const draft = await service.start(version.id);
        navigate("Cuestionarios:" + draft.id);
      }, "Cuestionario iniciado.", "success", event.currentTarget);
    }}>{saved?.state === "submitted" ? "Consultar evaluación" : saved ? "Continuar cuestionario" : "Iniciar cuestionario"}</button>
      : <button onClick={() => navigate("Cuestionarios")}>Abrir cuestionarios</button>}
  </Panel>;
}

function answerText(question: Question, value: Answer) {
  if (value === null || value === undefined) return "Sin responder";
  if (Array.isArray(value)) return value.map((n) => question.options?.[n]).join(", ");
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "number" && question.type !== "rating") return question.options?.[value] ?? "Sin responder";
  return value;
}

export function QuestionControl({ question, value, change, name }: { question: Question; value: Answer; change: (value: Answer) => void; name: string }) {
  if (question.type === "short" || question.type === "long") {
    const props = { "aria-label": question.text, value: typeof value === "string" ? value : "", maxLength: question.type === "short" ? 250 : 1600,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(e.target.value.trim() ? e.target.value : null) };
    return question.type === "short" ? <input type="text" {...props} /> : <textarea {...props} />;
  }
  const choices: Array<{ answer: boolean | number; label: string }> = question.type === "rating"
    ? Array.from({ length: (question.max ?? 5) - (question.min ?? 1) + 1 }, (_, i) => ({ answer: i + (question.min ?? 1), label: String(i + (question.min ?? 1)) }))
    : question.type === "boolean" ? [{ answer: true, label: "Sí" }, { answer: false, label: "No" }]
    : (question.options ?? []).map((label, i) => ({ label, answer: i }));
  return <div className="evaluation-options">{choices.map((choice, i) => <label key={i}>
    <input type={question.type === "multiple" ? "checkbox" : "radio"} name={name}
      checked={question.type === "multiple" ? Array.isArray(value) && value.includes(i) : choice.answer === value}
      onChange={() => {
        if (question.type !== "multiple") return change(choice.answer);
        const selected = Array.isArray(value) ? value : [];
        const next = selected.includes(i) ? selected.filter((n) => n !== i) : [...selected, i];
        change(next.length ? next : null);
      }} />
    <span>{choice.label}</span>
  </label>)}</div>;
}

function Wizard({ item, close, reload }: { item: Submission; close: () => void; reload: () => Promise<void> }) {
  const questions = getQuestions(item);
  const [answers, setAnswers] = useState(() => fromJSON(item.answers));
  const [step, setStep] = useState(() => Math.max(0, answers.findIndex((value) => value === null)));
  const [revision, setRevision] = useState(item.revision);
  const [confirm, setConfirm] = useState(false);
  const [consent, setConsent] = useState(false);
  const [finished, setFinished] = useState(false);
  const action = useAction();
  const prompt = useRef<HTMLLegendElement>(null);
  useEffect(() => { prompt.current?.focus({ preventScroll: true }); }, [step]);
  const current = questions[step];
  const answered = answers.filter((value) => value !== null).length;
  const finishedRequired = questions.every((q, i) => q.required === false || answers[i] !== null);
  const general = !item.creator_name;
  const save = async (finish: boolean, next?: number) => {
    const ok = await action.run(async () => {
      const result = await service.save(item.id, { answers, revision, finish, ...(!general && finish ? { shareResponses: consent } : {}) });
      setRevision(result.revision);
      if (finish) {
        setConfirm(false);
        setFinished(true);
      } else if (next !== undefined) setStep(next);
    }, finish ? "Evaluación enviada." : "Avance guardado.");
    if (ok && finish) await reload();
  };
  if (finished) return <Panel title="Evaluación completada"><p>Tu evaluación quedó registrada. Puedes consultarla en tu historial.</p><button onClick={close}>Volver al historial</button></Panel>;
  return <Panel title={evaluationTitle(item)} className="evaluation-wizard">
    <p>{general ? "Participar es voluntario. Al enviar el cuestionario, el equipo profesional activo de ALUNA podrá consultar tus respuestas." : "Participar es voluntario. Tu evaluación solo se comparte si autorizas el acceso."}</p>
    <Feedback state={action} />
    <div className="wellbeing-progress"><span>Pregunta {step + 1} de {questions.length}</span>
      <progress aria-label="Preguntas respondidas" value={answered} max={questions.length} /><span>{answered}/{questions.length}</span>
    </div>
    <fieldset key={step} className="evaluation-question">
      <legend tabIndex={-1} ref={prompt}>{current.text} {current.required === false && <small>Opcional</small>}</legend>
      <QuestionControl name="evaluation-answer" question={current} value={answers[step]} change={(next) => setAnswers(answers.map((value, index) => index === step ? next : value))} />
    </fieldset>
    {!general && step === questions.length - 1 && <label className="evaluation-consent">
      <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
      <span>Autorizo a <strong>{item.creator_name}</strong> a consultar este envío. Puedo revocar el acceso desde el historial.</span>
    </label>}
    <div className="live-actions">
      <button disabled={step === 0 || action.busy} onClick={() => setStep(step - 1)}>Anterior</button>
      {step < questions.length - 1
        ? <button className="aluna-button-primary" disabled={(current.required !== false && answers[step] === null) || action.busy} onClick={() => void save(false, step + 1)}>Siguiente</button>
        : <button className="aluna-button-primary" disabled={!finishedRequired || action.busy} onClick={() => setConfirm(true)}>Finalizar</button>}
      <button disabled={action.busy} onClick={() => void save(false)}>Guardar avance</button>
      <button disabled={action.busy} onClick={() => { void reload(); close(); }}>Volver al historial</button>
    </div>
    {confirm && <Confirm message={general ? "¿Enviar la evaluación al equipo profesional activo de ALUNA?" : consent ? "¿Enviar la evaluación y compartir sus respuestas con el destinatario indicado?" : "¿Enviar la evaluación sin compartir tus respuestas?"}
      busy={action.busy} error={action.error} onCancel={() => setConfirm(false)} onConfirm={() => void save(true)} />}
  </Panel>;
}

export function InitialQuestionnaire({ navigate }: { navigate: (page: string) => void }) {
  const opening = useLoad(async () => {
    const data = await service.student();
    const version = data.catalog.find((item) => item.family_id === baseVersion);
    if (!version) throw Error("El cuestionario inicial no está disponible en este momento.");
    const saved = candidate(data, version);
    return saved?.state === "draft" ? { id: saved.id } : service.start(version.id);
  });
  if (opening.data) return <StudentQuestionnaires initialId={opening.data.id} navigate={navigate} />;
  return <Panel title={originalTitle}>
    <Feedback state={opening} />
    {opening.error && <button type="button" onClick={() => void opening.reload()}>Reintentar</button>}
    <button type="button" onClick={() => navigate("Cuestionarios")}>Ver todos los cuestionarios</button>
  </Panel>;
}

export function StudentQuestionnaires({ initialId, navigate }: { initialId?: string; navigate: (page: string) => void }) {
  const data = useLoad(service.student);
  const action = useAction();
  const [selected, select] = useState(initialId);
  const [category, setCategory] = useState("");
  const [filter, setFilter] = useState("");
  const [share, setShare] = useState(false);
  const result = data.data;
  const item = result?.history.find((row) => row.id === selected);
  // Keep the current wizard mounted to show its confirmation after refresh.
  const [editing, setEditing] = useState<Submission>();
  const draft = editing ?? (item?.state === "draft" ? item : undefined);
  const close = () => { select(undefined); setEditing(undefined); setShare(false); };
  if (draft) return <Wizard key={draft.id} item={draft} close={close} reload={async () => { setEditing(draft); await data.reload(); }} />;
  if (item && result) {
    const active = result.consents.filter((consent) => consent.submission_id === item.id && !consent.revoked_at && !consent.ended_at);
    const audience = item.creator_name || "el equipo profesional activo de Aluna";
    return <Panel title={evaluationTitle(item)}><p>{when(item)}</p><AnswerList item={item} />
      {result.recommendations.filter((rec) => rec.id_subm === item.id).map((rec) => <section className="evaluation-recommendation" key={rec.id}>
        <h3>Recomendación compartida</h3><p translate="no" className="live-content">{rec.recommendation}</p>
        {rec.activity && <p>{rec.activity}</p>}{rec.suggest_appointment && <button onClick={() => navigate("Mis citas")}>Consultar horarios de cita</button>}
      </section>)}
      <Feedback state={action} />
      {active.map((grant) => <div className="live-actions" key={grant.id}><p>Acceso autorizado para <strong>{grant.name || "el equipo profesional de Aluna"}</strong>.</p>
        <button disabled={action.busy} onClick={() => void action.run(async () => { await service.revoke(grant.id); await data.reload(); }, "Acceso revocado.")}>Revocar acceso</button>
      </div>)}
      {!active.some((grant) => grant.scope === (item.creator_name ? "creator" : "team")) && <div className="live-actions">
        <label><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /> Autorizo a <strong>{audience}</strong> a consultar este envío.</label>
        <button disabled={!share || action.busy} onClick={() => void action.run(async () => {
          await service.share(item.id); setShare(false); await data.reload();
        }, "Acceso autorizado.")}>Compartir evaluación</button>
      </div>}
      <button onClick={close}>Volver al historial</button>
    </Panel>;
  }
  const categories = [...new Set([...(result?.catalog ?? []).map((v) => v.category), ...(result?.history ?? []).map((v) => v.category ?? "Bienestar emocional")])];
  const catalog = result?.catalog.filter((v) => (!category || v.category === category) &&
    (!filter || (candidate(result, v)?.state ?? "pending") === filter)) ?? [];
  const history = result?.history.filter((row) => !row.creator_name && (!category || (row.category ?? "Bienestar emocional") === category) && (!filter || row.state === filter)) ?? [];
  return <Panel title="Cuestionarios">
    <p>Registra tu bienestar a tu ritmo. Estos cuestionarios no generan diagnósticos.</p>
    <Feedback state={data} /><Feedback state={action} />
    <div className="live-actions">
      <Field label="Categoría"><select value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Todas</option>{categories.map((name) => <option key={name} value={name}>{name}</option>)}</select></Field>
      <Field label="Estado"><select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">Todos</option><option value="pending">Pendiente</option><option value="draft">En progreso</option><option value="submitted">Completado</option></select></Field>
    </div>
    <h3>Cuestionarios generales</h3>
    {!data.loading && !data.error && <Empty items={catalog} message="No hay cuestionarios para este filtro." />}
    {catalog.map((v) => {
      const saved = result && candidate(result, v);
      return <article className="live-row evaluation-catalog" key={v.id}>
        <strong><ClipboardList size={17} aria-hidden="true" /> {v.title}</strong><p>{v.description}</p>
        <StatusBadge status={saved?.state === "submitted" ? "completed" : "pending"} label={saved?.state === "submitted" ? "Completado" : saved ? "En progreso" : "Pendiente"} />
        <button disabled={action.busy} onClick={() => {
          if (saved?.state === "draft") select(saved.id);
          else void action.run(async () => { const draft = await service.start(v.id); await data.reload(); select(draft.id); }, "Cuestionario iniciado.");
        }}>{saved?.state === "draft" ? "Continuar" : saved ? "Responder nuevamente" : "Iniciar"}</button>
      </article>;
    })}
    <h3>Historial</h3>
    {!data.loading && !data.error && <Empty items={history} />}
    {history.map((row) => <article className="live-row evaluation-history" key={row.id}>
      <strong>{evaluationTitle(row)}</strong><small>{when(row)}</small>
      <StatusBadge status={row.state === "draft" ? "pending" : "completed"} label={row.state === "draft" ? "En progreso" : "Completado"} />
      <button onClick={() => select(row.id)}>{row.state === "draft" ? "Continuar" : "Consultar evaluación"}</button>
    </article>)}
    <h3>Formularios asignados por profesionales</h3>
    {result && <Empty items={result.assignedForms} message="Todavía no tienes formularios asignados." />}
    {result?.assignedForms.map((form) => {
      const completed = form.response_state === "submitted";
      const closed = form.state !== "published" || !!(form.deadline && parseDateTime(form.deadline).getTime() <= Date.now());
      return <article className="live-row evaluation-history" key={form.recipient_id}>
        <strong>{form.title}</strong><p>{form.description}</p>
        <p translate="no">{form.creator_name}</p><p>Asignado: {dateLabel(form.assigned_at)}</p>
        {form.deadline && <p>Fecha límite: {dateLabel(form.deadline)}</p>}
        <StatusBadge status={completed ? "completed" : "pending"} label={completed ? "Respondido" : closed ? "Cerrado" : form.response_state === "draft" ? "En progreso" : "Pendiente"} />
        <button disabled={action.busy || (closed && !completed)} onClick={() => {
          if (form.submission_id) select(form.submission_id);
          else void action.run(async () => {
            const started = await service.start(form.id);
            await data.reload();
            select(started.id);
          }, "Formulario iniciado.");
        }}>{completed ? "Ver mis respuestas" : form.response_state === "draft" ? "Continuar" : "Responder"}</button>
      </article>;
    })}
  </Panel>;
}
