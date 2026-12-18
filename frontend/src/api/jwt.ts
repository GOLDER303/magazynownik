export type JwtPayload = { sub?: string; exp?: number };

// Reads the payload of a JWT without verifying its signature.
export function decodeJwtPayload(token: string): JwtPayload | null {
  const tokenParts = token.split(".");
  if (tokenParts.length !== 3) return null;
  try {
    const payloadBase64 = tokenParts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload: unknown = JSON.parse(atob(payloadBase64));
    return payload && typeof payload === "object" ? (payload as JwtPayload) : null;
  } catch {
    return null;
  }
}
