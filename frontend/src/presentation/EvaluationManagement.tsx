import { useViewState, Back, useFormChanges } from "./navigation";
import { useEffect, useState } from "react";
import { evaluationService as service, type Definition, type QueueItem, type Version } from "../application/evaluations";
import { useLoad, useAction } from "../application/hooks";
import { activities, dateLabel } from "../domain/models";
import { AnswerList, evaluationTitle, fromJSON, when } from "./Questionnaires";
import { Empty, Feedback, ReadFeedbackGroup, Field, Pagination, Panel, StatusBadge, useEditorGuard } from "./ui";

const reviewStatus = { pending: "Pendiente de revisión", in_review: "En revisión", reviewed: "Revisada" };
const versionStatus = { draft: "Borrador", validated: "Validado", published: "Publicado", inactive: "Inactivo" };

export function ReviewForm({ id, back }: { id: string; back: () => void }) {
  const data = useLoad(() => service.detail(id), [id]);
  const action = useAction();
  const item = data.data;
  const changes = useFormChanges();
  return <Panel title={item ? evaluationTitle(item) : "Evaluación"}>
    <Back label="Volver a evaluaciones" onClick={() => changes.leave(back)} /><Feedback state={data} skeleton="form" /><Feedback state={action} />
    {item && <><p>{when(item)}</p><AnswerList item={item} />
      {item.can_review && <form onChange={changes.onChange} onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        void action.run(async () => {
          await service.review(id, {
            observation: d.get("observation"), recommendation: d.get("recommendation"), activity: d.get("activity"),
            suggestAppointment: d.has("suggest"), reviewed: d.has("reviewed"), share: d.has("share"),
          });
          changes.saved();
        }, "Revisión guardada.");
      }}>
        <Field label="Observación privada del profesional"><textarea name="observation" maxLength={8000} defaultValue={item.observation ?? ""} /></Field>
        <Field label="Recomendación para la persona usuaria"><textarea name="recommendation" maxLength={5000} defaultValue={item.recommendation ?? ""} /></Field>
        <Field label="Actividad sugerida"><select name="activity" defaultValue={item.activity ?? ""}>
          <option value="">Sin actividad</option>{activities.map((a) => <option key={a} value={a}>{a}</option>)}
        </select></Field>
        <label><input type="checkbox" name="suggest" defaultChecked={!!item.suggest_appointment} /> Sugerir una cita psicológica</label>
        <label><input type="checkbox" name="share" /> Compartir la recomendación, la actividad o la sugerencia de cita con la persona usuaria</label>
        {item.shared_at && <p>Última recomendación compartida: {dateLabel(item.shared_at)}</p>}
        <label><input type="checkbox" name="reviewed" defaultChecked={item.review_state === "reviewed"} /> Marcar como revisada</label>
        <button className="aluna-button-primary" disabled={action.busy}>Guardar revisión</button>
      </form>}</>}
  </Panel>;
}

