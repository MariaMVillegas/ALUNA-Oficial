import { useState } from "react";
import { useAction, useLoad } from "../application/hooks";
import { normalizeSearch } from "../application/search";
import { dataService } from "../application/services";
import { StoryPlayer } from "./StoryPlayer";
import { Feedback, Panel } from "./ui";

export function SearchResults({ query }: { query: string }) {
  const data = useLoad(() => dataService.list("content"));
  const action = useAction();
  const [opened, setOpened] = useState<{ id: string; query: string } | null>(null);
  const terms = normalizeSearch(query).split(" ").filter(Boolean);
  const matches = (data.data ?? []).filter((item) => {
    const text = normalizeSearch(`${item.title} ${item.category} ${item.body}`);
    return terms.length > 0 && terms.every((term) => text.includes(term));
  });
  const story = opened?.query === query
    ? matches.find((item) => item.id === opened.id && item.kind === "story")
    : undefined;

  if (story) {
    return (
      <StoryPlayer
        key={story.id}
        story={story}
        close={() => setOpened(null)}
        favorite={async () => {
          await action.run(async () => {
            await dataService.favorite(story.id, !story.favorite);
            await data.reload();
          });
        }}
      />
    );
  }

  return (
    <Panel title="Resultados de búsqueda">
      <p>Consulta: <span translate="no">{query}</span></p>
      <Feedback state={data} />
      {data.error && <button type="button" onClick={() => void data.reload()}>Reintentar</button>}
      {!data.loading && !data.error && (
        <>
          <p role="status">
            {matches.length === 0
              ? "No encontramos coincidencias. Prueba otra palabra."
              : `${matches.length} ${matches.length === 1 ? "resultado" : "resultados"}.`}
          </p>
          {matches.map((item) => (
            <article className="live-row" key={item.id}>
              <h3 className="font-bold" translate="no">{item.title}</h3>
              <p>{item.kind === "story" ? "Cuento" : "Recurso"} · {item.category}{!item.published && " · Borrador"}</p>
              {item.kind === "story" ? (
                <button type="button" onClick={() => setOpened({ id: item.id, query })}>
                  {item.url ? "Escuchar cuento" : "Leer cuento"}
                </button>
              ) : (
                <details>
                  <summary>Leer recurso</summary>
                  <p className="live-content" translate="no">{item.body}</p>
                  {/^https?:\/\//i.test(item.url) && (
                    <a href={item.url} target="_blank" rel="noopener noreferrer">Abrir recurso</a>
                  )}
                </details>
              )}
            </article>
          ))}
        </>
      )}
    </Panel>
  );
}
