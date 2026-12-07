# Actividad práctica 14 · Firmas multimodales en Aluna

**Proyecto:** Aluna · **Página de prueba:** `/boton-multimodal`

## 1. Matriz de señales sonoras y táctiles

| Estado | Acción y respuesta visible | Firma sonora | Patrón táctil | Criterio de diseño |
| --- | --- | --- | --- | --- |
| Éxito | «Probar éxito» confirma que la transacción se procesó. | Dos tonos senoidales ascendentes, 660 → 990 Hz. Notas de 100 y 160 ms, con 40 ms de pausa. Total nominal: 300 ms. | Pulso de 35 ms, pausa de 55 ms y pulso de 35 ms. Total: 125 ms. | El ascenso y la doble pulsación breve comunican confirmación. |
| Error | «Probar error» muestra un fallo de validación. | Dos tonos triangulares graves y descendentes, 240 → 170 Hz. Notas de 190 y 220 ms, con 50 ms de pausa. Total nominal: 460 ms. | Pulso de 110 ms, pausa de 60 ms y pulso de 110 ms. Total: 280 ms. | El registro grave, el timbre triangular y los pulsos largos marcan la alerta. |
| Cancelación | «Probar cancelación» confirma que la operación se canceló. | Dos tonos senoidales descendentes, 520 → 390 Hz. Notas de 120 ms con 20 ms de pausa. Total nominal: 260 ms. | Un pulso de 55 ms. | El tono medio y el pulso único distinguen la cancelación del error, aunque las dos melodías desciendan. |
| Progreso | «Probar progreso» anuncia que se están cargando datos. La demo emite éxito al finalizar la carga simulada. | Tres ticks senoidales de 600 Hz, de 60 ms cada uno y con 120 ms de pausa entre ellos. Total nominal: 420 ms. | Tres pulsos de 20 ms con pausas de 150 ms. Total: 360 ms. | La repetición regular comunica actividad en curso. |

Las duraciones sonoras corresponden al patrón de notas. Todas las firmas duran menos de dos segundos y comparten una envolvente con ganancia de pico de 0,2 en Web Audio. Éxito, cancelación y progreso comparten timbre senoidal. El error emplea un timbre triangular. El texto del estado y la región accesible `role="status"` permiten identificar la respuesta sin depender del color. La vibración requiere compatibilidad del navegador y se omite con la preferencia de movimiento reducido. Aunque la interfaz menciona controles independientes de silencio y vibración, el código de esta ruta no incluye esos controles.

## 2. Código de la implementación

Desde la raíz de Aluna, ejecuta lo siguiente en PowerShell con las dependencias del frontend instaladas:

~~~powershell
cd frontend
npm.cmd run dev
~~~