export function ProfessionalEvaluations() {
  const [page, setPage] = useViewState("EvaluationManagement.page", 1);
  const [query, setQuery] = useViewState("EvaluationManagement.query", "");
  const [search, setSearch] = useViewState("EvaluationManagement.search", "");
  const [filter, setFilter] = useViewState("EvaluationManagement.filter", "");
  const queue = useLoad(
    () => service.queue({ page, pageSize: 25, q: search, status: filter }),
    [page, search, filter],
  );
  const catalog = useLoad(service.catalog);
  const action = useAction();
  const [id, setId] = useViewState("EvaluationManagement.id", "", true);
  const rows = queue.data?.items ?? [];
  useEffect(() => {
    if (query === search) return;
    const timeout = window.setTimeout(() => {
      setPage(1);
      setSearch(query);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [query]);
  const drafts = catalog.data?.filter((v) => v.state === "draft");
  if (id) return <ReviewForm key={id} id={id} back={() => { setId(""); void queue.reload(); }} />;
  return <>
    <Panel title="Evaluaciones y seguimiento">
      <p>Solo aparecen los envíos autorizados por personas usuarias con una asignación vigente.</p>
      <div className="live-actions"><Field label="Buscar evaluación"><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></Field>
        <Field label="Estado"><select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}><option value="">Todos</option>
          {Object.entries(reviewStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field></div>
      <Feedback state={queue} context="Evaluaciones y seguimiento" skeleton="records" />
      {queue.data && <Empty items={rows} message="Todavía no hay evaluaciones autorizadas." filteredMessage="No hay evaluaciones autorizadas para este filtro."
        reset={search || filter ? () => { setQuery(""); setSearch(""); setFilter(""); setPage(1); } : undefined} />}
      {rows.map((row: QueueItem) => <article className="live-row evaluation-history" key={row.consent_id}>
        <strong translate="no">{row.name}</strong><span>{evaluationTitle(row)}</span><small>{when(row)}</small>
        <StatusBadge status={row.review_state === "reviewed" ? "completed" : "pending"} label={reviewStatus[row.review_state]} />
        <button onClick={() => setId(row.consent_id)}>Consultar evaluación</button>
      </article>)}
      {queue.data && <Pagination page={queue.data.page} pages={queue.data.pages} total={queue.data.total} onChange={setPage} />}
    </Panel>
    <Panel title="Validar cuestionarios">
      <Feedback state={catalog} context="Validar cuestionarios" skeleton="summaries" /><Feedback state={action} />
      <Empty items={drafts ?? null} message="No hay cuestionarios por validar." />
      {drafts?.map((v) => <details key={v.id}><summary>{v.title} · {v.version}</summary><p>{v.description}</p>
        <ol className="evaluation-answers">{fromJSON(v.questions).map((q, i) => <li key={i}><strong>{q.text}</strong><p>{q.options?.join(" · ")}</p></li>)}</ol>
        <button disabled={action.busy} onClick={() => void action.run(async () => {
          await service.validate(v.id); await catalog.reload();
        }, "Cuestionario validado.")}>Validar versión para publicación</button>
      </details>)}
    </Panel>
  </>;
}

function VersionEditor({ base, save, busy, cancel, editorRef }: { base?: Version; save: (definition: Definition & { previousId?: string }) => Promise<void>; busy: boolean; cancel: () => void; editorRef: ReturnType<typeof useEditorGuard>["ref"] }) {
  const initial = base ? fromJSON(base.questions) : [{ text: "", options: ["", ""] }];
  const [items, setItems] = useState(() => initial.map((q) => ({ text: q.text, options: (q.options ?? []).join("\n") })));
  const change = (index: number, field: "text" | "options", value: string) => setItems(items.map((item, i) => i === index ? { ...item, [field]: value } : item));
  return <form ref={editorRef} className="scroll-mt-24" data-editor-state={JSON.stringify(items)} onSubmit={(e) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    void save({ title: String(d.get("title")), category: String(d.get("category")), description: String(d.get("description")),
      previousId: base?.id, questions: items.map((q) => ({ text: q.text, options: q.options.split(/\r?\n/).map((v) => v.trim()).filter(Boolean) })),
    });
  }}>
    <Back label="Volver al listado" onClick={cancel} disabled={busy} />
    <Field label="Título"><input name="title" required maxLength={180} defaultValue={base?.title} /></Field>
    <Field label="Categoría"><input name="category" required maxLength={80} defaultValue={base?.category} /></Field>
    <Field label="Descripción"><textarea name="description" required maxLength={500} defaultValue={base?.description} /></Field>
    {items.map((q, i) => <fieldset key={i} className="evaluation-editor"><legend>Pregunta {i + 1}</legend>
      <Field label="Pregunta"><textarea required maxLength={500} value={q.text} onChange={(e) => change(i, "text", e.target.value)} /></Field>
      <Field label="Opciones (una por línea)"><textarea required value={q.options} onChange={(e) => change(i, "options", e.target.value)} /></Field>
      <button type="button" disabled={items.length === 1} onClick={() => setItems(items.filter((_, index) => i !== index))}>Quitar pregunta</button>
    </fieldset>)}
    <div className="live-actions"><button type="button" disabled={items.length >= 50} onClick={() => setItems([...items, { text: "", options: "" }])}>Añadir pregunta</button>
      <button className="aluna-button-primary" disabled={busy}>Guardar versión</button><button type="button" onClick={cancel}>Cancelar</button></div>
  </form>;
}

export function AdminEvaluations() {
  const data = useLoad(service.admin);
  const action = useAction();
  const [editor, edit] = useViewState<Version | "new" | undefined>("EvaluationManagement.editor", undefined, "inline");
  const guard = useEditorGuard();
  function open(next: Version | "new") {
    if (next === editor || (next !== "new" && editor !== "new" && next.id === editor?.id)) return guard.focus();
    guard.leave(() => edit(next));
  }
  const assignmentChanges = useFormChanges();
  const [student, setStudent] = useViewState("EvaluationManagement.student", "");
  const [studentQuery, setStudentQuery] = useViewState("EvaluationManagement.studentQuery", "");
  const [studentSearch, setStudentSearch] = useViewState("EvaluationManagement.studentSearch", "");
  const result = data.data;
  const students = useLoad(() => service.assignmentStudents(studentSearch, student), [studentSearch, student]);
  const assignment = useLoad(
    () => student ? service.currentAssignment(student) : Promise.resolve(null),
    [student],
  );
  const current = assignment.data?.professional_id ?? "";
  useEffect(() => {
    const timeout = window.setTimeout(() => setStudentSearch(studentQuery), 250);
    return () => window.clearTimeout(timeout);
  }, [studentQuery]);
  return <ReadFeedbackGroup>
    <Panel title="Gestión de cuestionarios">
      <Feedback state={action} /><button onClick={() => open("new")}>Nuevo cuestionario</button>
      {guard.dialog}
      {editor && <VersionEditor editorRef={guard.ref} key={typeof editor === "string" ? editor : editor.id} base={typeof editor === "string" ? undefined : editor} busy={action.busy} cancel={() => guard.leave(() => edit(undefined))}
        save={async (input) => {
          if (await action.run(async () => { await service.version(input); await data.reload(); }, "Versión guardada para validación.")) edit(undefined);
        }} />}
      <Feedback state={data} context="Cuestionarios" skeleton="records" />
      {!result && students.error && <Feedback state={students} context="Usuario" />}
      {!result && student && assignment.error && <Feedback state={assignment} context="Profesional" />}
      {result && <Empty items={result.catalog} message="Todavía no hay cuestionarios en el catálogo." />}
      {result?.catalog.map((v) => <article key={v.id} className="live-row evaluation-history">
        <strong>{v.title}</strong><small>{v.category} · {v.version}</small><StatusBadge status={v.state} label={versionStatus[v.state]} />
        <button onClick={() => open(v)}>Crear nueva versión</button>
        {v.state !== "draft" && <button disabled={action.busy} onClick={() => void action.run(async () => {
          await service.publish(v.id, v.state !== "published"); await data.reload();
        }, "Disponibilidad actualizada.")}>{v.state === "published" ? "Desactivar" : "Publicar"}</button>}
      </article>)}
    </Panel>
    {result && <Panel title="Asignación de profesionales">
      <p>La asignación habilita a la persona usuaria a autorizar envíos. El acceso a las respuestas depende de ese consentimiento.</p>
      <Feedback state={students} context="Usuario" />{student && <Feedback state={assignment} context="Profesional" />}
      <form key={student + current} onSubmit={(e) => {
        e.preventDefault();
        const professional = String(new FormData(e.currentTarget).get("professional"));
        void action.run(async () => { await service.assign(student, professional || null); assignmentChanges.saved(); await assignment.reload(); }, "Asignación guardada.");
      }}>
        <Field label="Buscar usuario"><input type="search" value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} /></Field>
        <Field label="Usuario"><select required value={student} onChange={(e) => assignmentChanges.leave(() => setStudent(e.target.value))}><option value="">Selecciona un usuario</option>
          {students.data?.map((p) => <option key={p.id} value={p.id}>{p.name}{p.career ? " · " + p.career : ""}</option>)}
        </select></Field>
        <Empty items={students.data} message="No hay usuarios disponibles para asignar." />
        <Field label="Profesional"><select name="professional" onChange={assignmentChanges.onChange} defaultValue={current}><option value="">Sin asignación</option>
          {result.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select></Field>
        <Empty items={result.people} message="No hay profesionales disponibles para asignar." />
        <button disabled={!student || action.busy}>Guardar asignación</button>
      </form>
    </Panel>}
    {result && <Panel title="Participación general">
      {result.stats ? <dl><dt>Personas participantes</dt><dd>{result.stats.participants}</dd><dt>Evaluaciones enviadas</dt><dd>{result.stats.submissions}</dd></dl>
        : <p>Los totales se muestran desde cinco personas participantes para proteger su privacidad.</p>}
    </Panel>}
  </ReadFeedbackGroup>;
}
