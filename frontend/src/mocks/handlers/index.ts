import type { RequestHandler } from "msw";

// Handlers for endpoints the real backend already serves.
export const realBackedHandlers: RequestHandler[] = [];

// Handlers for endpoints the real backend does not serve yet.
export const missingHandlers: RequestHandler[] = [];

export const allHandlers: RequestHandler[] = [...missingHandlers, ...realBackedHandlers];
