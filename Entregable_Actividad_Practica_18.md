# Actividad práctica 18 · Diseño inclusivo y minimalismo funcional

**Proyecto:** Aluna · **Tecnología:** Astro, React y TypeScript

El análisis se centra en dos tareas de Aluna: encontrar una sección o recurso y gestionar una cita. Los ajustes se activan desde el icono morado de accesibilidad en la esquina inferior izquierda.

## 1. Tabla de análisis de inclusión

| Tarea crítica | Limitación permanente | Limitación temporal | Limitación situacional | Ajuste compartido en Aluna |
| --- | --- | --- | --- | --- |
| Encontrar y abrir una sección o recurso | Baja visión o dificultad para distinguir colores. | Una mano inmovilizada dificulta manejar el ratón. | En un lugar ruidoso el dictado no es fiable. | El buscador mantiene texto, teclado y dictado en el mismo campo. Los resultados se identifican con sus nombres y se abren con Enter. El alto contraste, el foco visible y las etiquetas permiten completar la tarea sin audio ni color. |
| Reservar, consultar o cancelar una cita | Dificultad para leer los horarios o distinguir los estados por color. | Una lesión de muñeca dificulta usar el puntero. | El brillo exterior reduce la visibilidad del móvil. | Los horarios y estados se muestran como texto. El selector nativo y los botones se operan con teclado. La confirmación dirige el foco a Cancelar, admite Escape y devuelve el foco a quien abrió el diálogo. El alto contraste añade bordes sólidos de 2 px y texto de peso 700 a los controles. |

