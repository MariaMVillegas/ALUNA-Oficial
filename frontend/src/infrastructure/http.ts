const base = import.meta.env.PUBLIC_API_URL || "http://localhost:3003/api";
export const apiAsset = (path: string) => base.replace(/\/$/, "") + path;
type RequestOptions = { suppressUnauthorized?: boolean };

export async function http<T = any>(
  path: string,
  method = "GET",
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(base + path, {
      method,
      credentials: "include",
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
  } catch {
    throw Error(
      "No se puede conectar con el servidor. Comprueba que el backend esté iniciado.",
    );
  }
  const payload = await response
    .json()
    .catch(() => ({ error: "Respuesta inválida del servidor." }));
  if (!response.ok) {
    if (
      response.status === 401 &&
      path !== "/auth/login" &&
      !options.suppressUnauthorized
    )
      window.dispatchEvent(new Event("aluna:unauthorized"));
    throw Error(payload.error || "No se pudo completar la operación.");
  }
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
