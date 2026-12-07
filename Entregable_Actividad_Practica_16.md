# Actividad práctica 16 · Buscador accesible de Aluna

**Objetivo.** Buscar y abrir una sección de Aluna mediante escritura, clic o dictado. Si falla el reconocimiento de voz, la persona puede continuar desde el campo de búsqueda. Cuando las órdenes apuntan a destinos distintos, el buscador pide confirmación antes de actuar.

## 1. Tabla de reglas de cambio

| Situación | Cambio y respuesta | Motivo |
| --- | --- | --- |
| La persona está escribiendo y pulsa «Dictar búsqueda». | **Teclado → voz.** Se intenta iniciar el reconocimiento en español de Perú. El texto se conserva mientras se escucha. | La persona elige cuándo activar el micrófono y puede cambiar de modalidad desde el mismo campo. |
| Se deniega el permiso, falla el micrófono, el navegador carece de reconocimiento, no se entiende el dictado o pasan 10 segundos. | **Voz → teclado.** Se explica el problema, se conserva el texto y se devuelve el foco al campo. Si ya se había enviado una consulta manual y sigue vigente, se ejecuta esa consulta. | La búsqueda puede continuar aunque falle la voz. |
| La persona pulsa «Detener dictado». | **Voz → teclado.** Se detiene la escucha y el foco vuelve al campo con el texto disponible. | La persona puede retomar la escritura en cualquier momento. |
| El dictado es válido y el texto no contiene una instrucción distinta. | **Voz → búsqueda.** Se abre la sección que coincide con el dictado o se consulta el catálogo si no hay una sección coincidente. | El dictado permite completar la tarea sin teclear. |
| Durante el dictado, la persona edita el texto, pulsa Buscar o elige una sección, y el resultado de voz propone un destino distinto. | **Confirmación.** Aparece una tarjeta con «Usar texto», «Usar voz» o «Seguir editando». Se ejecuta la opción elegida una sola vez. | La aplicación evita decidir entre instrucciones incompatibles. |

Con teclado o clic, el menú se actualiza en tiempo real con las secciones disponibles para el rol. En el menú del estudiante aparecen Inicio, Bienestar, Mis citas, Muro, Cuentos, Recursos, Notificaciones, Configuración y Ayuda. La búsqueda ignora tildes y mayúsculas y reconoce sinónimos como «perfil», «agenda» e «historias». Se puede abrir una sección haciendo clic, pulsando Enter en el campo para elegir la primera coincidencia o usando ↓ y Enter. Si no hay coincidencias, aparece «No se encontraron resultados» y se ofrece buscar en el catálogo.

## 2. Código Astro

El componente se monta desde [index.astro](frontend/src/pages/index.astro) en la barra superior de [AlunaApp.tsx](frontend/src/presentation/AlunaApp.tsx). La aplicación aporta las secciones del menú y recibe el evento `aluna:search` para abrir la vista correspondiente o buscar en el catálogo. La aceptación de una consulta activa el texto de estado y la respuesta sonora y táctil de Aluna según lo que admita el dispositivo. El evento pasa por [feedback.ts](frontend/src/application/feedback.ts) y se reproduce mediante [multimodal-feedback.ts](frontend/src/scripts/multimodal-feedback.ts).