Los casos se organizaron con el espectro de personas del [Microsoft Inclusive Design Toolkit](https://download.microsoft.com/download/B/0/D/B0D4BF87-09CE-4417-8F28-D60703D672ED/Inclusive_Booklet_FINAL.pdf#page=21). Se conservan etiquetas y marcas de selección además del color. [W3C, Uso del color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)

## 2. Código de las implementaciones

El panel reúne alto contraste, filtro para daltonismo, fuente legible, OpenDyslexic, modo enfoque, lector con Tabulador, cursor grande y restablecimiento. Los ajustes se guardan en el navegador. El lector pronuncia las etiquetas de los controles al tabular con una voz local disponible, sin leer el contenido escrito en los campos.

El panel se monta en [Layout.astro](frontend/src/layouts/Layout.astro). Los textos se localizan con [es.json](frontend/src/i18n/es.json) y [qu.json](frontend/src/i18n/qu.json). La fuente se sirve desde el proyecto con su [licencia OpenDyslexic](frontend/public/aluna/fonts/OpenDyslexic-OFL.txt).

Para probarlo, inicia Aluna según el [README](README.md), abre [la aplicación local](http://localhost:3003) y usa el icono de accesibilidad. Inicia sesión como estudiante para probar el buscador y la confirmación de citas.

### Panel de accesibilidad

Archivo completo [`frontend/src/components/AccessibilityPanel.astro`](frontend/src/components/AccessibilityPanel.astro).

~~~astro
---
import { Accessibility, BookOpen, Circle, Eye, Focus, Keyboard, Minus, Moon, MousePointer2, Palette, Plus, RotateCcw, Sun, Type, X } from "lucide-react";
---

<button
  type="button"
  class="accessibility-trigger"
  data-accessibility-trigger
  aria-label="Accesibilidad"
  aria-haspopup="dialog"
  aria-controls="aluna-accessibility"
  aria-expanded="false"
>
  <Accessibility aria-hidden="true" />
</button>

<dialog id="aluna-accessibility" class="accessibility-panel" aria-labelledby="accessibility-title">
  <header class="accessibility-heading">
    <span class="accessibility-icon"><Accessibility aria-hidden="true" /></span>
    <h2 id="accessibility-title">Accesibilidad</h2>
  </header>
  <div class="accessibility-controls">
    <fieldset>
      <legend>Idioma</legend>
      <div class="accessibility-grid">
        <button type="button" class="min-w-fit" lang="es-PE" data-language="es" aria-pressed="true" autofocus>Español</button>
        <button type="button" class="min-w-fit" lang="qu-PE" data-language="qu" aria-pressed="false">Qhichwa</button>
      </div>
    </fieldset>
    <fieldset>
      <legend>Tamaño de texto</legend>
      <div class="accessibility-grid">
        <button type="button" class="min-w-fit" data-text-size="1"><Plus aria-hidden="true" /><span>Aumentar texto</span></button>
        <button type="button" class="min-w-fit" data-text-size="-1"><Minus aria-hidden="true" /><span>Reducir texto</span></button>
      </div>
    </fieldset>
    <fieldset>
      <legend>Aspecto visual</legend>
      <div class="accessibility-grid">
        <button type="button" class="min-w-fit" data-appearance="high" aria-pressed="false"><Circle aria-hidden="true" /><span>Alto contraste</span></button>
        <button type="button" class="min-w-fit" data-appearance="negative" aria-pressed="false"><Circle aria-hidden="true" fill="currentColor" /><span>Contraste negativo</span></button>
        <button type="button" class="min-w-fit" data-appearance="light" aria-pressed="true"><Sun aria-hidden="true" /><span>Fondo claro</span></button>
        <button type="button" class="min-w-fit" data-appearance="dark" aria-pressed="false"><Moon aria-hidden="true" /><span>Modo oscuro</span></button>
      </div>
    </fieldset>
    <fieldset>
      <legend>Filtros de color</legend>
      <div class="accessibility-grid">
        <button type="button" class="min-w-fit" data-color="gray" aria-pressed="false"><Eye aria-hidden="true" /><span>Escala de grises</span></button>
        <button type="button" class="min-w-fit" data-color="saturated" aria-pressed="false">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2v20" /></svg><span>Saturación</span>
        </button>
        <button type="button" class="accessibility-wide" data-color="colorblind" aria-pressed="false"><Palette aria-hidden="true" /><span>Filtro Daltonismo</span></button>
      </div>
    </fieldset>
    <fieldset>
      <legend>Fuentes y lectura</legend>
      <div class="accessibility-grid">
        <button type="button" data-font="readable" aria-pressed="false"><Type aria-hidden="true" /><span>Fuente legible</span></button>
        <button type="button" data-font="dyslexic" aria-pressed="false"><BookOpen aria-hidden="true" /><span>Fuente dislexia</span></button>
        <button type="button" data-assist="focus" aria-pressed="false"><Focus aria-hidden="true" /><span>Modo enfoque</span></button>
        <button type="button" data-assist="reader" aria-pressed="false"><Keyboard aria-hidden="true" /><span>Lector con Tabulador</span></button>
      </div>
    </fieldset>
    <fieldset>
      <legend>Navegación</legend>
      <div class="accessibility-grid">
        <button type="button" data-assist="cursor" aria-pressed="false"><MousePointer2 aria-hidden="true" /><span>Cursor grande</span></button>
      </div>
    </fieldset>
    <p class="accessibility-status" role="status" data-accessibility-status></p>
    <button type="button" class="accessibility-reset" data-accessibility-reset><RotateCcw aria-hidden="true" /><span>Restablecer</span></button>
  </div>
  <form method="dialog">
    <button type="submit" class="accessibility-close"><X aria-hidden="true" /><span>Cerrar accesibilidad</span></button>
  </form>
</dialog>

<script>
  import type { Language } from "../i18n";
  import { createLocalizer } from "../i18n/localize-dom";
  import { createTabReader } from "../scripts/tab-reader";

  type Appearance = "light" | "dark" | "high" | "negative";
  type Color = "none" | "gray" | "saturated" | "colorblind";
  type Font = "default" | "readable" | "dyslexic";
  type Assist = "focus" | "reader" | "cursor";
  type Preferences = {
    language: Language;
    appearance: Appearance;
    color: Color;
    font: Font;
    zoom: number;
  } & Record<Assist, boolean>;

  const zoomLevels = [90, 100, 110, 120, 135] as const;
  const defaults: Preferences = {
    language: "es",
    appearance: "light",
    color: "none",
    font: "default",
    zoom: 100,
    focus: false,
    reader: false,
    cursor: false,
  };
  const storageKey = "aluna.accessibility";
  const panel = document.querySelector<HTMLDialogElement>("#aluna-accessibility")!;
  const root = document.documentElement;
  const buttons = [...panel.querySelectorAll("button")];
  const status = panel.querySelector<HTMLElement>("[data-accessibility-status]")!;
  const reader = createTabReader();
  const localize = createLocalizer();

  function loadPreferences(): Preferences {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "{}") as Partial<Preferences> | null;
      if (!saved) return { ...defaults };
      return {
        language: saved.language === "qu" ? "qu" : "es",
        appearance: saved.appearance && ["light", "dark", "high", "negative"].includes(saved.appearance)
          ? saved.appearance : defaults.appearance,
        color: saved.color === "gray" || saved.color === "saturated" || saved.color === "colorblind"
          ? saved.color : defaults.color,
        font: saved.font === "readable" || saved.font === "dyslexic" ? saved.font : defaults.font,
        zoom: zoomLevels.find((level) => level === saved.zoom) ?? defaults.zoom,
        focus: saved.focus === true,
        reader: saved.reader === true && reader.available,
        cursor: saved.cursor === true,
      };
    } catch {
      return { ...defaults };
    }
  }

  const preferences = loadPreferences();
  let activeTrigger: HTMLButtonElement | null = null;
  let currentLanguage: Language | undefined;

  function applyPreferences() {
    root.dataset.appearance = preferences.appearance;
    root.dataset.colorFilter = preferences.color;
    root.dataset.readingFont = preferences.font;
    root.toggleAttribute("data-focus-mode", preferences.focus);
    root.toggleAttribute("data-large-cursor", preferences.cursor);
    reader.setEnabled(preferences.reader);
    root.classList.toggle("theme-dark", preferences.appearance === "dark");
    root.style.setProperty("--aluna-text-scale", `${preferences.zoom}%`);
    for (const button of buttons) {
      const { language, appearance, color, textSize, font, assist } = button.dataset;
      if (language || appearance || color || font || assist) {
        const selected = language === preferences.language || appearance === preferences.appearance
          || color === preferences.color || font === preferences.font || (assist && preferences[assist as Assist]);
        button.setAttribute("aria-pressed", String(Boolean(selected)));
      } else if (textSize) {
        button.disabled = textSize === "1"
          ? preferences.zoom >= zoomLevels[zoomLevels.length - 1]
          : preferences.zoom <= zoomLevels[0];
      }
    }
    if (currentLanguage !== preferences.language) {
      currentLanguage = preferences.language;
      localize(currentLanguage);
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences));
    } catch {
      // Settings still apply when browser storage is unavailable.
    }
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const trigger = event.target.closest<HTMLButtonElement>("[data-accessibility-trigger]");
    if (!trigger || panel.open) return;
    activeTrigger = trigger;
    status.textContent = "";
    trigger.setAttribute("aria-expanded", "true");
    panel.showModal();
  });
  panel.addEventListener("close", () => {
    activeTrigger?.setAttribute("aria-expanded", "false");
    if (activeTrigger?.isConnected) activeTrigger.focus();
    activeTrigger = null;
  });
  panel.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("button");
    if (!button || button.disabled) return;
    const { language, appearance, color, textSize, font, assist } = button.dataset;
    status.textContent = "";
    if (language) preferences.language = language as Language;
    else if (appearance) preferences.appearance = appearance as Appearance;
    else if (color) preferences.color = preferences.color === color ? "none" : color as Color;
    else if (font) preferences.font = preferences.font === font ? "default" : font as Font;
    else if (assist === "focus" || assist === "cursor") preferences[assist] = !preferences[assist];
    else if (assist === "reader") {
      if (!reader.available) {
        status.textContent = "Este navegador no admite el lector con Tabulador.";
        return;
      }
      preferences.reader = !preferences.reader;
      if (preferences.reader) {
        status.textContent = reader.hasLocalVoice()
          ? "Lector activado. Pulsa Tab para escuchar el control enfocado."
          : "No hay una voz local disponible en este dispositivo.";
      }
    } else if (button.hasAttribute("data-accessibility-reset")) {
      Object.assign(preferences, defaults);
      status.textContent = "Preferencias de accesibilidad restablecidas.";
    }
    else if (textSize) {
      const index = zoomLevels.findIndex((level) => level === preferences.zoom);
      preferences.zoom = zoomLevels[index + Number(textSize)] ?? preferences.zoom;
    } else return;
    applyPreferences();
  });

  applyPreferences();
