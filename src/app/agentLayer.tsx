/**
 * One switch for the whole agent layer (beslutningene 6. desember 2026): the agent column,
 * every AI button and «Fordel bilder». Off by default while the core is finished (R-7);
 * nothing is deleted, the screens only hide it. Stored per device, like the other view choices.
 */
import { useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';

const KEY = 'paintrest.agentLayer';
const listeners = new Set<() => void>();

function read(): boolean {
  try { return localStorage.getItem(KEY) === 'on'; } catch { return false; }
}

export function setAgentLayer(on: boolean): void {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* a view choice only */ }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) l(); };
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(l); window.removeEventListener('storage', onStorage); };
}

/** True when the agent column and the AI buttons are shown. */
export function useAgentLayer(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}

/** Shows its content only when the agent layer is on. */
export function AgentOnly({ children }: { children: ReactNode }) {
  return useAgentLayer() ? <>{children}</> : null;
}