Para probarlo en el proyecto, inicia el backend y el frontend según el [README](README.md), abre [Aluna en local](http://localhost:3003) e inicia sesión como estudiante.

### Componente completo · `frontend/src/components/MultimodalSearch.astro`

~~~astro
<aluna-search class="aluna-search">
  <form role="search" aria-label="Buscar en Aluna" class="search-bar">
    <label class="sr-only" for="aluna-search-query">Buscar secciones y contenido de Aluna</label>
    <input
      id="aluna-search-query"
      type="search"
      name="q"
      autocomplete="off"
      enterkeyhint="search"
      maxlength="160"
      placeholder="Buscar en Aluna..."
      aria-controls="aluna-search-results"
      aria-describedby="aluna-search-status"
    />
    <button type="submit" aria-label="Buscar" data-search-submit>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" />
      </svg>
    </button>
    <button type="button" aria-label="Dictar búsqueda" data-search-voice>
      <svg data-mic viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <rect x="9" y="3" width="6" height="12" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6" />
      </svg>
      <svg data-stop viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <rect x="6" y="6" width="12" height="12" rx="2" />
      </svg>
    </button>
  </form>
  <div class="search-popover">
    <p id="aluna-search-status" class="search-status" role="status" aria-atomic="true"></p>
    <div id="aluna-search-results" class="search-results" hidden>
      <ul aria-label="Secciones encontradas"></ul>
      <p data-search-empty hidden>No se encontraron resultados</p>
      <button type="button" data-search-catalog>Buscar en el catálogo</button>
    </div>
  </div>
  <p class="sr-only" data-search-announcement role="status" aria-atomic="true"></p>
  <dialog aria-labelledby="aluna-search-conflict" aria-describedby="aluna-search-conflict-help">
    <h2 id="aluna-search-conflict">¿Qué quieres buscar?</h2>
    <p id="aluna-search-conflict-help">El texto y el dictado son diferentes. Elige uno para continuar.</p>
    <div class="search-options">
      <button type="button" data-use-text autofocus>Usar texto: <span></span></button>
      <button type="button" data-use-voice>Usar voz: <span></span></button>
      <button type="button" data-edit-search>Seguir editando</button>
    </div>
  </dialog>
</aluna-search>

<script>
  import { emitFeedback } from "../application/feedback";
  import { findSections, normalizeSearch, type SearchRequest } from "../application/search";

  interface SpeechResult extends Event {
    resultIndex: number;
    results: ArrayLike<{
      isFinal: boolean;
      0: { transcript: string; confidence: number };
    }>;
  }

  interface Recognition extends EventTarget {
    lang: string;
    start(): void;
    abort(): void;
  }

  type SpeechWindow = Window & {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };

  const fallbackMessages: Record<string, string> = {
    "not-allowed": "No se concedió acceso al micrófono.",
    "service-not-allowed": "El navegador bloqueó el reconocimiento de voz.",
    "audio-capture": "No se pudo usar el micrófono.",
    "no-speech": "No se detectó voz.",
    network: "El servicio de voz no está disponible.",
  };

  class AlunaSearch extends HTMLElement {
    private cleanup?: () => void;

    connectedCallback() {
      if (this.cleanup) return;
      const form = this.querySelector("form")!;
      const input = this.querySelector("input")!;
      const voice = this.querySelector<HTMLButtonElement>("[data-search-voice]")!;
      const submit = this.querySelector<HTMLButtonElement>("[data-search-submit]")!;
      const message = this.querySelector<HTMLElement>(".search-status")!;
      const results = this.querySelector<HTMLElement>(".search-results")!;
      const sectionsList = results.querySelector("ul")!;
      const empty = results.querySelector<HTMLElement>("[data-search-empty]")!;
      const catalog = results.querySelector<HTMLButtonElement>("[data-search-catalog]")!;
      const announcement = this.querySelector<HTMLElement>("[data-search-announcement]")!;
      const dialog = this.querySelector("dialog")!;
      const useText = this.querySelector<HTMLButtonElement>("[data-use-text]")!;
      const useVoice = this.querySelector<HTMLButtonElement>("[data-use-voice]")!;
      const edit = this.querySelector<HTMLButtonElement>("[data-edit-search]")!;
      const listeners = new AbortController();
      const options = { signal: listeners.signal };
      let recognition: Recognition | null = null;
      let timer: number | undefined;
      let initialText = "";
      let manualOrder: SearchRequest | null = null;
      let choices: { text: SearchRequest; transcript: SearchRequest } | null = null;

      const getSections = (query: string) => {
        const labels: string[] = JSON.parse(
          this.closest<HTMLElement>("[data-search-sections]")?.dataset.searchSections ?? "[]",
        );
        return findSections(query, labels);
      };

      const closeResults = () => {
        results.hidden = true;
        announcement.textContent = "";
      };

      const showResults = () => {
        const query = input.value.trim();
        if (!query) {
          closeResults();
          return;
        }
        const sections = getSections(query);
        const buttons = sections.map((section) => {
          const item = document.createElement("li");
          const button = document.createElement("button");
          button.type = "button";
          button.dataset.searchSection = section;
          button.textContent = section;
          item.append(button);
          return item;
        });
        sectionsList.replaceChildren(...buttons);
        sectionsList.hidden = sections.length === 0;
        empty.hidden = sections.length > 0;
        catalog.hidden = !normalizeSearch(query);
        results.hidden = false;
        announcement.textContent = sections.length
          ? `${sections.length} ${sections.length === 1 ? "sección encontrada" : "secciones encontradas"}.`
          : "No se encontraron resultados";
      };

      const setListening = (listening: boolean) => {
        voice.setAttribute("aria-label", listening ? "Detener dictado" : "Dictar búsqueda");
        voice.toggleAttribute("data-listening", listening);
      };

      const stop = () => {
        const current = recognition;
        recognition = null;
        window.clearTimeout(timer);
        setListening(false);
        if (current) {
          try {
            current.abort();
          } catch {
            // El navegador ya pudo haber finalizado la sesión.
          }
        }
      };

      const runSearch = (request: SearchRequest, notice = "") => {
        input.value = request.query;
        input.removeAttribute("aria-invalid");
        message.textContent = notice;
        closeResults();
        window.dispatchEvent(new CustomEvent<SearchRequest>("aluna:search", { detail: request }));
        emitFeedback(
          "success",
          request.section ? `Sección abierta: ${request.section}.` : "Consulta de búsqueda aceptada.",
          submit,
        );
      };

      const submitOrder = (request: SearchRequest) => {
        if (recognition) {
          manualOrder = request;
          message.textContent = "Texto recibido. Esperando a que termine el dictado.";
        } else {
          runSearch(request);
        }
      };

      const fallback = (reason: string, sendPending = true) => {
        const pending = manualOrder;
        stop();
        manualOrder = null;
        const notice = `${reason} Puedes continuar con el teclado.`;
        if (pending && sendPending) runSearch(pending, notice);
        else message.textContent = notice;
        if (!pending || !sendPending) input.focus();
      };

      const resolveVoice = (transcript: string) => {
        const currentText = input.value.trim();
        const typedDuringVoice = currentText !== initialText ? currentText : "";
        const text = manualOrder ?? {
          query: typedDuringVoice,
          section: getSections(typedDuringVoice)[0],
        };
        const spoken = { query: transcript, section: getSections(transcript)[0] };
        stop();
        manualOrder = null;
        if (normalizeSearch(text.query) && (
          text.section !== spoken.section ||
          (!text.section && normalizeSearch(text.query) !== normalizeSearch(transcript))
        )) {
          choices = { text, transcript: spoken };
          useText.querySelector("span")!.textContent = text.section ?? text.query;
          useVoice.querySelector("span")!.textContent = transcript;
          message.textContent = "";
          closeResults();
          dialog.showModal();
          return;
        }
        runSearch(normalizeSearch(text.query) ? text : spoken);
      };

      voice.addEventListener("click", () => {
        if (recognition) {
          fallback("Dictado detenido.", false);
          return;
        }
        const speech = window as SpeechWindow;
        const Constructor = speech.SpeechRecognition ?? speech.webkitSpeechRecognition;
        if (!Constructor) {
          fallback("Este navegador no admite el dictado.");
          return;
        }
        initialText = input.value.trim();
        manualOrder = null;
        input.removeAttribute("aria-invalid");

        try {
          const session = new Constructor();
          recognition = session;
          session.lang = "es-PE";
          session.addEventListener("error", (event) => {
            if (recognition !== session) return;
            const error = (event as Event & { error: string }).error;
            fallback(fallbackMessages[error] ?? "El dictado se interrumpió.");
          });
          session.addEventListener("nomatch", () => {
            if (recognition === session) fallback("No se entendió el dictado.");
          });
          session.addEventListener("end", () => {
            if (recognition === session) fallback("El dictado terminó sin una consulta.");
          });
          session.addEventListener("result", (event) => {
            if (recognition !== session) return;
            const resultEvent = event as SpeechResult;
            const result = resultEvent.results[resultEvent.resultIndex];
            if (!result?.isFinal) return;
            const { transcript, confidence } = result[0];
            const query = transcript.trim().slice(0, input.maxLength);
            // Algunos motores devuelven 0 cuando no informan confianza.
            if (!normalizeSearch(query) || (confidence > 0 && confidence < 0.6)) {
              fallback("No se entendió el dictado con suficiente claridad.");
              return;
            }
            resolveVoice(query);
          });
          setListening(true);
          message.textContent = "Escuchando… Di el contenido que quieres buscar.";
          timer = window.setTimeout(() => {
            if (recognition === session) fallback("Se agotó el tiempo de dictado.");
          }, 10000);
          session.start();
        } catch {
          fallback("No se pudo iniciar el micrófono.");
        }
      }, options);

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const query = input.value.trim();
        if (!normalizeSearch(query)) {
          if (!recognition) {
            input.setAttribute("aria-invalid", "true");
            message.textContent = "Escribe una palabra para buscar.";
            input.focus();
          }
          return;
        }
        const section = getSections(query)[0];
        if (section || recognition) submitOrder({ query, section });
        else showResults();
      }, options);

      sectionsList.addEventListener("click", (event) => {
        const section = (event.target as HTMLElement).closest<HTMLButtonElement>(
          "[data-search-section]",
        )?.dataset.searchSection;
        if (section) submitOrder({ query: input.value.trim(), section });
      }, options);
      catalog.addEventListener("click", () => {
        const query = input.value.trim();
        if (normalizeSearch(query)) submitOrder({ query });
      }, options);

      input.addEventListener("input", () => {
        input.removeAttribute("aria-invalid");
        if (recognition && manualOrder) {
          manualOrder = null;
          message.textContent = "Escuchando… Di el contenido que quieres buscar.";
        } else if (!recognition) {
          message.textContent = "";
        }
        showResults();
      }, options);
      input.addEventListener("focus", showResults, options);
      input.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowDown" || !input.value.trim()) return;
        event.preventDefault();
        if (results.hidden) showResults();
        (sectionsList.querySelector("button") ?? (catalog.hidden ? null : catalog))?.focus();
      }, options);
      this.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || results.hidden) return;
        event.preventDefault();
        input.focus();
        closeResults();
      }, options);
      this.addEventListener("focusout", (event) => {
        if (!this.contains(event.relatedTarget as Node | null)) closeResults();
      }, options);
      document.addEventListener("pointerdown", (event) => {
        if (!this.contains(event.target as Node)) closeResults();
      }, options);

      const confirm = (channel: "text" | "transcript") => {
        if (!choices) return;
        const request = choices[channel];
        choices = null;
        dialog.close();
        runSearch(request);
      };
      useText.addEventListener("click", () => confirm("text"), options);
      useVoice.addEventListener("click", () => confirm("transcript"), options);
      edit.addEventListener("click", () => dialog.close(), options);
      dialog.addEventListener("close", () => {
        if (!choices) return;
        choices = null;
        message.textContent = "Puedes editar el texto y volver a buscar.";
        input.focus();
      }, options);

      this.cleanup = () => {
        listeners.abort();
        stop();
        if (dialog.open) dialog.close();
      };
    }

    disconnectedCallback() {
      this.cleanup?.();
      this.cleanup = undefined;
    }
  }

  if (!customElements.get("aluna-search")) {
    customElements.define("aluna-search", AlunaSearch);
  }