</script>
~~~

### Estilos de accesibilidad

Archivo completo [`frontend/src/styles/accessibility.css`](frontend/src/styles/accessibility.css).

~~~css
:root {
  font-size: var(--aluna-text-scale, 100%);
  --accessibility-trigger-size: 44px;
  --accessibility-left: max(12px, env(safe-area-inset-left));
  --accessibility-bottom: max(12px, env(safe-area-inset-bottom));
  --accessibility-panel-bottom: calc(var(--accessibility-bottom) + var(--accessibility-trigger-size) + 8px);
}

@font-face {
  font-family: "OpenDyslexic";
  src: url("/aluna/fonts/OpenDyslexic-Regular.woff2") format("woff2");
  font-weight: 400;
  font-display: swap;
}

.accessibility-trigger,
.accessibility-heading,
.accessibility-close {
  background: linear-gradient(145deg, #980df0, #7410b3);
  color: #fff;
}

.accessibility-trigger {
  position: fixed;
  z-index: 60;
  left: var(--accessibility-left);
  bottom: var(--accessibility-bottom);
  display: grid;
  place-items: center;
  width: var(--accessibility-trigger-size);
  height: var(--accessibility-trigger-size);
  border-radius: 50%;
  box-shadow: 0 4px 10px rgb(65 12 97 / 24%);
  cursor: pointer;
}
.accessibility-trigger svg { width: 22px; height: 22px; }

.accessibility-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 2.25em;
  height: 2.25em;
  border-radius: 50%;
  background: rgb(255 255 255 / 10%);
}

