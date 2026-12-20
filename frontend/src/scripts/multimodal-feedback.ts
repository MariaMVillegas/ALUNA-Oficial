import { feedbackPreferences, rememberFeedbackSource, type FeedbackDetail, type FeedbackKind } from "../application/feedback";
import { translate } from "../i18n";

const buttonSelector = "button, [role='button']";
const status = document.querySelector<HTMLElement>("#aluna-feedback-status");
const feedbackText = status?.querySelector("span");
const connectionError = "No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.";
let connectionDismissed = false;

let audio: AudioContext | undefined;
let preferences = feedbackPreferences();
let soundSequence = 0;
let playing: OscillatorNode[] = [];
let lastSignal: (FeedbackDetail & { time: number }) | undefined;
let hideTimer: number | undefined;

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
  info: {
    notes: [{ frequency: 550, start: 0, duration: 0.07 }],
    wave: "sine" as OscillatorType,
    vibration: [20],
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
  if (!preferences.sound) return;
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
  if (!preferences.sound) return;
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
  if (!preferences.vibration || typeof navigator.vibrate !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    navigator.vibrate(signatures[kind].vibration);
  } catch (error) {
    console.warn("No se pudo reproducir la señal háptica multimodal.", error);
  }
}


function hideFeedback() {
  window.clearTimeout(hideTimer);
  if (status) status.hidden = true;
  if (lastSignal?.source) delete lastSignal.source.dataset.feedback;
}

window.addEventListener("online", () => {
  connectionDismissed = false;
  if (lastSignal?.message === connectionError) hideFeedback();
});
document.querySelector("#pwa-status button")?.addEventListener("click", () => {
  if (!navigator.onLine && lastSignal?.message === connectionError) hideFeedback();
});

status?.querySelector("button")?.addEventListener("click", () => {
  if (!navigator.onLine && lastSignal?.message === connectionError) connectionDismissed = true;
  hideFeedback();
  if (lastSignal?.source?.isConnected) lastSignal.source.focus({ preventScroll: true });
});

function emit(detail: FeedbackDetail) {
  if (!status || !feedbackText) return;
  const { kind, message, source } = detail;
  if (!navigator.onLine && message === connectionError &&
      (connectionDismissed || document.querySelector("#offline-indicator:not([hidden])"))) {
    if (lastSignal?.kind === "progress") hideFeedback();
    return;
  }
  const now = performance.now();
  if (lastSignal && now - lastSignal.time < 220 && lastSignal.kind === kind
    && lastSignal.message === message && lastSignal.source === source) return;
  if (lastSignal?.source) delete lastSignal.source.dataset.feedback;
  lastSignal = { ...detail, time: now };
  const labels: Record<FeedbackKind, string> = {
    success: "Éxito",
    error: "Error",
    cancel: "Cancelación",
    progress: "En progreso",
    info: "Información",
  };
  status.hidden = false;
  status.dataset.kind = kind;
  feedbackText.textContent = `${labels[kind]}: ${message}`;
  if (source?.isConnected && kind !== "info") source.dataset.feedback = kind;
  window.clearTimeout(hideTimer);
  if (kind !== "progress") hideTimer = window.setTimeout(hideFeedback, kind === "error" ? 8000 : 4200);
  void playSound(kind);
  playVibration(kind);
}

window.addEventListener("aluna:feedback-preferences", (event) => {
  preferences = (event as CustomEvent<typeof preferences>).detail;
  if (!preferences.sound) stopSound();
  if (!preferences.vibration && typeof navigator.vibrate === "function") navigator.vibrate(0);
});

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
      !button || button.closest("#aluna-notices") ||
      button.getAttribute("aria-disabled") === "true" ||
      (button instanceof HTMLButtonElement && button.disabled)
    ) {
      return;
    }
    rememberFeedbackSource(button);
    void unlockAudio();

    const explicitAction = button.dataset.feedbackAction as
      | FeedbackKind
      | undefined;

    if (explicitAction) {
      emit({
        kind: explicitAction,
        source: button,
        message:
          button.dataset.feedbackMessage ||
          (explicitAction === "progress"
            ? `Procesando: ${buttonLabel(button)}.`
            : `Acción: ${buttonLabel(button)}.`),
      });
      return;
    }

    const normalizedLabel = buttonLabel(button).toLocaleLowerCase("es");
    const cancellation = ["Cancelar", "Cerrar", "Volver", "Descartar", "No"];
    if (cancellation.some((label) =>
      normalizedLabel === label.toLocaleLowerCase("es") ||
      normalizedLabel === translate(label, "qu").toLocaleLowerCase("qu"),
    )) {
      emit({ kind: "cancel", message: `${buttonLabel(button)}.`, source: button });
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
    if (submitter instanceof HTMLElement) rememberFeedbackSource(submitter);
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
      source: field.form?.querySelector<HTMLElement>("button[type='submit']:not(:disabled), button:not([type]):not(:disabled)") ?? field,
    });
  },
  true,
);

window.addEventListener("aluna:feedback", (event) => {
  const detail = (event as CustomEvent<FeedbackDetail>).detail;
  if (
    detail &&
    ["success", "error", "cancel", "progress", "info"].includes(detail.kind) &&
    typeof detail.message === "string"
  ) {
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