</script>

<style>
  .aluna-search { position: relative; display: block; flex: 1; min-width: 0; max-width: 32rem; }
  .search-bar {
    display: flex;
    align-items: center;
    border: 1px solid var(--color-muted);
    border-radius: 999px;
    background: var(--color-page);
    color: var(--color-ink);
    padding-inline: 4px;
  }
  .search-bar input {
    flex: 1;
    min-width: 0;
    width: 100%;
    height: 44px;
    padding-inline: 12px 4px;
    background: transparent;
    border: 0;
    border-radius: 999px;
    font-size: 0.875rem;
  }
  .search-bar input::placeholder { color: var(--color-muted); }
  button { cursor: pointer; }
  .search-bar button {
    width: 44px;
    height: 44px;
    flex: 0 0 44px;
    display: grid;
    place-items: center;
    border-radius: 50%;
  }
  .search-bar button:hover { background: var(--color-line); }
  .search-bar svg { width: 19px; height: 19px; }
  [data-search-voice]:not([data-listening]) [data-stop],
  [data-search-voice][data-listening] [data-mic] { display: none; }
  :is(button, input):focus-visible { outline: 2px solid var(--color-ink); outline-offset: -3px; }
  .search-popover {
    position: absolute;
    z-index: 1;
    inset-inline: 0;
    top: calc(100% + 6px);
    display: grid;
    gap: 4px;
  }
  .search-status:empty,
  [hidden] { display: none; }
  .search-status:not(:empty),
  .search-results {
    padding: 8px 12px;
    border: 1px solid var(--color-line);
    border-radius: 12px;
    background: var(--color-surface);
    color: var(--color-ink);
    font-size: 0.875rem;
  }
  .search-results {
    max-height: min(50vh, 23rem);
    overflow: auto;
    padding: 4px;
    box-shadow: 0 8px 20px rgb(15 23 42 / 12%);
  }
  .search-results :global(button),
  [data-search-empty] {
    display: block;
    width: 100%;
    min-height: 40px;
    padding: 8px 10px;
    text-align: start;
    border-radius: 8px;
  }
  .search-results :global(button:hover),
  .search-results :global(button:focus-visible) { background: var(--color-page); }
  .search-results :global(button:focus-visible) {
    outline: 2px solid var(--color-ink);
    outline-offset: -2px;
  }
  [data-search-catalog] { color: var(--color-ink); text-decoration: underline; }
  [data-search-empty][hidden],
  [data-search-catalog][hidden] { display: none; }
  dialog {
    position: fixed;
    inset: 0;
    margin: auto;
    width: min(calc(100% - 2rem), 24rem);
    max-height: calc(100% - 2rem);
    overflow: auto;
    padding: 20px;
    border: 1px solid var(--color-line);
    border-radius: 16px;
    background: var(--color-surface);
    color: var(--color-ink);
  }
  dialog::backdrop { background: rgb(15 23 42 / 55%); }
  h2 { font-weight: 800; font-size: 1.125rem; }
  dialog p { margin-block: 8px 14px; }
  .search-options { display: grid; gap: 8px; }
  .search-options button {
    min-height: 44px;
    border: 1px solid var(--color-muted);
    border-radius: 10px;
    padding: 8px 12px;
    text-align: start;
    overflow-wrap: anywhere;
  }
  @media (max-width: 640px) {
    .aluna-search { order: 1; flex-basis: 100%; max-width: none; }
  }
