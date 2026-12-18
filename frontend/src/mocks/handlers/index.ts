import type { RequestHandler } from "msw";
import { loginHandler, meHandler } from "./auth";
import { catalogHandlers } from "./catalog";
import { dictionaryHandlers } from "./dictionaries";
import { itemHandlers, stockHandlers } from "./items";
import { loanHandlers } from "./loans";
import { sectionHandlers } from "./sections";
import { userHandlers } from "./users";

// Handlers for endpoints the real backend already serves.
export const realBackedHandlers: RequestHandler[] = [loginHandler, ...dictionaryHandlers, ...catalogHandlers];

// Handlers for endpoints the real backend does not serve yet.
export const missingHandlers: RequestHandler[] = [meHandler, ...userHandlers, ...sectionHandlers, ...itemHandlers, ...stockHandlers, ...loanHandlers];

export const allHandlers: RequestHandler[] = [...missingHandlers, ...realBackedHandlers];