.accessibility-icon svg { width: 1.18em; height: 1.18em; }

.accessibility-panel {
  position: fixed;
  inset: auto auto var(--accessibility-panel-bottom) var(--accessibility-left);
  margin: 0;
  width: min(384px, calc(100% - var(--accessibility-left) - 12px));
  max-width: none;
  max-height: calc(100dvh - var(--accessibility-panel-bottom) - 12px);
  padding: 0;
  overflow: hidden;
  border: 1px solid #9304df;
  border-radius: 1rem;
  background: #fff;
  color: #0e172a;
  color-scheme: light;
  box-shadow: 0 12px 23px rgb(43 14 70 / 20%);
}
.accessibility-panel[open] { display: flex; flex-direction: column; }
.accessibility-panel::backdrop { background: transparent; }
.accessibility-heading {
  display: flex;
  align-items: center;
  gap: .6rem;
  padding: .55rem .75rem;
  font-size: 1.125rem;
  line-height: 1.2;
  font-weight: 800;
}
.accessibility-heading h2 { font: inherit; overflow-wrap: anywhere; }
.accessibility-controls {
  overflow: auto;
  padding: .6rem .75rem;
  scrollbar-color: #c7adfa #f1eff6;
  scrollbar-width: thin;
}
.accessibility-controls fieldset { min-inline-size: 0; margin: 0 0 .6rem; padding: 0; border: 0; }
.accessibility-controls fieldset:last-child { margin-bottom: 0; }
.accessibility-controls legend { margin: 0 0 .25rem .25rem; color: #26334c; font-size: .8125rem; }
.accessibility-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .4rem; }
.accessibility-grid button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .35rem;
  min-width: 0;
  min-height: max(44px, 2.65rem);
  padding: .35rem .45rem;
  border: 1px solid #cbd1db;
  border-radius: .65rem;
  background: #fff;
  color: #0e172a;
  font-size: .875rem;
  line-height: 1.3;
  font-weight: 700;
  text-align: center;
  white-space: normal;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.accessibility-grid button[data-language] { font-weight: 500; }
