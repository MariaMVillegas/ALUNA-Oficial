export function sessionCookieOptions(env = process.env) {
  const production = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: production ? "none" : "lax",
    secure: production,
    path: "/api",
  };
}
