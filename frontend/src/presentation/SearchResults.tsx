import { useEffect, useState } from "react";
import { useLoad, useOfflineFavorites } from "../application/hooks";
import { currentUser, dataService } from "../application/services";
import { StoryPlayer, storyAudioUrl } from "./StoryPlayer";
import { Feedback, Pagination, Panel } from "./ui";

export function SearchResults({ query }: { query: string }) {
  const [page, setPage] = useState(1);
  const data = useLoad(
    () => dataService.contentPage({ page, pageSize: 24, q: query }),
    [page, query],
  );
  const favoriteSync = useOfflineFavorites(currentUser?.id, dataService.favorite, data.reload);
  const [opened, setOpened] = useState<{ id: string; query: string } | null>(null);
  const matches = (data.data?.items ?? []).map((item) => ({
    ...item,
    favorite: favoriteSync.favorites[item.id] ?? item.favorite,
  }));
  const story = opened?.query === query
    ? matches.find((item) => item.id === opened.id && item.kind === "story")
    : undefined;
  useEffect(() => {
    setPage(1);
    setOpened(null);
  }, [query]);

  if (story) {
    return (
      <>
        <Feedback state={favoriteSync.state} />
        <StoryPlayer
          key={story.id}
          story={story}
          close={() => setOpened(null)}
          favoriteBusy={favoriteSync.state.busy}
          favorite={() => { void favoriteSync.toggle(story.id, !!story.favorite); }}
        />
      </>
    );
  }

  return (
    <Panel title="Resultados de búsqueda">
      <p>Consulta: <span translate="no">{query}</span></p>
      <Feedback state={data} skeleton="results" />
      <Feedback state={favoriteSync.state} />
      {data.data !== null && (
        <>
          <p role="status">
            {data.data.total === 0
              ? "No encontramos coincidencias. Prueba otra palabra."
              : `${data.data.total} ${data.data.total === 1 ? "resultado" : "resultados"}.`}
          </p>
          {matches.map((item) => (
            <article className="live-row" key={item.id}>
              <h3 className="font-bold" translate="no">{item.title}</h3>
              <p>{item.kind === "story" ? "Cuento" : "Recurso"} · {item.category}{!item.published && " · Borrador"}</p>
              {item.kind === "story" ? (
                <button type="button" onClick={() => setOpened({ id: item.id, query })}>
                  {storyAudioUrl(item.url) ? "Escuchar cuento" : "Leer cuento"}
                </button>
              ) : (
                <details>
                  <summary>Leer recurso</summary>
                  <p className="live-content" translate="no">{item.body}</p>
                  {item.url && /^https?:\/\//i.test(item.url) && (
                    <a href={item.url} target="_blank" rel="noopener noreferrer">Abrir recurso</a>
                  )}
                </details>
              )}
            </article>
          ))}
          {data.data.total > 0 && <Pagination
            page={data.data.page}
            pages={data.data.pages}
            total={data.data.total}
            onChange={setPage}
          />}
        </>
      )}
    </Panel>
  );
}