</style>
~~~

### Filtro de secciones · `frontend/src/application/search.ts`

~~~ts
export function normalizeSearch(value: string) {
  return value
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const sectionKeywords: Record<string, string> = {
  Inicio: "principal portada home panel resumen",
  Bienestar: "salud mental ánimo estado emocional cuestionario autocuidado",
  "Mis citas": "agenda cita horario reserva consulta sesión psicólogo psicóloga",
  Muro: "comunidad publicaciones posts mensajes foro",
  Cuentos: "cuento audio audios historia historias relatos narraciones escuchar",
  Recursos: "recurso materiales ejercicios guías herramientas actividades",
  Notificaciones: "notificación alertas avisos novedades",
  Configuración: "perfil cuenta ajustes preferencias contraseña",
  Ayuda: "soporte asistencia contacto preguntas frecuentes",
  Agenda: "cita citas horario reserva",
  "Consultas y alertas": "notificaciones avisos",
  Atención: "consulta sesión seguimiento",
  Moderación: "reportes denuncias publicaciones",
};

export type SearchRequest = { query: string; section?: string };

export function findSections(query: string, sections: readonly string[]) {
  const normalized = normalizeSearch(query);
  if (!normalized) return [];
  const terms = normalized.split(" ");

  return sections
    .flatMap((section) => {
      const label = normalizeSearch(section);
      const words = normalizeSearch(`${section} ${sectionKeywords[section] ?? ""}`).split(" ");
      if (!terms.every((term) => words.some((word) => word.startsWith(term)))) return [];
      const rank = label === normalized ? 0 : label.includes(normalized) ? 1 : 2;
      return [{ section, rank }];
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ section }) => section);
}
~~~

