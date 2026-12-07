import es from "./es.json";
import qu from "./qu.json";

export type Language = "es" | "qu";
const dictionaries: Record<Language, Record<string, string>> = {
  es: es.messages,
  qu: qu.messages,
};

export function translate(text: string, language: Language): string {
  const key = text.trim().replace(/\s+/g, " ");
  if (!Object.hasOwn(dictionaries[language], key)) return text;
  if (language === "es") return text;
  return text.replace(text.trim(), dictionaries[language][key]);
}
