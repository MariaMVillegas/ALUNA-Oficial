import { useViewState, Back, Navigation } from "./navigation";
import { useContext, useEffect, useState } from "react";
import { evaluationService as service, type Answer, type FormInput, type ProfessionalForm, type Question, type QuestionType } from "../application/evaluations";
import { useAction, useLoad } from "../application/hooks";
import { dateLabel } from "../domain/models";
import { dayInLima, formatTime, parseDateTime } from "../i18n/formats";
import { evaluationTitle, fromJSON, QuestionControl, when } from "./Questionnaires";
import { ReviewForm } from "./EvaluationManagement";
import { Confirm, Empty, Feedback, Field, Pagination, Panel, StatusBadge, useEditorGuard } from "./ui";

const tabs = ["Respuestas generales", "Mis formularios", "Crear formulario", "Respuestas recibidas"] as const;
const types: Record<QuestionType, string> = {
  short: "Texto corto", long: "Texto largo", single: "Selección única",
  multiple: "Selección múltiple", boolean: "Sí o No", rating: "Escala de valoración",
};
const states = { pending: "Pendiente", draft: "En progreso", submitted: "Respondido" };
const reviewStates = { pending: "Pendiente de revisión", in_review: "En revisión", reviewed: "Revisada" };
const newQuestion = (): Question => ({ text: "", type: "short", required: true });

function FormPreview({ questions }: { questions: Question[] }) {
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  return <div className="evaluation-editor">{questions.map((question, i) => <fieldset key={i} className="evaluation-question">
    <legend>{i + 1}. {question.text || "Pregunta sin título"}{question.required === false && " · Opcional"}</legend>
    <QuestionControl name={"preview-" + i} question={question} value={answers[i] ?? null}
      change={(value) => setAnswers((previous) => ({ ...previous, [i]: value }))} />
  </fieldset>)}</div>;
}

