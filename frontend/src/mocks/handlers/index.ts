import type { RequestHandler } from "msw";
import { loginHandler, meHandler } from "./auth";

// Handlers for endpoints the real backend already serves.
export const realBackedHandlers: RequestHandler[] = [loginHandler];

// Handlers for endpoints the real backend does not serve yet.
export const missingHandlers: RequestHandler[] = [meHandler];

export const allHandlers: RequestHandler[] = [...missingHandlers, ...realBackedHandlers];