.accessibility-grid button:where([aria-pressed="true"], :hover) { border-color: #437aff; background: #eef5ff; }
.accessibility-grid button:disabled { cursor: default; opacity: .55; }
.accessibility-grid button svg { flex: none; width: 1.125em; height: 1.125em; }
.accessibility-grid button span { min-width: 0; }
.accessibility-grid [data-appearance="negative"] span { max-width: 9rem; }
.accessibility-wide { grid-column: 1 / -1; }
.accessibility-status:empty { display: none; }
.accessibility-status {
  margin-block: .65rem;
  color: #26334c;
  font-size: .8125rem;
}
.accessibility-reset {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .5rem;
  width: 100%;
  min-height: 44px;
  margin-top: .85rem;
  padding: .4rem;
  border-radius: .5rem;
  background: #c9000c;
  color: #fff;
  font-size: .875rem;
  font-weight: 700;
  cursor: pointer;
}
.accessibility-reset:hover { background: #a8000a; }
.accessibility-reset svg { width: 1.125em; height: 1.125em; flex: none; }
.accessibility-close {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .5rem;
  width: 100%;
  min-height: max(44px, 2.75rem);
  padding: .45rem .6rem;
  font-size: 1rem;
  line-height: 1.2;
  font-weight: 800;
  cursor: pointer;
}
.accessibility-close svg { flex: none; }
.accessibility-panel button:focus-visible,
.accessibility-trigger:focus-visible { outline: 2px solid currentColor; outline-offset: -4px; }

html[data-appearance="negative"] #aluna-content { --a11y-inversion: invert(1); }
html[data-color-filter="gray"] #aluna-content { --a11y-color: grayscale(1); }
html[data-color-filter="saturated"] #aluna-content { --a11y-color: saturate(1.9); }
html[data-appearance="negative"] #aluna-content,
html:is([data-color-filter="gray"], [data-color-filter="saturated"]) #aluna-content {
  filter: var(--a11y-inversion, invert(0)) var(--a11y-color, saturate(1));
  min-height: 100vh;
  background: var(--color-page);
}
html[data-appearance="high"] {
  --color-page: #080808;
  --color-surface: #151515;
  --color-ink: #ffffff;
  --color-muted: #f0f0f0;
  --color-line: #dfe1e8;
  --color-primary: #fff066;
  --color-primary-deep: #fff066;
  color-scheme: dark;
}
html[data-appearance="high"] :is(.public-nav, .topbar, .sidebar, .soft-card, .auth-visual-panel, .support-banner, .greeting-card, .aluna-intro, .rf21-player, .rf21-card, .live-confirm) {
  background: var(--color-surface) !important;
  color: var(--color-ink);
}
html[data-appearance="high"] :is(.accessibility-trigger, .accessibility-heading, .accessibility-close) {
  background: #080808;
  color: #fff066;
}
html[data-appearance="high"] #aluna-content :is(button, input, select, textarea, summary, [role="button"]),
html[data-appearance="high"] :is(.accessibility-trigger, .accessibility-panel button) {
  border: 2px solid currentColor !important;
  background-image: none !important;
  font-weight: 700;
}
html[data-appearance="high"] #aluna-content :is(button, input, select, textarea, summary, [role="button"]) {
  background-color: #151515 !important;
  color: #fff !important;
}
html[data-appearance="high"] #aluna-content :is(.btn-primary, [aria-current="page"], [aria-selected="true"], [aria-pressed="true"]) {
  background-color: #fff066 !important;
  color: #080808 !important;
}
html[data-appearance="high"] #aluna-content :is(.live-error, .live-success, [role="alert"]) {
  border-inline-start: 3px solid #fff066;
  background: #151515 !important;
  color: #fff !important;
}
html[data-appearance="high"] #aluna-content :is(button, input, select, textarea):not(:disabled):focus-visible {
  outline: 3px solid #fff066;
  outline-offset: 3px;
}
html[data-appearance="high"] #aluna-content a { color: #fff066; text-decoration: underline; }