function Builder({ draft, save, busy, editorRef, cancel }: { draft?: ProfessionalForm; save: (input: FormInput) => Promise<void>; busy: boolean; editorRef: ReturnType<typeof useEditorGuard>["ref"]; cancel: () => void }) {
  const [questions, setQuestions] = useState(() => draft ? fromJSON(draft.questions) : [newQuestion()]);
  const [audience, setAudience] = useState<"individual" | "all">(draft?.audience ?? "individual");
  const [student, setStudent] = useState(draft?.target_student_id ?? "");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState(false);
  const students = useLoad(() => service.formStudents(search, student), [search, student]);
  const date = draft?.deadline ? parseDateTime(draft.deadline) : null;
  useEffect(() => {
    const timeout = window.setTimeout(() => setSearch(query), 250);
    return () => window.clearTimeout(timeout);
  }, [query]);
  const update = (index: number, patch: Partial<Question>) => setQuestions((items) => items.map((q, i) => i === index ? { ...q, ...patch } : q));
  const move = (index: number, offset: number) => setQuestions((items) => {
    const next = [...items];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    return next;
  });
  return <form ref={editorRef} className="scroll-mt-24" data-editor-state={JSON.stringify([questions, audience, student])} onSubmit={(e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const deadline = String(data.get("deadline") || "");
    void save({ title: String(data.get("title")), description: String(data.get("description")), questions,
      audience, studentId: audience === "individual" ? student : undefined,
      deadline: deadline ? new Date(deadline + "-05:00").toISOString() : null, publish: button?.value === "publish" });
  }}>
    <Back label="Volver" onClick={cancel} disabled={busy} />
    <Field label="Título"><input name="title" required maxLength={180} defaultValue={draft?.title} /></Field>
    <Field label="Descripción"><textarea name="description" required maxLength={500} defaultValue={draft?.description} /></Field>
    <Field label="Fecha límite opcional (hora de Lima)"><input type="datetime-local" name="deadline" defaultValue={date ? dayInLima(date) + "T" + formatTime(date) : ""} /></Field>
    {questions.map((q, i) => <fieldset className="evaluation-editor" key={i}><legend>Pregunta {i + 1}</legend>
      <Field label="Pregunta"><input required maxLength={500} value={q.text} onChange={(e) => update(i, { text: e.target.value })} /></Field>
      <Field label="Tipo de pregunta"><select value={q.type} onChange={(e) => {
        const type = e.target.value as QuestionType;
        update(i, { type, options: q.options ?? ["", ""], min: q.min ?? 1, max: q.max ?? 5 });
      }}>{Object.entries(types).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      {(q.type === "single" || q.type === "multiple") && <div className="evaluation-editor">
        {q.options?.map((option, j) => <div className="live-actions" key={j}>
          <Field label={"Opción " + (j + 1)}><input required maxLength={180} value={option}
            onChange={(e) => update(i, { options: q.options?.map((value, k) => k === j ? e.target.value : value) })} /></Field>
          <button type="button" disabled={(q.options?.length ?? 0) <= 2} onClick={() => update(i, { options: q.options?.filter((_, k) => k !== j) })}>Quitar opción</button>
        </div>)}
        <button type="button" disabled={(q.options?.length ?? 0) >= 12} onClick={() => update(i, { options: [...(q.options ?? []), ""] })}>Añadir opción</button>
      </div>}
      {q.type === "rating" && <div className="live-actions">
        <Field label="Mínimo"><input type="number" required min={0} max={99} value={q.min} onChange={(e) => update(i, { min: Number(e.target.value) })} /></Field>
        <Field label="Máximo"><input type="number" required min={(q.min ?? 0) + 1} max={Math.min(100, (q.min ?? 0) + 20)} value={q.max} onChange={(e) => update(i, { max: Number(e.target.value) })} /></Field>
      </div>}
      <label><input type="checkbox" checked={q.required} onChange={(e) => update(i, { required: e.target.checked })} /> Obligatoria</label>
      <div className="live-actions"><button type="button" disabled={!i} onClick={() => move(i, -1)}>Subir pregunta</button>
        <button type="button" disabled={i === questions.length - 1} onClick={() => move(i, 1)}>Bajar pregunta</button>
        <button type="button" disabled={questions.length === 1} onClick={() => setQuestions(questions.filter((_, n) => n !== i))}>Eliminar pregunta</button></div>
    </fieldset>)}
    <button type="button" disabled={questions.length >= 50} onClick={() => setQuestions([...questions, newQuestion()])}>Añadir pregunta</button>
    <Field label="Destinatarios"><select value={audience} onChange={(e) => setAudience(e.target.value as typeof audience)}>
      <option value="individual">Un usuario específico</option><option value="all">Todos los usuarios activos</option>
    </select></Field>
    {audience === "individual" && <>
      <Feedback state={students} context="Usuario" /><Field label="Buscar usuario"><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></Field>
      <Field label="Usuario"><select required value={student} onChange={(e) => setStudent(e.target.value)}><option value="">Selecciona un usuario</option>
        {students.data?.map((s) =>
          <option key={s.id} value={s.id}>{s.name}{s.career ? " · " + s.career : ""}</option>)}
      </select></Field>
      {students.data && <Empty items={students.data} message="No hay usuarios que coincidan con esta búsqueda." />}
    </>}
    <div className="live-actions">
      <button type="button" aria-expanded={preview} onClick={() => setPreview(!preview)}>Previsualizar</button>
      <button type="submit" value="draft" formNoValidate disabled={busy}>Guardar como borrador</button>
      <button type="submit" value="publish" className="aluna-button-primary" disabled={busy}>Publicar y asignar</button>
      <button type="button" disabled={busy} onClick={cancel}>Cancelar</button>
    </div>
    {preview && <><h3>Vista previa</h3><FormPreview questions={questions} /></>}
  </form>;
}

export function ProfessionalForms() {
  const [tab, setTab] = useViewState<(typeof tabs)[number]>("forms.tab", tabs[0], "tab");
  const [query, setQuery] = useViewState("ProfessionalForms.query", "");
  const [filter, setFilter] = useViewState("ProfessionalForms.filter", "");
  const [formId, setFormId] = useViewState("ProfessionalForms.formId", "");
  const [reviewId, setReviewId] = useViewState("ProfessionalForms.reviewId", "", true);
  const [editing, setEditing] = useViewState<ProfessionalForm | undefined>("forms.editing", undefined);
  const guard = useEditorGuard();
  const nav = useContext(Navigation);
  const [viewing, setViewing] = useViewState<ProfessionalForm | undefined>("ProfessionalForms.viewing", undefined, true);
  const [archive, setArchive] = useState<ProfessionalForm>();
  const [generalPage, setGeneralPage] = useViewState("ProfessionalForms.generalPage", 1);
  const [generalSearch, setGeneralSearch] = useViewState("ProfessionalForms.generalSearch", "");
  const [rosterPage, setRosterPage] = useViewState("ProfessionalForms.rosterPage", 1);
  const [rosterQuery, setRosterQuery] = useViewState("ProfessionalForms.rosterQuery", "");
  const [rosterSearch, setRosterSearch] = useViewState("ProfessionalForms.rosterSearch", "");
  const [rosterStatus, setRosterStatus] = useViewState("ProfessionalForms.rosterStatus", "");
  const general = useLoad(
    () => service.general({ page: generalPage, pageSize: 25, q: generalSearch, status: filter }),
    [generalPage, generalSearch, filter],
  );
  const myForms = useLoad(service.forms);
  const roster = useLoad(
    () => formId
      ? service.recipients(formId, { page: rosterPage, pageSize: 25, q: rosterSearch, status: rosterStatus })
      : Promise.resolve(null),
    [formId, rosterPage, rosterSearch, rosterStatus],
  );
  const action = useAction();
  const rows = general.data?.items ?? [];
  const recipientRows = roster.data?.items ?? [];
  useEffect(() => {
    if (query === generalSearch) return;
    const timeout = window.setTimeout(() => {
      setGeneralPage(1);
      setGeneralSearch(query);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [query]);
  useEffect(() => {
    if (rosterQuery === rosterSearch) return;
    const timeout = window.setTimeout(() => {
      setRosterPage(1);
      setRosterSearch(rosterQuery);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [rosterQuery]);
  useEffect(() => {
    if (general.data && generalPage > general.data.pages) setGeneralPage(general.data.page);
  }, [general.data, generalPage]);
  useEffect(() => {
    if (roster.data && rosterPage > roster.data.pages) setRosterPage(roster.data.page);
  }, [roster.data, rosterPage]);
  const current = myForms.data?.find((item) => item.id === formId);
  const viewResponses = (id: string) => { setTab("Respuestas recibidas"); setFormId(id); setRosterPage(1); };
  if (reviewId) return <ReviewForm key={reviewId} id={reviewId} back={() => { setReviewId(""); void general.reload(); void roster.reload(); }} />;
  if (viewing) return <Panel title={viewing.title}><p>{viewing.description}</p>
    <Back label="Volver a mis formularios" onClick={() => setViewing(undefined)} /><FormPreview questions={fromJSON(viewing.questions)} /></Panel>;
  return <Panel title="Cuestionarios">
    {guard.dialog}
    <div className="aluna-tabs" role="group" aria-label="Cuestionarios">
      {tabs.map((label) => <button key={label} aria-pressed={tab === label} onClick={() => {
        if (tab !== label) guard.leave(() => {
          setTab(label);
          if (label === "Crear formulario") setEditing(undefined);
        });
      }}>{label}</button>)}
    </div>
    <Feedback state={action} />
    {tab === "Respuestas generales" && myForms.error && <Feedback state={myForms} context="Mis formularios" />}
    {tab === "Respuestas generales" && <>
      <div className="live-actions"><Field label="Buscar evaluación"><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></Field>
      <Field label="Estado"><select value={filter} onChange={(e) => { setFilter(e.target.value); setGeneralPage(1); }}><option value="">Todos</option>
        {Object.entries(reviewStates).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field></div>
      <Feedback state={general} context="Respuestas generales" skeleton="responses" />
      <Empty items={general.data ? rows : null} message="Todavía no hay respuestas autorizadas." filteredMessage="No hay respuestas generales autorizadas para este filtro."
        reset={generalSearch || filter ? () => { setQuery(""); setGeneralSearch(""); setFilter(""); setGeneralPage(1); } : undefined} />
      {!!rows.length && <div className="live-scroll" role="region" aria-label="Respuestas autorizadas desplazables" tabIndex={0}><table><thead><tr><th>Usuario</th><th>Ocupación</th><th>Cuestionario</th><th>Fecha</th><th>Estado</th><th>Acción</th></tr></thead>
        <tbody>{rows.map((item) => <tr key={item.consent_id}><td>{item.name}</td><td>{item.career || "—"}</td><td>{evaluationTitle(item)}</td><td>{when(item)}</td>
          <td><StatusBadge status={item.review_state === "reviewed" ? "completed" : "pending"} label={reviewStates[item.review_state]} /></td>
          <td><button onClick={() => setReviewId(item.consent_id)}>Ver respuestas</button></td></tr>)}</tbody></table></div>}
      {general.data && <Pagination page={general.data.page} pages={general.data.pages} total={general.data.total} onChange={setGeneralPage} />}
    </>}
    {tab === "Mis formularios" && <>
      <Feedback state={myForms} context="Mis formularios" skeleton="records" /><Empty items={myForms.data} message="Todavía no has creado formularios." />
      {myForms.data?.map((item) => <article key={item.id} className="live-row evaluation-history">
        <strong>{item.title}</strong><p>{item.description}</p><small>{dateLabel(item.created_at)} · Versión {item.version}</small>
        <p>{item.audience === "all" ? "Todos los usuarios activos al publicar" : item.target_name ?? "Asignación individual"}</p>
        <p>Asignados: {item.assigned_count} · Respondieron: {item.responded_count} · Pendientes: {item.assigned_count - item.responded_count}</p>
        <StatusBadge status={item.state} label={item.state === "published" ? "Publicado" : item.state === "draft" ? "Borrador" : "Archivado"} />
        <div className="live-actions"><button onClick={() => setViewing(item)}>Ver formulario</button>
          <button onClick={() => viewResponses(item.id)}>Ver respuestas y destinatarios</button>
          {item.state === "draft" && <button onClick={() => { setTab("Crear formulario"); setEditing(item); }}>Editar</button>}
          {item.state !== "draft" && <button onClick={() => { setTab("Crear formulario"); setEditing(item); }}>Crear nueva versión</button>}
          {item.state !== "inactive" && <button onClick={() => setArchive(item)}>Archivar</button>}
        </div>
      </article>)}
    </>}
    {tab === "Crear formulario" && <Builder editorRef={guard.ref} cancel={() => nav?.canBack ? nav.back() : guard.leave(() => setTab("Mis formularios"))}
      key={editing?.id ?? "new"} draft={editing} busy={action.busy} save={async (input) => {
      if (await action.run(async () => {
        await service.saveForm(editing?.state === "draft" ? editing.id : undefined,
          { ...input, previousId: editing?.state !== "draft" ? editing?.id : undefined });
        await myForms.reload();
      },
        input.publish ? "Formulario publicado y asignado." : "Borrador guardado.")) { setEditing(undefined); setTab("Mis formularios"); }
    }} />}
    {tab === "Respuestas recibidas" && <>
      <Back />
      <Feedback state={myForms} context="Mis formularios" />
      <Field label="Formulario"><select value={formId} onChange={(e) => { setFormId(e.target.value); setRosterPage(1); }}><option value="">Elige un formulario</option>
        {myForms.data?.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></Field>
      {current && <p>Participación: {current.assigned_count ? Math.round(current.responded_count / current.assigned_count * 100) : 0} %</p>}
      <div className="live-actions">
        <Field label="Buscar destinatario"><input type="search" value={rosterQuery} onChange={(e) => setRosterQuery(e.target.value)} /></Field>
        <Field label="Estado de respuesta"><select value={rosterStatus} onChange={(e) => { setRosterStatus(e.target.value); setRosterPage(1); }}>
          <option value="">Todos</option><option value="pending">Pendiente</option><option value="draft">En progreso</option><option value="submitted">Respondido</option>
        </select></Field>
      </div>
      {formId && <Feedback state={roster} context="Respuestas recibidas" skeleton="recipients" />}
      <Empty items={roster.data?.items ?? null} message="Este formulario todavía no tiene destinatarios."
        reset={rosterSearch || rosterStatus ? () => { setRosterQuery(""); setRosterSearch(""); setRosterStatus(""); setRosterPage(1); } : undefined} />
      {!!recipientRows.length && <div className="live-scroll" role="region" aria-label="Destinatarios del formulario desplazables" tabIndex={0}><table><thead><tr><th>Usuario</th><th>Asignación</th><th>Fecha de respuesta</th><th>Estado</th><th>Acción</th></tr></thead>
        <tbody>{recipientRows.map((item, i) => <tr key={i}><td>{item.name}</td><td>{dateLabel(item.assigned_at)}</td>
          <td>{item.submitted_at ? dateLabel(item.submitted_at) : "—"}</td><td>{states[item.response_state]}</td>
          <td>{item.consent_id ? <button onClick={() => setReviewId(item.consent_id!)}>Ver respuestas</button>
            : item.response_state === "submitted" ? "Sin autorización" : "—"}</td></tr>)}</tbody></table></div>}
      {roster.data && <Pagination page={roster.data.page} pages={roster.data.pages} total={roster.data.total} onChange={setRosterPage} />}
    </>}
    {archive && <Confirm message="¿Archivar este formulario? Se conservarán las respuestas ya enviadas." busy={action.busy} error={action.error}
      onCancel={() => setArchive(undefined)} onConfirm={() => void action.run(async () => {
        await service.archiveForm(archive.id); setArchive(undefined); await myForms.reload();
      }, "Formulario archivado.")} />}
  </Panel>;
}
