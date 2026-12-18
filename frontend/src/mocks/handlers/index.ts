import type { RequestHandler } from "msw";
import { loginHandler, meHandler } from "./auth";
import { dictionaryHandlers } from "./dictionaries";

// Handlers for endpoints the real backend already serves.
export const realBackedHandlers: RequestHandler[] = [loginHandler, ...dictionaryHandlers];

// Handlers for endpoints the real backend does not serve yet.
export const missingHandlers: RequestHandler[] = [meHandler];

export const allHandlers: RequestHandler[] = [...missingHandlers, ...realBackedHandlers];
