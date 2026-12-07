export type FeedbackKind = "success" | "error" | "cancel" | "progress" | "info";

export type FeedbackDetail = {
  kind: FeedbackKind;
  message: string;
  source?: HTMLElement;
};

let interactionControl: HTMLElement | undefined;
export function rememberFeedbackSource(control: HTMLElement) {
  interactionControl = control;
  window.setTimeout(() => {
    if (interactionControl === control) interactionControl = undefined;
  });
}

export function getFeedbackSource() {
  if (typeof document === "undefined") return undefined;
  if (interactionControl?.isConnected) return interactionControl;
  const activeElement = document.activeElement;
  if (!(activeElement instanceof HTMLElement)) return undefined;
  if (activeElement.matches("button, [role='button']")) return activeElement;
  return activeElement.closest("form")?.querySelector<HTMLElement>("button[type='submit']:not(:disabled), button:not([type]):not(:disabled)") ?? undefined;
}

const storageKey = "aluna.feedback";
type FeedbackPreferences = { sound: boolean; vibration: boolean };

export function feedbackPreferences(): FeedbackPreferences {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    return { sound: value?.sound !== false, vibration: value?.vibration !== false };
  } catch {
    return { sound: true, vibration: true };
  }
}

export function saveFeedbackPreferences(preferences: FeedbackPreferences) {
  try { localStorage.setItem(storageKey, JSON.stringify(preferences)); } catch { /* Storage can be unavailable. */ }
  window.dispatchEvent(new CustomEvent("aluna:feedback-preferences", { detail: preferences }));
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
