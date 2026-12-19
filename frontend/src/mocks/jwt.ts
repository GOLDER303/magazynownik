// Encodes a value as base64url JSON.
function encodeJwtPart(value: object): string {
  return btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Builds an unsigned JWT carrying the login as sub.
export function createFakeJwt(login: string, expiresAtSeconds: number): string {
  return `${encodeJwtPart({ alg: "none", typ: "JWT" })}.${encodeJwtPart({ sub: login, exp: expiresAtSeconds })}.mock`;
}