html[data-color-filter="colorblind"]:not([data-appearance="high"]) {
  --color-primary: #1465a2;
  --color-primary-deep: #15466e;
  --color-danger: #ad4200;
  --color-mint-soft: #e0effa;
  --color-pink-soft: #fff0e2;
}
html[data-color-filter="colorblind"][data-appearance="dark"] {
  --color-primary: #80c6ff;
  --color-primary-deep: #a8d8ff;
  --color-danger: #ffb884;
}
html[data-color-filter="colorblind"] #aluna-content :is([aria-current="page"], [aria-pressed="true"], [aria-selected="true"]) {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}
html[data-color-filter="colorblind"] #aluna-content :is(.live-error, .wall-result:not(:empty), [role="alert"]) {
  border-inline-start: 3px solid currentColor;
  padding-inline-start: .5rem;
}

html[data-reading-font="readable"] { --font-sans: Arial, sans-serif; --font-title: var(--font-sans); }
html[data-reading-font="dyslexic"] { --font-sans: "OpenDyslexic", Arial, sans-serif; --font-title: var(--font-sans); }
html:is([data-reading-font="readable"], [data-reading-font="dyslexic"]) :is(body, .accessibility-panel, #aluna-content section) {
  font-family: var(--font-sans);
}

html[data-focus-mode] :is(#aluna-content, .accessibility-panel) :focus-visible {
  outline: 3px solid #004dab !important;
  outline-offset: 3px;
  box-shadow: 0 0 0 3px #fff;
  scroll-margin-block: 5rem;
}
html[data-focus-mode][data-appearance="high"] :is(#aluna-content, .accessibility-panel) :focus-visible {
  outline-color: #7ac4ff !important;
  box-shadow: 0 0 0 3px #080808;
}
html[data-focus-mode] #aluna-content :is(.auth-shell, .soft-card, .greeting-card) {
  box-shadow: none !important;
  background-image: none !important;
}

@media (any-pointer: fine) {
  html[data-large-cursor] body,
  html[data-large-cursor] :is(button, a[href], summary, select, input[type="checkbox"], input[type="radio"]) {
    cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cpath fill='%23000' stroke='%23fff' stroke-width='2' stroke-linejoin='round' d='M3 2v24l7-6 5 10 5-2-5-10h10Z'/%3E%3C/svg%3E") 3 2, auto;
  }
}
.theme-dark .public-nav { background: var(--color-surface); }

.regional-formats { min-width: 0; font-size: .875rem; }
.regional-formats h2 { margin-bottom: .35rem; font-weight: 800; }
.regional-formats dl { display: flex; flex-wrap: wrap; gap: .4rem 1.25rem; }
.regional-formats dt { color: var(--color-muted); }
.regional-formats dd { font-variant-numeric: tabular-nums; }
.live-panel > h2, .regional-formats dt, .side-link span { overflow-wrap: anywhere; }
:is(.public-nav, .aluna-intro, .auth-shell, .workspace, .live-grid) :is(button, a) { white-space: normal; }
.public-nav { flex-wrap: wrap; }
.aluna-landing { overflow-wrap: anywhere; }
.support-banner > * { min-width: 0; }
.side-link svg, .nav-ghost svg { flex: none; }
.side-link { height: auto; min-height: 2.75rem; }
.sidebar.open {
  padding-bottom: var(--accessibility-panel-bottom);
  overflow-y: auto;
}