## 3. Reporte corto de pruebas

**Entorno.** Chrome en modo headless con la compilación de Astro. Se usaron una sesión de estudiante, un catálogo de prueba y eventos simulados de reconocimiento. El objetivo fue verificar la reacción de la interfaz en escenarios controlados.

| Escenario | Simulación | Resultado observado |
| --- | --- | --- |
| Permiso de micrófono denegado | Escribir `citas`, activar el dictado y emitir el error `not-allowed`. | Se conservó `citas` y el foco volvió al campo. La prueba de fallo con texto previo también verificó el aviso y que no se iniciara una consulta por el dictado. |
| Conflicto entre voz y clic | Con `citas` en el campo, activar el dictado, pulsar Buscar y devolver `configuracion` como transcripción. | Se abrió la tarjeta y la sección actual se mantuvo. Al seleccionar «Usar voz», se abrió Configuración. |
| Búsqueda por voz sin conflicto | Simular un dictado válido de `historias`. | Se abrió Cuentos. |
| Búsqueda manual y teclado | Consultar las nueve secciones y los sinónimos de ejemplo. Probar ↓, Enter y Escape. | Las nueve secciones se abrieron desde los resultados. ↓ y Enter permitieron seleccionar un resultado. Sin coincidencias, Enter dejó visible el aviso y Escape cerró el menú. |
| Confirmación y vista móvil | Enviar una búsqueda de catálogo y comprobar el desplegable a 375 px. | La búsqueda mostró el contenido correspondiente y emitió el evento de confirmación multimodal. El desplegable quedó dentro del ancho de la pantalla. |

**Conclusión.** El flujo simulado confirmó que un fallo del micrófono permite continuar con el teclado y que una orden contradictoria requiere confirmación antes de cambiar de sección. `npm run check` y `npm run build` finalizaron correctamente. La percepción física del sonido y la vibración, el reconocimiento con micrófono real y el uso con lector de pantalla quedan por verificar.
