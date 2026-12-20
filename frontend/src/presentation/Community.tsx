import { useViewState, Back, useExitGuard, useFormChanges } from "./navigation";
import { SkeletonScreen } from "./Skeletons";
import { useEffect, useState } from "react";
import "./wall-composer.css";
import { StoryPlayer, storyAudioUrl, storyCover } from "./StoryPlayer";
import { Play, Heart, Lock, Check, LoaderCircle, XCircle, MessageCircle, Flag, BookOpen, Search } from "lucide-react";
import { dataService, currentUser } from "../application/services";
import { useAction, useLoad, useOfflineFavorites } from "../application/hooks";
import { normalizeSearch } from "../application/search";
import { statusLabel, type Role, type Row } from "../domain/models";
import { wallDate } from "../i18n/formats";
import { Panel, Field, Feedback, Empty, Pagination, StatusBadge, useEditorGuard } from "./ui";
export function Wall() {
  const [page, setPage] = useViewState("Community.wall.page", 1);
  const [query, setQuery] = useViewState("Community.wall.query", "");
  const [search, setSearch] = useViewState("Community.wall.search", "");
  const [status, setStatus] = useViewState("Community.wall.status", "");
  const [category, setCategory] = useViewState("Community.wall.category", "");
  const data = useLoad(
    () => dataService.postsPage({ page, pageSize: 25, q: search, status, category }),
    [page, search, status, category],
    true,
  );
  const action = useAction();
  const publish = useAction();
  const [body, setBody] = useState("");
  useExitGuard(() => !!body.trim());
  const [phase, setPhase] = useState<"idle" | "pending" | "success" | "error">("idle");
  const [thread, setThread] = useViewState<{ id: string; report: boolean } | null>("wall.thread", null, "inline");
  const threadChanges = useFormChanges();
  const comments = thread && !thread.report ? thread.id : null;
  const report = thread?.report ? thread.id : null;
  const closeThread = () => threadChanges.leave(() => setThread(null));
  const rows = data.data?.items ?? [];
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
  return (
    <Panel title="Muro de la comunidad">
      <p>
        Tu nombre no se muestra a otros participantes. Las publicaciones y
        comentarios se revisan antes de publicarse.
      </p>
      <Feedback state={action} />
      <div className="live-actions">
        <Field label="Buscar publicación">
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        </Field>
        <Field label="Estado">
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">Todas</option>
            <option value="published">Publicadas</option>
            <option value="pending">Pendientes</option>
          </select>
        </Field>
        <Field label="Categoría">
          <select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
            <option value="">Todas</option>
            {["Apoyo", "Logros", "Dudas", "Consejos"].map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </Field>
      </div>
      <form className="wall-composer" onSubmit={async (e) => {
        e.preventDefault();
        if (publish.busy) return;
        const f = e.currentTarget;
        const d = Object.fromEntries(new FormData(f));
        setPhase("pending");
        const ok = await publish.run(async () => {
          if (!body.trim()) throw new Error("Escribe una publicación antes de enviar.");
          await dataService.add("posts", { ...d, body: body.trim() });
        }, "Publicación anónima enviada a moderación.", "success", (e.nativeEvent as SubmitEvent).submitter ?? undefined);
        setPhase(ok ? "success" : "error");
        if (ok) {
          setBody("");
          if (page === 1) void data.reload();
          else setPage(1);
        }
      }}>
        <textarea name="body" aria-label="¿Qué deseas compartir?" placeholder="¿Qué deseas compartir?" required maxLength={500} value={body} disabled={publish.busy} onChange={(e) => { setBody(e.target.value); setPhase("idle"); }} onInvalid={() => setPhase("error")} />
        <div className="wall-composer-tools">
          <span className="wall-anonymous"><Lock size={14} aria-hidden="true" /> Anónimo</span>
          <select name="category" aria-label="Categoría" disabled={publish.busy}>
            {["Apoyo", "Logros", "Dudas", "Consejos"].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <span className="wall-count">{body.length}/500</span>
          <button type="submit" className="wall-send" data-wall-state={phase} disabled={publish.busy} aria-busy={publish.busy}>
            {phase === "pending" ? <><LoaderCircle size={17} className="wall-spinner" aria-hidden="true" /> Enviando…</> : phase === "success" ? <>Enviada de forma anónima <Check size={18} aria-hidden="true" /></> : phase === "error" ? <>Reintentar envío <XCircle size={17} aria-hidden="true" /></> : "Publicar"}
          </button>
        </div>
        <span className="wall-result" role="status" aria-live="polite">{phase === "success" ? "Publicación enviada a moderación." : phase === "error" ? (publish.error || "Revisa el contenido antes de enviar.") : ""}</span>
      </form>
      <Feedback state={data} context="Muro" skeleton="posts" />
      <Empty items={data.data && rows} message="Todavía no hay publicaciones."
        filteredMessage="No hay publicaciones con estos filtros."
        reset={search || status || category ? () => { setQuery(""); setSearch(""); setCategory(""); setStatus(""); setPage(1); } : undefined} />
      {rows.map((p) => (
        <article className="live-row community-post" key={p.id}>
          <div className="community-post-heading">
            <span className="aluna-icon-tile"><MessageCircle size={20} aria-hidden="true" /></span>
            <div><strong>{p.own ? "Tu publicación" : "Comunidad ALUNA"}</strong><small>{wallDate(p.created_at)}</small></div>
            <span className="aluna-category">{p.category}</span>
            {p.own && <StatusBadge status={p.status} />}
          </div>
          <p className="live-content" translate="no">{p.body}</p>
          {p.status === "pending" ? <p className="text-muted">Podrás interactuar cuando se apruebe la publicación.</p> : <>
          <div className="live-actions">
            <button
              disabled={action.busy}
              aria-pressed={!!p.liked}
              onClick={() =>
                void action.run(async () => {
                  await dataService.like(p.id, !p.liked);
                  await data.reload();
                })
              }
            >
              <Heart size={17} aria-hidden="true" /> {p.liked ? "Quitar apoyo" : "Apoyar"} · {p.likes}
            </button>
            <button
              aria-expanded={comments === p.id}
              onClick={() => threadChanges.leave(() => setThread(comments === p.id ? null : { id: p.id, report: false }))}
            >
              <MessageCircle size={17} aria-hidden="true" /> Comentarios
            </button>
            <button aria-expanded={report === p.id} onClick={() => threadChanges.leave(() => setThread(report === p.id ? null : { id: p.id, report: true }))}>
              <Flag size={17} aria-hidden="true" /> Reportar
            </button>
          </div>
          {thread?.id === p.id && <Back onClick={closeThread} />}
          {comments === p.id && <Comments id={p.id} changes={threadChanges} />}
          {report === p.id && (
            <form onChange={threadChanges.onChange}
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                void action.run(async () => {
                  await dataService.report(p.id, String(d.get("reason")));
                  threadChanges.saved();
                  setThread(null);
                }, "Reporte enviado.");
              }}
            >
              <Field label="Motivo del reporte">
                <input name="reason" minLength={3} maxLength={500} required />
              </Field>
              <button disabled={action.busy}>Enviar reporte</button>
            </form>
          )}
          </>}
        </article>
      ))}
      {data.data && <Pagination page={data.data.page} pages={data.data.pages} total={data.data.total} onChange={setPage} />}
      <button onClick={() => data.reload({ feedback: true })}>
        Actualizar muro
      </button>
    </Panel>
  );
}
function Comments({ id, changes }: { id: string; changes: ReturnType<typeof useFormChanges> }) {
  const [page, setPage] = useViewState("comments.page." + id, 1);
  const data = useLoad(() => dataService.commentsPage(id, page, 25), [id, page]);
  const action = useAction();
  const rows = data.data?.items ?? [];
  return (
    <div>
      <Feedback state={data} skeleton="contacts" />
      <Feedback state={action} />
      <Empty items={data.data && rows} message="Todavía no hay comentarios en esta publicación." />
      {rows.map((c) => (
        <p className="live-row" key={c.id}>
          <span translate="no">{c.body}</span> · {statusLabel[c.status]} · <small>{wallDate(c.created_at)}</small>
        </p>
      ))}
      <form onChange={changes.onChange}
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget;
          const body = String(new FormData(f).get("body"));
          void action.run(async () => {
            await dataService.comment(id, body);
            changes.saved();
            f.reset();
            setPage(1);
            await data.reload();
          }, "Comentario enviado a revisión.");
        }}
      >
        <Field label="Comentario">
          <input name="body" required maxLength={2000} />
        </Field>
        <button disabled={action.busy}>Comentar</button>
      </form>
      {data.data && <Pagination page={data.data.page} pages={data.data.pages} total={data.data.total} onChange={setPage} />}
    </div>
  );
}
export function Moderation() {
  const data = useLoad(() => dataService.moderation(), [], true),
    action = useAction();
  return (
    <Panel title="Moderación">
      <Feedback state={data} embedded context="Moderación" />
      <Feedback state={action} />
      {(["posts", "comments", "reports"] as const).map((kind, i) => (
        <div key={kind}>
          <h3>
            {
              [
                "Publicaciones pendientes",
                "Comentarios pendientes",
                "Reportes",
              ][i]
            }
          </h3>
          {data.loading && !data.data && <SkeletonScreen variant={kind === "posts" ? "moderationPost" : "moderationQueue"} />}
          <Empty items={data.data?.[kind] || null} message={["No hay publicaciones pendientes.", "No hay comentarios pendientes.", "No hay reportes."][i]} />
          {data.data?.[kind].map((p) => (
            <div className="live-row" key={p.id}>
              {p.created_at && <small>{wallDate(p.created_at)}</small>}
              <p translate="no">{p.body}</p>
              {p.reason && <p>Reporte: <span translate="no">{p.reason}</span></p>}
              <div className="live-actions">
                {["published", "hidden"].map((status) => (
                  <button
                    key={status}
                    disabled={action.busy}
                    onClick={() =>
                      void action.run(async () => {
                        await dataService.moderate(
                          ["post", "comment", "report"][i],
                          p.id,
                          status,
                        );
                        await data.reload();
                      })
                    }
                  >
                    {status === "published" ? "Aprobar / conservar" : "Ocultar"}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
      <button onClick={() => data.reload({ feedback: true })}>Actualizar</button>
    </Panel>
  );
}
function resourceCover(category: string) {
  const text = normalizeSearch(category);
  if (/sueno|descanso|relaj/.test(text)) return "/aluna/cielo.jpg";
  if (/estudio|organiz|univers/.test(text)) return "/aluna/calendar.png";
  if (/respira|ansiedad|medita/.test(text)) return "/aluna/activity.png";
  return "/aluna/amanecer.jpg";
}

export function Content({
  kind,
  role,
}: {
  kind: "story" | "resource";
  role: Role;
}) {
  const [query, setQuery] = useViewState("Community.query", ""),
    [search, setSearch] = useViewState("Community.search", ""),
    [page, setPage] = useViewState("Community.page", 1),
    [favorites, setFavorites] = useViewState("Community.favorites", false),
    [editor, setEditor] = useViewState<Row | "new" | null>("content.editor", null, "inline");
  const edit = editor === "new" ? null : editor;
  const show = !!editor;
  const [resource, openResource] = useViewState("content.resource", "", "inline");
  const guard = useEditorGuard();
  const cancel = () => guard.leave(() => setEditor(null));
  const [selected, setSelected] = useViewState<string | null>("Community.selected", null, true);
  const [category, setCategory] = useViewState("Community.category", "");
  const data = useLoad(
    () => dataService.contentPage({
      page,
      pageSize: 24,
      q: search,
      kind,
      category,
      favorite: favorites,
    }),
    [kind, page, search, category, favorites],
  );
  const action = useAction();
  const favoriteSync = useOfflineFavorites(currentUser?.id, dataService.favorite, data.reload);
  const rows = (data.data?.items ?? []).map((item) => ({
    ...item,
    favorite: favoriteSync.favorites[item.id] ?? item.favorite,
  }));
  const visibleRows = favorites ? rows.filter((item) => item.favorite) : rows;
  const categories = data.data?.categories ?? [];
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
  const toggleFavorite = (item: Row) => void favoriteSync.toggle(item.id, !!item.favorite);
  const selectedStory = visibleRows.find(c => c.id === selected && c.kind === "story");
  if (selectedStory) return <>
    <Feedback state={favoriteSync.state} />
    <StoryPlayer key={selectedStory.id} story={selectedStory} close={()=>setSelected(null)} favoriteBusy={favoriteSync.state.busy} favorite={() => toggleFavorite(selectedStory)}/>
  </>;
  return (
    <Panel title={kind === "story" ? "Cuentos para tu bienestar" : "Recursos"}>
      <Feedback state={action} />
      <Feedback state={favoriteSync.state} />
      <div className="live-actions catalog-toolbar">
        <label className="catalog-search"><Search size={18} aria-hidden="true" /><span className="sr-only">Buscar contenido</span>
        <input
          aria-label="Buscar contenido"
          className="live-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar título o categoría"
        />
        </label>
        <button
          aria-pressed={favorites}
          onClick={() => {
            setFavorites(!favorites);
            setPage(1);
          }}
        >
          <Heart size={17} aria-hidden="true" fill={favorites ? "currentColor" : "none"} />
          {favorites ? "Quitar filtro de favoritos" : "Solo favoritos"}
        </button>
        {role !== "student" && (
          <button
            className="aluna-button-primary"
            onClick={() => {
              if (show) return cancel();
              setEditor("new");
            }}
          >
            Crear contenido
          </button>
        )}
      </div>
      {guard.dialog}
      {show && (
        <form
          ref={guard.ref}
          className="scroll-mt-24"
          key={edit?.id || "new"}
          onSubmit={(e) => {
            e.preventDefault();
            const d = Object.fromEntries(new FormData(e.currentTarget));
            void action.run(async () => {
              const file = d.audio;
              const url = kind === "story"
                ? file instanceof File && file.size > 0
                  ? await dataService.uploadStoryAudio(file)
                  : String(edit?.url || "")
                : String(d.url || "");
              const { audio: _audio, ...fields } = d;
              const input = { ...fields, url, kind, published: d.published === "on" };
              if (edit) await dataService.content(edit.id, input);
              else await dataService.add("content", input);
              setEditor(null);
              await data.reload();
            });
          }}
        >
          <Back label="Volver al listado" onClick={cancel} disabled={action.busy} />
          <Field label="Título">
            <input
              name="title"
              required
              maxLength={180}
              defaultValue={edit?.title}
            />
          </Field>
          <Field label="Categoría">
            <input
              name="category"
              required
              maxLength={80}
              defaultValue={edit?.category}
            />
          </Field>
          <Field label="Contenido">
            <textarea
              name="body"
              required
              maxLength={50000}
              defaultValue={edit?.body}
            />
          </Field>
          {kind === "story" ? (
            <Field label="Subir audio desde tu computadora (MP3)">
              <input name="audio" type="file" accept=".mp3,audio/mpeg" disabled={action.busy} required={!edit?.url} />
              <small>Selecciona un archivo MP3 de hasta 30 MB. {edit?.url ? "Si no seleccionas otro archivo, se conservará el audio actual." : ""}</small>
              {edit?.url && <audio controls preload="none" src={storyAudioUrl(edit.url)} />}
            </Field>
          ) : (
            <Field label="Enlace opcional">
              <input name="url" type="text" defaultValue={edit?.url} />
            </Field>
          )}
          <label>
            <input
              type="checkbox"
              name="published"
              defaultChecked={edit ? !!edit.published : true}
            />{" "}
            Publicado
          </label>
          <button disabled={action.busy}>Guardar contenido</button>
          <button type="button" onClick={cancel}>
            Cancelar
          </button>
        </form>
      )}
      {!!categories.length && <div className="rf21-filters" role="group" aria-label="Categoría">
        <button type="button" aria-pressed={!category} onClick={() => { setCategory(""); setPage(1); }}>Todas las categorías</button>
        {categories.map((name) => <button key={name} type="button" aria-pressed={category === name} onClick={() => { setCategory(name); setPage(1); }}>{name}</button>)}
      </div>}
      <Feedback state={data} context={kind === "story" ? "Cuentos" : "Recursos"} skeleton={kind === "story" ? "stories" : "resources"} />
      {data.data && !data.loading && !data.error && !visibleRows.length && <>
        <Empty items={visibleRows} message={search || category ? "No se encontraron resultados." : favorites ? "Todavía no tienes favoritos." : kind === "story" ? "Todavía no hay cuentos publicados." : "Todavía no hay recursos publicados."} />
        {(query || search || category || favorites) && <div className="live-actions">
          <button type="button" onClick={() => {
            setQuery(""); setSearch(""); setCategory(""); setFavorites(false); setPage(1);
          }}>Limpiar búsqueda</button>
        </div>}
      </>}
      {!!visibleRows.length && <div className="rf21-grid">{visibleRows.map((item) => <article key={item.id} className="rf21-card">
        <img src={kind === "story" ? storyCover(item) : resourceCover(item.category)} alt="" loading="lazy" />
        {!!item.published && <button type="button" className="rf21-heart" aria-label={item.favorite ? "Quitar favorito" : "Guardar favorito"} aria-pressed={!!item.favorite} disabled={action.busy || favoriteSync.state.busy} onClick={() => toggleFavorite(item)}><Heart size={19} aria-hidden="true" fill={item.favorite ? "currentColor" : "none"} /></button>}
        <div className="catalog-card-content">
          <span className="aluna-category">{item.category}</span>
          {!item.published && <StatusBadge status="pending" label="Borrador" />}
          <h3 translate="no">{item.title}</h3>
          {item.body && <p className="catalog-summary" translate="no">{String(item.body).replace(/\s+/g, " ").trim()}</p>}
          {kind === "story" ? <button type="button" className="rf21-open aluna-button-primary" onClick={() => guard.leave(() => setSelected(item.id))}>{storyAudioUrl(item.url) ? <Play size={17} aria-hidden="true" /> : <BookOpen size={17} aria-hidden="true" />}{storyAudioUrl(item.url) ? "Escuchar cuento" : "Leer cuento"}</button> : <details open={resource === item.id}>
            <summary onClick={e => { e.preventDefault(); guard.leave(() => openResource(resource === item.id ? "" : item.id)); }}>Leer contenido</summary>
            <Back label="Volver al listado" onClick={() => openResource("")} />
            <p className="live-content" translate="no">{item.body}</p>
            {item.url && /^https?:\/\//i.test(item.url) && <a href={item.url} target="_blank" rel="noopener noreferrer">Abrir recurso</a>}
          </details>}
          {(role === "admin" || item.created_by === currentUser?.id) && <button type="button" onClick={() => {
            if (show && edit?.id === item.id) return guard.focus();
            guard.leave(() => { setEditor(item); });
          }}>Editar / despublicar</button>}
        </div>
      </article>)}</div>}
      {data.data && <Pagination page={data.data.page} pages={data.data.pages} total={data.data.total} onChange={setPage} />}
      <button onClick={() => data.reload({ feedback: true })}>Actualizar</button>
    </Panel>
  );
}
