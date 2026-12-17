import { translate, type Language } from "./index";

const attributes = ["aria-label", "placeholder", "title", "alt", "data-tooltip"];
const translatable = attributes.map((name) => `[${name}]`).join(",");
const skip = "script, style, template, textarea, [translate='no'], [data-i18n-pending], astro-island[ssr]";

type RenderedText = { source: string; rendered: string };

// Astro and React render into the same document. Keep their source text intact
// as the fallback and only update text nodes and presentation attributes.
export function createLocalizer() {
  let language: Language = "es";
  const title = document.title;
  const textNodes = new WeakMap<Text, RenderedText>();
  const elementAttributes = new WeakMap<Element, Map<string, RenderedText>>();

  const render = (source: string): string => {
    const direct = translate(source, language);
    if (direct !== source || language === "es") return direct;

    const greeting = source.match(/^(Bienvenido\/a)(, .+)$/);
    if (greeting) return translate(greeting[1], language) + greeting[2];
    const edit = source.match(/^Editar a (.+)$/);
    if (edit) return `${translate("Editar a", language)} ${edit[1]}`;
    const numbered = source.match(/^(Pregunta|Opción) (\d+)$/);
    if (numbered) return `${translate(numbered[1], language)} ${numbered[2]}`;
    const digit = source.match(/^Dígito (\d+) de (\d+)$/);
    if (digit) return `${translate("Dígito", language)} ${digit[1]} / ${digit[2]}`;
    const count = source.match(/^(\d+ )(secci[oó]n(?:es)? encontrada(?:s)?\.|resultados?)(\.?)$/);
    if (count) return count[1] + translate(count[2], language) + count[3];
    if (source.trim() === "· Borrador") return source.replace("Borrador", translate("Borrador", language));
    const feedback = source.match(/^(Éxito|Error|Cancelación|En progreso|Información): (.+)$/);
    if (feedback) return `${translate(feedback[1], language)}: ${render(feedback[2])}`;
    const section = source.match(/^(Sección abierta:) (.+)\.$/);
    if (section) return `${translate(section[1], language)} ${translate(section[2], language)}.`;
    const fallback = source.match(/^(.+) (Puedes continuar con el teclado\.)$/);
    if (fallback) return `${translate(fallback[1], language)} ${translate(fallback[2], language)}`;
    const identified = source.match(/^(.+) identificado como (.+)$/);
    if (identified) return `${translate(identified[1], language)} ${translate("identificado como", language)} ${translate(identified[2], language)}`;
    const validation = source.match(/^(Aciertos:) (.+?\s%\.) (.+)$/);
    if (validation) return `${translate(validation[1], language)} ${validation[2]} ${translate(validation[3], language)}`;
    return source;
  };

  function localizeText(node: Text) {
    if (!node.data.trim() || node.parentElement?.closest(skip)) return;
    const previous = textNodes.get(node);
    const source = previous?.rendered === node.data ? previous.source : node.data;
    const rendered = render(source);
    textNodes.set(node, { source, rendered });
    if (rendered !== node.data) node.data = rendered;
  }

  function localizeAttributes(element: Element) {
    if (element.closest(skip)) return;
    const records = elementAttributes.get(element) ?? new Map();
    elementAttributes.set(element, records);
    for (const name of attributes) {
      const value = element.getAttribute(name);
      if (value === null) {
        records.delete(name);
        continue;
      }
      const previous = records.get(name);
      const source = previous?.rendered === value ? previous.source : value;
      const rendered = render(source);
      records.set(name, { source, rendered });
      if (rendered !== value) element.setAttribute(name, rendered);
    }
  }

  function localize(node: Node) {
    if (node instanceof Text) {
      localizeText(node);
      return;
    }
    if (!(node instanceof Element) || node.closest(skip)) return;
    localizeAttributes(node);
    node.querySelectorAll(translatable).forEach(localizeAttributes);
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) localizeText(walker.currentNode as Text);
  }

  const observer = new MutationObserver((updates) => {
    for (const update of updates) {
      if (update.type === "attributes") {
        const element = update.target as Element;
        if (update.attributeName === "ssr" || update.attributeName === "data-i18n-pending") localize(element);
        else localizeAttributes(element);
      } else if (update.type === "characterData") {
        localizeText(update.target as Text);
      } else {
        update.addedNodes.forEach(localize);
      }
    }
  });

  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...attributes, "ssr", "data-i18n-pending"],
  });

  return (next: Language) => {
    language = next;
    document.documentElement.lang = next === "qu" ? "qu-PE" : "es-PE";
    document.title = translate(title, next);
    localize(document.body);
  };
}
