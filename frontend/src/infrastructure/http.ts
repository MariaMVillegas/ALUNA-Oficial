const base = import.meta.env.DEV
  ? "/api"
  : import.meta.env.PUBLIC_API_URL || "/api";
export const apiAsset = (path: string) => base.replace(/\/$/, "") + path;
type RequestOptions = { suppressUnauthorized?: boolean };
type ApiSuccess<T> = { data: T };

function isApiSuccess<T>(value: unknown): value is ApiSuccess<T> {
  return typeof value === "object" && value !== null && "data" in value;
}

function errorFromPayload(value: unknown): string | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  )
    return value.error;
  return undefined;
}

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "HttpError";
  }

  get retryable() {
    return (
      this.status === 0 ||
      this.status === 408 ||
      this.status === 429 ||
      this.status === 502 ||
      this.status === 503 ||
      this.status >= 500
    );
  }
}

function messageForStatus(status: number): string | undefined {
  if (status === 401) return "Tu sesión ya no está disponible. Inicia sesión de nuevo.";
  if (status === 403) return "No tienes permiso para realizar esta acción.";
  if (status === 404) return "No encontramos la información solicitada.";
  if (status === 408 || status === 504)
    return "El servidor no respondió a tiempo. Puedes reintentar; si acababas de guardar, actualiza primero para confirmar que el cambio se completó.";
  if (status === 429)
    return "Hay muchas solicitudes en curso. Espera un momento antes de volver a intentarlo.";
  if (status === 502 || status === 503)
    return "El servidor no está disponible por ahora y puede estar iniciándose. Espera un momento e inténtalo de nuevo.";
  if (status >= 500)
    return "Ocurrió un problema temporal en el servidor. Inténtalo de nuevo en un momento.";
  return undefined;
}

// Discard responses (including late 401s) from a previous identity.
let sessionGeneration = 0;
export function invalidateSessionRequests() {
  sessionGeneration++;
}

export async function http<T = any>(
  path: string,
  method = "GET",
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  const generation = sessionGeneration;
  let response: Response;
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), 90_000);
  try {
    response = await fetch(base + path, {
      method,
      credentials: "include",
      signal: controller.signal,
      headers: body
        ? {
            "Content-Type":
              body instanceof Blob
                ? "application/octet-stream"
                : "application/json",
          }
        : {},
      body:
        body instanceof Blob
          ? body
          : body
            ? JSON.stringify(body)
            : undefined,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError")
      throw new HttpError(
        "No recibimos respuesta después de 90 segundos. Puedes reintentar; si acababas de guardar, actualiza primero para confirmar que el cambio se completó.",
        0,
      );
    throw new HttpError(
      "No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.",
      0,
    );
  } finally {
    globalThis.clearTimeout(timeout);
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    if (response.ok)
      throw new HttpError("El servidor envió una respuesta inválida.", response.status);
    payload = {};
  }
  if (generation !== sessionGeneration)
    throw new DOMException("Session changed", "AbortError");
  if (!response.ok) {
    if (
      response.status === 401 &&
      path !== "/auth/login" &&
      !options.suppressUnauthorized &&
      typeof window !== "undefined"
    )
      window.dispatchEvent(new Event("aluna:unauthorized"));
    const functional = response.status < 500 && (response.status !== 401 || path === "/auth/login")
      ? errorFromPayload(payload) : undefined;
    throw new HttpError(
      functional ||
        messageForStatus(response.status) ||
        "No se pudo completar la operación.",
      response.status,
    );
  }
  if (!isApiSuccess<T>(payload))
    throw new HttpError("El servidor envió una respuesta inválida.", response.status);
  return payload.data;
}

export async function uploadStoryAudio(file: File): Promise<string> {
  if (!/\.mp3$/i.test(file.name)) throw Error("Selecciona un archivo MP3.");
  if (!file.size || file.size > 30 * 1024 * 1024)
    throw Error("El archivo debe tener entre 1 byte y 30 MB.");

  const result = await http<{ filename: string }>(
    "/content/audio",
    "POST",
    file,
  );
  return new URL(
    `${base.replace(/\/$/, "")}/story-audio/${result.filename}`,
    window.location.origin,
  ).href;
}
