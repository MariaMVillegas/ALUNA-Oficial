import { useViewState, Back, useExitGuard } from "./navigation";
import { SkeletonScreen } from "./Skeletons";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Alert, Badge, Button, Card, Checkbox, ListGroup, Progress, Radio, Select } from "flowbite-react";
import { ArrowLeft, ArrowRight, Brain, ChevronRight, CircleCheck, ClipboardCheck, ClipboardList, Clock3, House, LayoutGrid, LockKeyhole, Play, UsersRound, type LucideIcon } from "lucide-react";
import {
  evaluationService as service, type StudentEvaluations, type Submission, type Version, type Question, type Answer,
} from "../application/evaluations";
import { useAction, useLoad } from "../application/hooks";
import { dateLabel, questions as originalQuestions } from "../domain/models";
import { Panel, Feedback, Confirm, StatusBadge } from "./ui";
import { parseDateTime } from "../i18n/formats";
import "./student-questionnaires.css";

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
    <li key={index}><strong>{question.text}</strong><p translate={answers[index] != null ? "no" : undefined}>{answerText(question, answers[index])}</p></li>
  ))}</ol>;
}

function candidate(data: StudentEvaluations, version: Version) {
  const rows = data.history.filter((item) => item.version_id === version.id || (!item.version_id && version.id === baseVersion));
  return rows.find((item) => item.state === "submitted") ?? rows[0];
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
        label={saved?.state === "submitted" ? "Respondido" : saved?.state === "draft" ? "En progreso" : "Pendiente"} />}
      {saved?.state === "submitted" && <small>{when(saved)}</small>}
    </div>
    <Feedback state={data} context="Cuestionarios" skeleton="action" /><Feedback state={action} />
    {data.loading && !data.data ? null : version ? <button className="aluna-button-primary" disabled={action.busy} onClick={(event) => {
      if (saved) navigate("Cuestionarios:" + saved.id);
      else void action.run(async () => {
        const draft = await service.start(version.id);
        navigate("Cuestionarios:" + draft.id);
      }, "Cuestionario iniciado.", "success", event.currentTarget);
    }}>{saved?.state === "submitted" ? "Ver mis respuestas" : saved ? "Continuar cuestionario" : "Iniciar cuestionario"}</button>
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

export function QuestionControl({ question, value, change, name, student = false }: { question: Question; value: Answer; change: (value: Answer) => void; name: string; student?: boolean }) {
  if (question.type === "short" || question.type === "long") {
    const props = { "aria-label": question.text, value: typeof value === "string" ? value : "", maxLength: question.type === "short" ? 250 : 1600,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(e.target.value.trim() ? e.target.value : null) };
    return question.type === "short" ? <input type="text" {...props} /> : <textarea {...props} />;
  }
  const choices: Array<{ answer: boolean | number; label: string }> = question.type === "rating"
    ? Array.from({ length: (question.max ?? 5) - (question.min ?? 1) + 1 }, (_, i) => ({ answer: i + (question.min ?? 1), label: String(i + (question.min ?? 1)) }))
    : question.type === "boolean" ? [{ answer: true, label: "Sí" }, { answer: false, label: "No" }]
    : (question.options ?? []).map((label, i) => ({ label, answer: i }));
  const multiple = question.type === "multiple";
  const Control = multiple ? Checkbox : Radio;
  return <div className="evaluation-options">{choices.map((choice, i) => {
    const props = {
      name,
      checked: multiple ? Array.isArray(value) && value.includes(i) : choice.answer === value,
      onChange: () => {
        if (question.type !== "multiple") return change(choice.answer);
        const selected = Array.isArray(value) ? value : [];
        const next = selected.includes(i) ? selected.filter((n) => n !== i) : [...selected, i];
        change(next.length ? next : null);
      },
    };
    return <label key={i}>
      {student ? <Control className="student-question-choice" {...props} /> : <input type={multiple ? "checkbox" : "radio"} {...props} />}
      <span translate="no">{choice.label}</span>
    </label>;
  })}</div>;
}

const cardTheme = { root: { children: "student-questionnaire-card-body" } };

function QuestionnaireHeading({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description?: string }) {
  return <header className="student-questionnaire-heading">
    <span className="student-questionnaire-icon"><Icon aria-hidden="true" /></span>
    <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
  </header>;
}

function QuestionnaireStatus({ label, complete = false, closed = false }: { label: string; complete?: boolean; closed?: boolean }) {
  return <Badge className="student-questionnaire-badge" data-status={complete ? "complete" : closed ? "closed" : "pending"}>
    {label}
  </Badge>;
}

function QuestionnaireEmpty({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return <div className="student-questionnaire-empty" role="status" aria-live="polite">
    <span className="student-questionnaire-icon"><Icon aria-hidden="true" /></span>
    <p>{children}</p>
  </div>;
}

function Wizard({ item, close, onSaved, navigate }: { item: Submission; close: () => void; onSaved: (updated: Submission, finished: boolean) => Promise<void>; navigate: (page: string) => void }) {
  const questions = getQuestions(item);
  const [answers, setAnswers] = useState(() => fromJSON(item.answers));
  const [savedAnswers, setSavedAnswers] = useState(answers);
  const [destination, setDestination] = useState<() => void>();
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
  const dirty = !finished && JSON.stringify(answers) !== JSON.stringify(savedAnswers);
  const blocked = step === questions.length - 1 ? !finishedRequired : current.required !== false && answers[step] === null;
  function leave(next: () => void) {
    if (action.busy) return;
    if (dirty) setDestination(() => next);
    else next();
  }
  useExitGuard(() => dirty || action.busy, leave);
  const save = async (finish: boolean, next?: number) => {
    const ok = await action.run(async () => {
      const result = await service.save(item.id, { answers, revision, finish, ...(!general && finish ? { shareResponses: consent } : {}) });
      setRevision(result.revision);
      setSavedAnswers(answers);
      if (finish) {
        setConfirm(false);
        setFinished(true);
      } else if (next !== undefined) setStep(next);
      await onSaved({ ...item, answers, revision: result.revision }, finish);
    }, finish ? "Evaluación enviada." : "Avance guardado.");
    return ok;
  };
  if (finished) return <Card theme={cardTheme} className="student-questionnaire-card student-questionnaire-wizard">
    <QuestionnaireHeading icon={CircleCheck} title="Gracias por dedicarte este momento" />
    <Alert color="success" className="student-questionnaire-success" role="status">Tu evaluación quedó registrada. Puedes consultarla en tu historial.</Alert>
    <Button type="button" className="student-questionnaire-primary" onClick={close}>Volver al historial</Button>
    <Button type="button" className="student-questionnaire-secondary" onClick={() => navigate("Recursos")}>Explorar recursos de bienestar</Button>
  </Card>;
  return <Card theme={cardTheme} className="student-questionnaire-card student-questionnaire-wizard">
    <Back label="Volver a cuestionarios" disabled={action.busy} onClick={() => leave(close)} />
    <QuestionnaireHeading icon={ClipboardList} title={evaluationTitle(item)} />
    <p>{general ? "Participar es voluntario. Al enviar el cuestionario, el equipo profesional activo de ALUNA podrá consultar tus respuestas." : "Participar es voluntario. Tu evaluación solo se comparte si autorizas el acceso."}</p>
    <Feedback state={action} />
    <div className="student-questionnaire-progress">
      <div><strong><span>Pregunta</span> {step + 1}/{questions.length}</strong><span>{answered}/{questions.length}</span></div>
      <Progress progress={answered * 100 / questions.length} textLabel="Preguntas respondidas"
        aria-valuenow={answered} aria-valuemin={0} aria-valuemax={questions.length}
        theme={{ base: "student-questionnaire-progress-track", color: { default: "student-questionnaire-progress-fill" } }} />
    </div>
    <fieldset key={step} className="evaluation-question" disabled={action.busy}>
      <legend tabIndex={-1} ref={prompt}>{current.text} {current.required === false && <small>Opcional</small>}</legend>
      <QuestionControl student name="evaluation-answer" question={current} value={answers[step]} change={(next) => setAnswers(answers.map((value, index) => index === step ? next : value))} />
    </fieldset>
    {!general && step === questions.length - 1 && <label className="evaluation-consent">
      <Checkbox className="student-question-choice" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
      <span>Autorizo a <strong>{item.creator_name}</strong> a consultar este envío. Puedo revocar el acceso desde el historial.</span>
    </label>}
    <p id="question-required" role="status" className="text-sm text-muted empty:sr-only">
      {blocked && (current.type === "short" || current.type === "long"
        ? "Escribe una respuesta para continuar." : "Selecciona una respuesta para continuar.")}
    </p>
    <div className="student-questionnaire-wizard-actions">
      <div>
        <Button type="button" className="student-questionnaire-secondary" disabled={step === 0 || action.busy} onClick={() => setStep(step - 1)}><ArrowLeft aria-hidden="true" />Anterior</Button>
        {step < questions.length - 1
          ? <Button type="button" className="student-questionnaire-primary" aria-describedby={blocked ? "question-required" : undefined} disabled={blocked || action.busy} onClick={() => void save(false, step + 1)}>Siguiente<ArrowRight aria-hidden="true" /></Button>
          : <Button type="button" className="student-questionnaire-primary" aria-describedby={blocked ? "question-required" : undefined} disabled={blocked || action.busy} onClick={() => setConfirm(true)}>Finalizar</Button>}
      </div>
      <div>
        <Button type="button" className="student-questionnaire-secondary" disabled={action.busy} onClick={() => void save(false)}>Guardar avance</Button>
      </div>
    </div>
    {destination && <Confirm message="Tienes respuestas sin guardar. ¿Qué deseas hacer?"
      busy={action.busy} error={action.error} cancelLabel="Seguir respondiendo" confirmLabel="Guardar y salir"
      onCancel={() => setDestination(undefined)}
      onConfirm={async () => { if (await save(false)) destination(); }}
      extraAction={<button type="button" disabled={action.busy} onClick={destination}>Salir sin guardar</button>} />}
    {confirm && <Confirm message={general ? "¿Enviar la evaluación al equipo profesional activo de ALUNA?" : consent ? "¿Enviar la evaluación y compartir sus respuestas con el destinatario indicado?" : "¿Enviar la evaluación sin compartir tus respuestas?"}
      busy={action.busy} error={action.error} onCancel={() => setConfirm(false)} onConfirm={() => void save(true)} />}
  </Card>;
}

export function InitialQuestionnaire({ navigate }: { navigate: (page: string) => void }) {
  const opening = useLoad(async () => {
    const data = await service.student();
    const version = data.catalog.find((item) => item.family_id === baseVersion);
    if (!version) throw Error("El cuestionario inicial no está disponible en este momento.");
    const saved = candidate(data, version);
    return saved ? { id: saved.id } : service.start(version.id);
  });
  if (opening.data) return <StudentQuestionnaires initialId={opening.data.id} navigate={navigate} />;
  return <Panel title={originalTitle}>
    <Feedback state={opening} skeleton="question" />
    <button type="button" onClick={() => navigate("Cuestionarios")}>Ver todos los cuestionarios</button>
  </Panel>;
}

export function StudentQuestionnaires({ initialId, navigate }: { initialId?: string; navigate: (page: string) => void }) {
  const data = useLoad(service.student);
  const action = useAction();
  const [selected, select] = useViewState("Questionnaires.selected", initialId, true);
  const [category, setCategory] = useViewState("Questionnaires.category", "");
  const [filter, setFilter] = useViewState("Questionnaires.filter", "");
  const [share, setShare] = useState(false);
  const result = data.data;
  // Keep successful saves current for Back/Forward without refetching on every step.
  const updates = useRef(new Map<string, Submission>());
  const original = result?.history.find((row) => row.id === selected);
  const update = original && updates.current.get(original.id);
  const item = original?.state === "draft" && update && update.revision > original.revision ? update : original;
  // Keep the current wizard mounted to show its confirmation after refresh.
  const [editing, setEditing] = useState<Submission>();
  useLayoutEffect(() => { setEditing(undefined); setShare(false); }, [selected]);
  const draft = (editing?.id === selected ? editing : undefined) ?? (item?.state === "draft" ? item : undefined);
  const close = () => { select(undefined); setEditing(undefined); setShare(false); };
  if (selected && !item && !draft) return <Panel title="Cuestionarios">
    <Back label="Volver a cuestionarios" onClick={close} />
    <Feedback state={data} skeleton="question" />
  </Panel>;
  if (draft) return <Wizard key={draft.id} item={draft} navigate={navigate} close={close} onSaved={async (updated, finished) => {
    if (!finished) { updates.current.set(updated.id, updated); return; }
    updates.current.delete(updated.id);
    setEditing(updated);
    await data.reload();
  }} />;
  if (item && result) {
    const active = result.consents.filter((consent) => consent.submission_id === item.id && !consent.revoked_at && !consent.ended_at);
    const audience = item.creator_name || "el equipo profesional activo de Aluna";
    return <Panel title={evaluationTitle(item)}><Back label="Volver a cuestionarios" onClick={close} /><p>{when(item)}</p><AnswerList item={item} />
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

    </Panel>;
  }
  const categories = [...new Set([...(result?.catalog ?? []).map((v) => v.category), ...(result?.history ?? []).map((v) => v.category ?? "Bienestar emocional")])];
  const catalog = result?.catalog.filter((v) => (!category || v.category === category) &&
    (!filter || (candidate(result, v)?.state ?? "pending") === filter)) ?? [];
  const completed = new Set(result?.history.filter(row => row.state === "submitted").map(row => row.version_id ?? baseVersion));
  const history = result?.history.filter((row) => (row.state !== "draft" || !completed.has(row.version_id ?? baseVersion)) && !row.creator_name && (!category || (row.category ?? "Bienestar emocional") === category) && (!filter || row.state === filter)) ?? [];
  return <section className="student-questionnaires" aria-labelledby="student-questionnaires-title">
    <header className="student-questionnaire-hero">
      <nav aria-label="Ruta de navegación">
        <button type="button" onClick={() => navigate("Inicio")}><House aria-hidden="true" />Inicio</button>
        <ChevronRight aria-hidden="true" />
        <span aria-current="page">Cuestionarios</span>
      </nav>
      <div className="student-questionnaire-intro">
        <span className="student-questionnaire-icon"><ClipboardList aria-hidden="true" /></span>
        <div>
          <h1 id="student-questionnaires-title">Cuestionarios</h1>
          <p>Registra tu bienestar a tu ritmo. Estos cuestionarios no generan diagnósticos.</p>
          <p>Conócete mejor, reflexiona sobre tus emociones y hábitos de bienestar.</p>
        </div>
      </div>
      <img src="/aluna/activity.png" width="336" height="162" alt="" />
    </header>
    <Feedback state={action} />
    <div className="student-questionnaire-filters">
      <label><LayoutGrid aria-hidden="true" /><span>Categoría</span>
        <Select className="student-questionnaire-select" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Todas</option>{categories.map((name) => <option key={name} value={name}>{name}</option>)}
        </Select>
      </label>
      <label><ClipboardCheck aria-hidden="true" /><span>Estado</span>
        <Select className="student-questionnaire-select" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Todos</option><option value="pending">Pendiente</option><option value="draft">En progreso</option><option value="submitted">Respondido</option>
        </Select>
      </label>
    </div>
    <Card theme={cardTheme} className="student-questionnaire-card">
      <QuestionnaireHeading icon={ClipboardList} title="Cuestionarios disponibles" description="Explora y completa los cuestionarios para conocer tu bienestar." />
      <Feedback state={data} context="Cuestionarios" skeleton="questionnaires" />
      {result && catalog.length === 0 && <QuestionnaireEmpty icon={ClipboardList}>
        {category || filter ? <>No hay cuestionarios para este filtro.
          <button type="button" className="aluna-link-button" onClick={() => { setCategory(""); setFilter(""); }}>Limpiar búsqueda</button>
        </> : "Todavía no hay cuestionarios en el catálogo."}
      </QuestionnaireEmpty>}
      {catalog.map((v) => {
        const saved = result && candidate(result, v);
        const count = fromJSON<Question[]>(v.questions).length;
        const Icon = v.family_id === baseVersion ? Brain : ClipboardList;
        return <article className="student-questionnaire-catalog" key={v.id}>
          <span className="student-questionnaire-icon"><Icon aria-hidden="true" /></span>
          <div className="student-questionnaire-summary">
            <h3>{v.title}</h3><p>{v.description}</p>
            <div className="student-questionnaire-meta">
              <QuestionnaireStatus complete={saved?.state === "submitted"} label={saved?.state === "submitted" ? "Respondido" : saved ? "En progreso" : "Pendiente"} />
              <span>{count} <span>{count === 1 ? "pregunta" : "preguntas"}</span></span>
            </div>
          </div>
          <Button type="button" className="student-questionnaire-primary" disabled={action.busy} onClick={() => {
            if (saved) select(saved.id);
            else void action.run(async () => { const draft = await service.start(v.id); await data.reload(); select(draft.id); }, "Cuestionario iniciado.");
          }}><Play aria-hidden="true" />{saved?.state === "draft" ? "Continuar" : saved ? "Ver mis respuestas" : "Iniciar"}</Button>
        </article>;
      })}
    </Card>
    <div className="student-questionnaire-columns">
      <Card theme={cardTheme} className="student-questionnaire-card">
        <QuestionnaireHeading icon={Clock3} title="Historial" description="Revisa los cuestionarios que ya completaste." />
        {data.loading && !data.data && <SkeletonScreen variant="record" />}
        {result && history.length === 0 && <QuestionnaireEmpty icon={Clock3}>{category || filter ? "No se encontraron resultados." : "Todavía no tienes respuestas guardadas."}</QuestionnaireEmpty>}
        {history.length > 0 && <ListGroup className="student-questionnaire-list">{history.map((row) => <li className="student-questionnaire-record" key={row.id}>
          <span className="student-questionnaire-icon"><ClipboardCheck aria-hidden="true" /></span>
          <div className="student-questionnaire-summary">
            <h3>{evaluationTitle(row)}</h3><p>{when(row)}</p>
            <QuestionnaireStatus complete={row.state !== "draft"} label={row.state === "draft" ? "En progreso" : "Respondido"} />
          </div>
          <Button type="button" className="student-questionnaire-secondary" onClick={() => select(row.id)}>
            {row.state === "draft" ? "Continuar" : "Ver mis respuestas"}<ChevronRight aria-hidden="true" />
          </Button>
        </li>)}</ListGroup>}
      </Card>
      <Card theme={cardTheme} className="student-questionnaire-card">
        <QuestionnaireHeading icon={UsersRound} title="Formularios asignados por profesionales" description="Cuestionarios que te ha compartido tu profesional." />
        {data.loading && !data.data && <SkeletonScreen variant="record" />}
        {result?.assignedForms.length === 0 && <QuestionnaireEmpty icon={ClipboardCheck}>Todavía no tienes formularios asignados.</QuestionnaireEmpty>}
        {!!result?.assignedForms.length && <ListGroup className="student-questionnaire-list">{result.assignedForms.map((form) => {
          const completed = form.response_state === "submitted";
          const closed = form.state !== "published" || !!(form.deadline && parseDateTime(form.deadline).getTime() <= Date.now());
          return <li className="student-questionnaire-record" key={form.recipient_id}>
            <span className="student-questionnaire-icon"><ClipboardList aria-hidden="true" /></span>
            <div className="student-questionnaire-summary">
              <h3>{form.title}</h3><p>{form.description}</p>
              <p translate="no">{form.creator_name}</p><p>Asignado: {dateLabel(form.assigned_at)}</p>
              {form.deadline && <p>Fecha límite: {dateLabel(form.deadline)}</p>}
              <QuestionnaireStatus complete={completed} closed={closed} label={completed ? "Respondido" : closed ? "Cerrado" : form.response_state === "draft" ? "En progreso" : "Pendiente"} />
            </div>
            <Button type="button" className="student-questionnaire-secondary" disabled={action.busy || (closed && !completed)} onClick={() => {
              if (form.submission_id) select(form.submission_id);
              else void action.run(async () => {
                const started = await service.start(form.id);
                await data.reload();
                select(started.id);
              }, "Formulario iniciado.");
            }}>{completed ? "Ver mis respuestas" : form.response_state === "draft" ? "Continuar" : "Responder"}</Button>
          </li>;
        })}</ListGroup>}
      </Card>
    </div>
  </section>;
}
