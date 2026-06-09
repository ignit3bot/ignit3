import type { Flow, UserState } from "../types/index.js";

/**
 * In-memory per-user conversation state, keyed by chatId.
 * Swap this Map for Redis to scale across processes in production.
 */
const store = new Map<number, UserState>();

export function getState(chatId: number): UserState {
  let state = store.get(chatId);
  if (!state) {
    state = { data: {} };
    store.set(chatId, state);
  }
  return state;
}

export function setFlow(chatId: number, flow: Flow, step?: string): UserState {
  const state = getState(chatId);
  state.flow = flow;
  state.step = step;
  state.data = {};
  return state;
}

export function setStep(chatId: number, step: string): void {
  getState(chatId).step = step;
}

export function setData(chatId: number, key: string, value: unknown): void {
  getState(chatId).data[key] = value;
}

/** Clears any in-progress flow but preserves persistent fields (apiKey). */
export function clearFlow(chatId: number): void {
  const state = getState(chatId);
  state.flow = undefined;
  state.step = undefined;
  state.data = {};
}

export function setApiKey(chatId: number, apiKey: string): void {
  getState(chatId).apiKey = apiKey;
}

export function getApiKey(chatId: number): string | undefined {
  return store.get(chatId)?.apiKey;
}

export function setLastQuote(chatId: number, task: string, units: number): void {
  getState(chatId).lastQuote = { task, units };
}

export function getLastQuote(chatId: number): { task: string; units: number } | undefined {
  return store.get(chatId)?.lastQuote;
}
