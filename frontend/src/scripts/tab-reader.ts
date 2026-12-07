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