@media (min-width: 1024px) {
  .sidebar {
    padding-bottom: var(--accessibility-panel-bottom);
    overflow-y: auto;
  }
}
@media (max-width: 760px) {
  .topbar { height: auto; flex-wrap: wrap; gap: .4rem; padding-inline: .6rem; }
  .topbar .aluna-search { order: 1; flex-basis: 100%; max-width: none; }
}
~~~

### Lector con Tabulador

Archivo completo [`frontend/src/scripts/tab-reader.ts`](frontend/src/scripts/tab-reader.ts).

~~~ts
function controlLabel(element: HTMLElement) {
  const reference = element.getAttribute("aria-labelledby");
  const labelled = reference?.split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent?.trim())
    .filter(Boolean)
    .join(" ");
  if (labelled) return labelled;

  const label = element.getAttribute("aria-label");
  if (label) return label;

  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
    || element instanceof HTMLSelectElement) {
    // Never read field values, selected options, or private notes.
    return Array.from(element.labels ?? [], (item) => {
      const copy = item.cloneNode(true) as HTMLLabelElement;
      copy.querySelectorAll("input, select, textarea").forEach((field) => field.remove());
      return copy.textContent?.trim();
    }).filter(Boolean).join(" ");
  }

  return element.textContent?.trim();
}

export function createTabReader() {
  const synthesis = window.speechSynthesis;
  const available = !!synthesis && typeof SpeechSynthesisUtterance === "function";
  let enabled = false;
  let tabNavigation = false;
  let resetTab: number | undefined;

  function getLocalVoice() {
    if (!available) return undefined;
    const language = document.documentElement.lang;
    const voices = synthesis.getVoices().filter((voice) => voice.localService);
    return voices.find((voice) => voice.lang === language)
      ?? voices.find((voice) => voice.lang.split("-")[0] === language.split("-")[0])
      ?? voices.find((voice) => voice.lang.split("-")[0] === "es");
  }

  document.addEventListener("keydown", (event) => {
    if (!enabled || event.key !== "Tab") return;
    tabNavigation = true;
    window.clearTimeout(resetTab);
    resetTab = window.setTimeout(() => { tabNavigation = false; }, 0);
  }, true);

  document.addEventListener("focusin", (event) => {
    if (!enabled || !tabNavigation || !(event.target instanceof HTMLElement)) return;
    tabNavigation = false;
    const label = controlLabel(event.target)?.replace(/\s+/g, " ");
    const voice = getLocalVoice();
    if (!label || !voice) return;

    synthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(label);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    synthesis.speak(utterance);
  });

  return {
    available,
    hasLocalVoice: () => Boolean(getLocalVoice()),
    setEnabled(next: boolean) {
      if (enabled && !next) {
        synthesis.cancel();
        tabNavigation = false;
      }
      enabled = available && next;
    },
  };
}
~~~

### Diálogo de confirmación de citas y cuentas

Archivo completo [`frontend/src/presentation/ui.tsx`](frontend/src/presentation/ui.tsx).

~~~tsx
import { useEffect, useId, useRef, type ReactNode } from "react";
export function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="soft-card live-panel">
      <h2 className="font-title text-xl font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}