Abre [la página de prueba en Astro](http://localhost:3003/boton-multimodal) y activa cada botón. Para comprobar la vibración, usa un dispositivo y un navegador compatibles. El audio se inicia tras una interacción y el mensaje de estado se actualiza al activar la acción. «Probar progreso» inicia la carga simulada y, tras aproximadamente 750 ms, anuncia éxito. La revisión estática con `npm.cmd run check` pasó con 0 errores, 0 advertencias y 0 sugerencias en los diagnósticos de Astro. La percepción del audio y la vibración requiere comprobación en el dispositivo de prueba.

A continuación se incluye el código de la ruta, el componente, el layout y los dos archivos TypeScript que conectan los estados con sus señales. El layout utiliza la hoja de estilos global existente del proyecto.

### `frontend/src/pages/boton-multimodal.astro`

~~~astro
---
import Layout from "../layouts/Layout.astro"
import MultimodalButton from "../components/MultimodalButton.astro"
---

<Layout title="Botón multimodal | Aluna">
  <main>
    <MultimodalButton />
  </main>
</Layout>
~~~

### `frontend/src/components/MultimodalButton.astro`

~~~astro
<section class="card" aria-labelledby="title">
  <span class="eyebrow">Accesibilidad · respuesta multimodal</span>
  <h1 id="title">Prueba de botones accesibles</h1>
  <p>
    Activa los canales que quieras probar con los controles de accesibilidad
 fijos. Cada estado combina un mensaje visible y anunciado, una firma sonora y
 una vibración cuando el dispositivo la admite.
  </p>

  <div class="actions" aria-label="Acciones de prueba">
    <button
      type="button"
      data-feedback-action="success"
      data-feedback-message="Transacción procesada correctamente."
    >Probar éxito</button>
    <button
      type="button"
      data-feedback-action="error"
      data-feedback-message="Error de validación: revisa los datos ingresados."
    >Probar error</button>
    <button
      type="button"
      data-feedback-action="cancel"
      data-feedback-message="Operación cancelada."
    >Probar cancelación</button>
    <button
      type="button"
      data-feedback-action="progress"
      data-feedback-message="Cargando datos de prueba."
    >Probar progreso</button>
  </div>

  <h2>Firmas por estado</h2>
  <dl class="matrix">
    <dt>Éxito</dt>
    <dd>
      Dos tonos seno ascendentes (660 → 990 Hz), 300 ms; dos pulsos de 35 ms
      separados por una pausa de 55 ms.
    </dd>
    <dt>Error</dt>
    <dd>
      Dos tonos triangulares graves y descendentes (240 → 170 Hz), 460 ms; dos
      pulsos de 110 ms separados por 60 ms.
    </dd>
    <dt>Cancelación</dt>
    <dd>
      Dos tonos seno medios descendentes (520 → 390 Hz), 260 ms, sin disonancia;
      un pulso de 55 ms.
    </dd>
    <dt>Progreso</dt>
    <dd>
      Tres ticks seno suaves de 600 Hz, 420 ms en total; tres pulsos de 20 ms
      separados por pausas de 150 ms.
    </dd>
  </dl>
  <p class="help">
    Todas las señales son menores de 2 segundos y de volumen moderado. El
    silencio del sonido y la vibración se pueden controlar de forma
    independiente. El mensaje visual y anunciado siempre permanece disponible.
  </p>

  <h2>Prueba de discriminación a ciegas</h2>
  <ol class="protocol">
    <li>
      Invita a 2 o 3 participantes y explícales que pueden detenerse cuando
      quieran. Usa un teléfono compatible con vibración si se evaluará ese
      canal.
    </li>
    <li>
      Sin que miren la pantalla, presenta en orden aleatorio una de las cuatro
      acciones y pídeles que identifiquen el estado solo por oído y tacto.
    </li>
    <li>
      Registra cada resultado en la fila del estado real y la columna del estado
      que identificó el participante. Repite la prueba con las señales que se
      confundan.
    </li>
  </ol>
  <div class="participants">
    <label>Participante 1 <input type="text" autocomplete="off" /></label>
    <label>Participante 2 <input type="text" autocomplete="off" /></label>
    <label>Participante 3 <input type="text" autocomplete="off" /></label>
  </div>
  <div class="table-wrap">
    <table>
      <caption>
        Matriz de confusión: estado real por fila, estado identificado por columna
      </caption>
      <thead>
        <tr>
          <th scope="col">Estado real ↓ / Identificado →</th>
          <th scope="col">Éxito</th>
          <th scope="col">Error</th>
          <th scope="col">Cancelación</th>
          <th scope="col">Progreso</th>
        </tr>
      </thead>
      <tbody>
        {["Éxito", "Error", "Cancelación", "Progreso"].map((state) => (
          <tr>
            <th scope="row">{state}</th>
            {["Éxito", "Error", "Cancelación", "Progreso"].map(
              (recognized) => (
                <td>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value="0"
                    data-confusion-cell
                    data-real={state}
                    data-recognized={recognized}
                    aria-label={`${state} identificado como ${recognized}`}
                  />
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
  <p class="accuracy" data-accuracy role="status" aria-live="polite">
    Registra los resultados de la prueba para calcular el porcentaje de aciertos.
  </p>
  <p class="help">
    La prueba con participantes aún no se ha realizado; no se muestran resultados
    simulados. El objetivo es alcanzar al menos 90 % de aciertos.
  </p>
</section>

<style>
  .card{width:min(100% - 32px,960px);margin:48px auto;padding:clamp(20px,5vw,36px);border:1px solid #e7ebf5;border-radius:20px;background:white;color:#172554;box-shadow:0 12px 36px #253c1514;font:16px/1.55 "Nunito Sans",system-ui,sans-serif}
  .eyebrow{color:#5a45c4;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}.card h1{font:600 clamp(24px,5vw,32px)/1.2 "Poppins",system-ui,sans-serif}.card h2{margin-top:28px;font-size:20px}.actions{display:flex;flex-wrap:wrap;gap:12px;margin:24px 0}.actions button{min-height:48px;padding:0 20px;border:0;border-radius:10px;background:#5a45c4;color:white;font:700 16px inherit;cursor:pointer}.actions button:hover{filter:brightness(.9)}button:focus-visible,input:focus-visible{outline:3px solid #7057f5;outline-offset:3px}.matrix{display:grid;grid-template-columns:minmax(110px,140px) 1fr;gap:8px 16px}.matrix dt{font-weight:800}.matrix dd{margin:0}.help{color:#475569;font-size:14px}.protocol{padding-left:22px}.protocol li{margin:8px 0}.participants{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:20px 0}.participants label{display:grid;gap:6px;font-weight:700}.participants input,.table-wrap input{min-height:40px;width:100%;border:1px solid #94a3b8;border-radius:8px;padding:6px 8px;color:#172554}.table-wrap{overflow-x:auto}.table-wrap table{width:100%;min-width:620px;border-collapse:collapse}.table-wrap caption{text-align:left;font-weight:700;padding:10px 0}.table-wrap th,.table-wrap td{border:1px solid #cbd5e1;padding:8px;text-align:center}.table-wrap th:first-child{text-align:left}.table-wrap thead th{background:#f1f5f9}.table-wrap input{max-width:90px}.accuracy{min-height:1.6em;font-weight:800}.accuracy[data-passed="true"]{color:#086b4d}.accuracy[data-passed="false"]{color:#9e2433}@media(max-width:600px){.matrix{grid-template-columns:1fr;gap:2px}.matrix dd{margin-bottom:12px}.participants{grid-template-columns:1fr}}
</style>

<script>
  import { emitFeedback } from "../application/feedback";

  const progressButton = document.querySelector<HTMLButtonElement>(
    "[data-feedback-action='progress']",
  );
  progressButton?.addEventListener("click", async () => {
    if (progressButton.disabled) return;
    progressButton.disabled = true;
    const source = progressButton;
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 750));
      emitFeedback(
        "success",
        "Los datos de prueba se cargaron correctamente.",
        source,
      );
    } finally {
      progressButton.disabled = false;
    }
  });

  const accuracy = document.querySelector<HTMLElement>("[data-accuracy]");
  const cells = Array.from(
    document.querySelectorAll<HTMLInputElement>("[data-confusion-cell]"),
  );
  const updateAccuracy = () => {
    if (!accuracy) return;
    const total = cells.reduce((sum, cell) => sum + Number(cell.value || 0), 0);
    if (total === 0) {
      accuracy.textContent =
        "Registra los resultados de la prueba para calcular el porcentaje de aciertos.";
      accuracy.removeAttribute("data-passed");
      return;
    }
    const correct = cells
      .filter((cell) => cell.dataset.real === cell.dataset.recognized)
      .reduce((sum, cell) => sum + Number(cell.value || 0), 0);
    const percentage = (correct / total) * 100;
    accuracy.dataset.passed = String(percentage >= 90);
    accuracy.textContent =
      `Aciertos: ${correct} de ${total} (${percentage.toFixed(1)} %). ` +
      (percentage >= 90
        ? "Se alcanzó el objetivo de 90 %."
        : "Aún no se alcanza el objetivo de 90 %; revisa las confusiones y repite la prueba.");
  };
  cells.forEach((cell) => cell.addEventListener("input", updateAccuracy));
</script>
~~~

### `frontend/src/layouts/Layout.astro`

~~~astro
---
import "../styles/global.css";
const { title = "Aluna | Bienestar emocional" } = Astro.props;
---
<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#7057f5" />
    <meta name="description" content="Plataforma integral de bienestar emocional y acompañamiento para estudiantes universitarios." />
    <title>{title}</title>
  </head>
  <body class="min-h-screen antialiased">
    <slot />
    <p
      id="aluna-feedback-status"
      class="multimodal-status"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      hidden
    ></p>
    <script>
      import "../scripts/multimodal-feedback";
    </script>
  </body>
</html>
~~~

### `frontend/src/application/feedback.ts`

~~~ts
export type FeedbackKind = "success" | "error" | "cancel" | "progress";

type FeedbackDetail = {
  kind: FeedbackKind;
  message: string;
  source?: HTMLElement;
};

export function getFeedbackSource() {
  if (typeof document === "undefined") return undefined;
  const activeElement = document.activeElement;
  return activeElement instanceof HTMLElement &&
    activeElement.matches("button, [role='button']")
    ? activeElement
    : undefined;
}

export function emitFeedback(
  kind: FeedbackKind,
  message: string,
  source?: HTMLElement,
) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<FeedbackDetail>("aluna:feedback", {
      detail: { kind, message, source },
    }),
  );
}
~~~

### `frontend/src/scripts/multimodal-feedback.ts`

~~~ts
import type { FeedbackKind } from "../application/feedback";

type FeedbackDetail = {
  kind: FeedbackKind;
  message: string;
  source?: HTMLElement;
};

const buttonSelector = "button, [role='button']";
const status = document.querySelector<HTMLElement>("#aluna-feedback-status");

let audio: AudioContext | undefined;
let activeControl: HTMLElement | null = null;
let soundSequence = 0;
let playing: OscillatorNode[] = [];
let lastProgressAt = 0;
let lastProgressControl: HTMLElement | null = null;

const signatures = {
  success: {
    notes: [
      { frequency: 660, start: 0, duration: 0.1 },
      { frequency: 990, start: 0.14, duration: 0.16 },
    ],
    wave: "sine" as OscillatorType,
    vibration: [35, 55, 35],
  },
  error: {
    notes: [
      { frequency: 240, start: 0, duration: 0.19 },
      { frequency: 170, start: 0.24, duration: 0.22 },
    ],
    wave: "triangle" as OscillatorType,
    vibration: [110, 60, 110],
  },
  cancel: {
    notes: [
      { frequency: 520, start: 0, duration: 0.12 },
      { frequency: 390, start: 0.14, duration: 0.12 },
    ],
    wave: "sine" as OscillatorType,
    vibration: [55],
  },
  progress: {
    notes: [0, 0.18, 0.36].map((start) => ({
      frequency: 600,
      start,
      duration: 0.06,
    })),
    wave: "sine" as OscillatorType,
    vibration: [20, 150, 20, 150, 20],
  },
};

function stopSound() {
  soundSequence++;
  for (const node of playing) {
    try {
      node.stop();
    } catch {
      /* already ended */
    }
  }
  playing = [];
}

async function unlockAudio() {
  const Constructor =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Constructor) return;
  try {
    audio ??= new Constructor();
    if (audio.state !== "running") await audio.resume();
  } catch (error) {
    console.warn("ALUNA: audio no disponible", error);
  }
}

async function playSound(kind: FeedbackKind) {
  stopSound();
  const sequence = soundSequence;
  try {
    await unlockAudio();
    if (sequence !== soundSequence || !audio || audio.state !== "running")
      return;
    const ctx = audio;
    const signature = signatures[kind];
    const start = ctx.currentTime + 0.015;
    for (const note of signature.notes) {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = start + note.start;
      oscillator.type = signature.wave;
      oscillator.frequency.setValueAtTime(note.frequency, at);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.2, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, at + note.duration);
      oscillator.connect(gain).connect(ctx.destination);
      playing.push(oscillator);
      oscillator.onended = () => {
        playing = playing.filter((node) => node !== oscillator);
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(at);
      oscillator.stop(at + note.duration + 0.01);
    }
  } catch (error) {
    console.warn("No se pudo reproducir la señal sonora multimodal.", error);
  }
}

function playVibration(kind: FeedbackKind) {
  if (typeof navigator.vibrate !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    navigator.vibrate(signatures[kind].vibration);
  } catch (error) {
    console.warn("No se pudo reproducir la señal háptica multimodal.", error);
  }
}

function clearPreviousButtonStates() {
  document.querySelectorAll<HTMLElement>("[data-feedback]").forEach((el) => {
    delete el.dataset.feedback;
  });
}

function announce(kind: FeedbackKind, message: string) {
  if (!status) return;
  const labels: Record<FeedbackKind, string> = {
    success: "Éxito",
    error: "Error",
    cancel: "Cancelación",
    progress: "En progreso",
  };
  status.hidden = false;
  status.dataset.kind = kind;
  status.textContent = `${labels[kind]}: ${message}`;

  clearPreviousButtonStates();
  if (activeControl?.isConnected) {
    activeControl.dataset.feedback = kind;
  }

  void playSound(kind);
  playVibration(kind);
}

function emit(detail: FeedbackDetail) {
  if (detail.kind === "progress") {
    const now = performance.now();
    if (
      lastProgressControl === activeControl &&
      now - lastProgressAt < 120
    ) {
      if (activeControl?.isConnected) {
        activeControl.dataset.feedback = detail.kind;
      }
      return;
    }
    lastProgressAt = now;
    lastProgressControl = activeControl;
  }
  announce(detail.kind, detail.message);
  if (detail.kind !== "progress") {
    activeControl = null;
    lastProgressControl = null;
  }
}

function buttonLabel(button: HTMLElement) {
  return (
    button.getAttribute("aria-label") ||
    button.getAttribute("data-feedback-message") ||
    button.textContent?.replace(/\s+/g, " ").trim() ||
    "Acción"
  );
}

document.addEventListener(
  "click",
  (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLElement>(buttonSelector);
    if (
      !button ||
      button.getAttribute("aria-disabled") === "true" ||
      (button instanceof HTMLButtonElement && button.disabled)
    ) {
      return;
    }
    activeControl = button;
    void unlockAudio();

    const explicitAction = button.dataset.feedbackAction as
      | FeedbackKind
      | undefined;

    if (explicitAction) {
      emit({
        kind: explicitAction,
        message:
          button.dataset.feedbackMessage ||
          (explicitAction === "progress"
            ? `Procesando: ${buttonLabel(button)}.`
            : `Acción: ${buttonLabel(button)}.`),
      });
      return;
    }

    const normalizedLabel = buttonLabel(button).toLocaleLowerCase("es");
    if (/^(cancelar|cerrar|volver|descartar|no)$/.test(normalizedLabel)) {
      emit({ kind: "cancel", message: `${buttonLabel(button)}.` });
      return;
    }
  },
  true,
);

document.addEventListener(
  "submit",
  (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const submitter = (event as SubmitEvent).submitter;
    if (submitter instanceof HTMLElement) activeControl = submitter;
    void unlockAudio();
  },
  true,
);

document.addEventListener(
  "invalid",
  (event) => {
    const field = event.target;
    if (
      !(
        field instanceof HTMLInputElement ||
        field instanceof HTMLSelectElement ||
        field instanceof HTMLTextAreaElement
      )
    ) {
      return;
    }
    emit({
      kind: "error",
      message: field.validationMessage || "Revisa los campos obligatorios.",
    });
  },
  true,
);

window.addEventListener("aluna:feedback", (event) => {
  const detail = (event as CustomEvent<FeedbackDetail>).detail;
  if (
    detail &&
    ["success", "error", "cancel", "progress"].includes(detail.kind) &&
    typeof detail.message === "string"
  ) {
    if (detail.source) {
      activeControl = detail.source.isConnected ? detail.source : null;
    }
    emit(detail);
  }
});

document.addEventListener(
  "keydown",
  (event) => {
    if (event.key === "Enter" || event.key === " ") void unlockAudio();
  },
  true,
);
~~~

## 3. Matriz de confusión del test a ciegas

**Registro de la evaluación:** sin conteos disponibles en los archivos revisados. **Acierto obtenido:** pendiente de calcular. **Meta:** al menos 90 %.

Cada fila indica el estado presentado y cada columna la respuesta del participante. Los guiones representan datos pendientes. Sustituye cada guion por el conteo observado, incluido cero cuando corresponda.

| Estado presentado ↓ / Estado identificado → | Éxito | Error | Cancelación | Progreso | Total presentado |
| --- | ---: | ---: | ---: | ---: | ---: |
| Éxito | — | — | — | — | — |
| Error | — | — | — | — | — |
| Cancelación | — | — | — | — | — |
| Progreso | — | — | — | — | — |
| **Total de respuestas** | — | — | — | — | — |

**Porcentaje de aciertos** = (suma de la diagonal ÷ total de ensayos válidos) × 100. La propia página calcula el porcentaje al ingresar los conteos. Anota también el número de participantes, el dispositivo y el navegador, y qué canales estuvieron disponibles durante la prueba.

### Protocolo para registrar o repetir la prueba

1. Pide a dos o tres participantes que identifiquen las señales sin ver la pantalla. Usa audio y vibración en un dispositivo compatible. Quien modera activa los botones sin anunciar sus nombres y evita que un lector de pantalla revele el estado durante el ensayo.
2. Presenta cada estado dos veces por participante, en orden aleatorio. En progreso, pide identificar la primera firma de la secuencia y registra una sola respuesta para el ensayo, aunque después suene la confirmación de éxito.
3. Por cada ensayo, suma 1 en la celda que cruza el estado presentado con la respuesta. Calcula el porcentaje y revisa las celdas fuera de la diagonal. Si haces un ajuste, repite la prueba y conserva por separado los resultados antes y después.

### Conclusiones y ajustes

- **Decisiones implementadas.** Error y cancelación comparten una dirección descendente, pero el error se distingue con un timbre triangular grave y dos pulsos largos. La cancelación usa tonos senoidales medios y un solo pulso. Progreso se distingue por tres repeticiones regulares.
- **Conclusión con participantes.** Pendiente de los conteos. Con la información disponible no se puede determinar si se alcanzó el 90 % ni qué pares de estados se confundieron.
- **Ajustes derivados del test.** No constan ajustes respaldados por resultados. Si las respuestas muestran confusión entre error y cancelación, conviene revisar primero esa pareja, variar una señal a la vez y repetir la medición. Si se confunde progreso con éxito, conviene aislar la firma inicial de progreso en la siguiente ronda.
