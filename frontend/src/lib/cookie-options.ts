export function authCookieOptions(maxAge: number) {
  const sameSite = (process.env.COOKIE_SAMESITE ?? "lax") as "lax" | "strict" | "none";
  return {
    httpOnly: true,
    sameSite,
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge,
  } as const;
}