export function Feedback({
  state,
}: {
  state: { error?: string; notice?: string; loading?: boolean; busy?: boolean };
}) {
  return (
    <>
      {(state.loading || state.busy) && <p role="status">Cargando…</p>}
      {state.error && (
        <p className="live-error" role="alert">
          {state.error}
        </p>
      )}
      {state.notice && (
        <p className="live-success" role="status">
          {state.notice}
        </p>
      )}
    </>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="live-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Empty({ items }: { items: unknown[] | null }) {
  return items?.length === 0 ? (
    <p className="text-muted">Todavía no hay registros.</p>
  ) : null;
}
export function Confirm({
  message,
  onConfirm,
  onCancel,
  busy,
}: {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const source = document.activeElement;
    element.showModal();
    cancel.current?.focus();
    return () => {
      element.close();
      if (source instanceof HTMLElement && source.isConnected) source.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className="live-dialog live-confirm"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h3 id={titleId}>Confirmar acción</h3>
      <p>{message}</p>
      <div className="live-actions">
        <button
          type="button"
          ref={cancel}
          onClick={onCancel}
          disabled={busy}
          data-feedback-action="cancel"
          data-feedback-message="Acción cancelada."
        >
          Cancelar
        </button>
        <button type="button" onClick={onConfirm} disabled={busy}>
          Confirmar
        </button>
      </div>
    </dialog>
  );
}
~~~

### Depuración visual aplicada en Aluna

| Pantalla | Ajuste implementado |
| --- | --- |
| Portada, inicio de sesión y registro | Se conservaron las ilustraciones originales. Se quitaron cifras promocionales, adornos de tarjetas, llamados a registro repetidos y el distintivo redundante «Aprobado» del muro público. |
| Muro | Se quitó el icono ornamental del compositor. Se conservaron el aviso de anonimato, el contador y los estados del envío. |
| Cuentos | Se retiraron la figura ornamental y el degradado del reproductor. Las portadas del catálogo, el audio y la versión en texto siguen disponibles. |

**Portada con la ilustración original** · Extracto de [AlunaApp.tsx](frontend/src/presentation/AlunaApp.tsx).

~~~tsx
<section className="aluna-intro grid items-center gap-6 rounded-2xl border border-line bg-surface p-6 md:grid-cols-2 md:p-10">
  <div className="min-w-0">
    <h1 className="font-title text-3xl font-bold leading-tight tracking-tight text-ink md:text-5xl">
      Tu bienestar merece un lugar donde puedas ser tú.
    </h1>
    <p className="mt-4 max-w-2xl text-base leading-7 text-muted md:text-lg">
      Orientación, sesiones con profesionales y recursos para cuidar tu
      salud emocional durante tu vida universitaria.
    </p>
    <div className="mt-6 flex flex-wrap gap-3">
      <Button
        size="lg"
        className="btn-primary"
        onClick={() => go("register")}
      >
        Comenzar ahora <ArrowRight className="ml-2" size={18} />
      </Button>
      <Button
        size="lg"
        color="light"
        className="btn-secondary"
        onClick={() => scrollToSection("acompanamiento")}
      >
        Conocer la plataforma
      </Button>
    </div>
  </div>
  <img
    className="fade-edges mx-auto h-auto w-full max-w-112"
    src="/aluna/hero.png"
    alt="Ilustración de una estudiante abrazándose con calma rodeada de hojas"
    width={636}
    height={714}
    fetchPriority="high"
  />
</section>
~~~

**Compositor del muro con estados visibles** · Extracto de [Community.tsx](frontend/src/presentation/Community.tsx).

~~~tsx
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
~~~

El reproductor simplificado está en [StoryPlayer.tsx](frontend/src/presentation/StoryPlayer.tsx) y sus estilos en [story-player.css](frontend/src/presentation/story-player.css). La búsqueda y la gestión de citas se integran desde [MultimodalSearch.astro](frontend/src/components/MultimodalSearch.astro) y [Appointments.tsx](frontend/src/presentation/Appointments.tsx).

### Verificación

`npm run check` y `npm run build` pasaron. En Chrome se verificaron la apertura del panel con teclado, la carga de OpenDyslexic, el guardado y restablecimiento de preferencias y el panel en Qhichwa a 320 px con texto al 135 %. Con datos simulados se abrió Mis citas desde el buscador con Enter y se comprobó que Escape cierra la confirmación y restaura el foco. La portada y el registro también se probaron a 320 px. La lectura con Tab se comprobó con una voz local simulada para verificar qué texto se envía al sintetizador. La reproducción en dispositivos reales depende de las voces instaladas.

Después de restaurar las ilustraciones, se volvió a comprobar que cargan en la portada, el registro y el inicio de sesión a 320 px. También se confirmó que el panel de accesibilidad seguía abriendo.
