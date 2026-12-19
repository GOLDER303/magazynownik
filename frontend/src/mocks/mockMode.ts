export type ApiMockMode = "missing" | "all" | "none";

// Picks the mock mode: an explicit setting wins, otherwise missing in dev and none in production.
export function resolveMockMode(explicitMode: ApiMockMode | undefined, isDevBuild: boolean): ApiMockMode {
  return explicitMode ?? (isDevBuild ? "missing" : "none");
}
