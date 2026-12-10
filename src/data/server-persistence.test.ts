import { afterEach, describe, expect, it, vi } from 'vitest';
import { serverPersistence } from './server-persistence';
import type { SaveReport } from './server-persistence';
import type { DbState } from './store';

const state = { schema_version: 6, workspace_id: 'w', tables: {} } as unknown as DbState;

function answer(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

afterEach(() => vi.unstubAllGlobals());

describe('lagring gjennom serveren', () => {
  it('stopper og viser serverens melding når skjemaversjonen nektes, uten å prøve igjen', async () => {
    const fetch = answer(422, { error: 'Serveren lagrer bare skjemaversjon 6, og fikk versjon 7.' });
    vi.stubGlobal('fetch', fetch);
    const reports: SaveReport[] = [];
    const p = serverPersistence((r) => reports.push(r));

    await p.save(state);
    expect(reports.at(-1)).toMatchObject({ state: 'conflict', message: 'Serveren lagrer bare skjemaversjon 6, og fikk versjon 7.' });

    await p.save(state);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('lagrer og øker revisjonen når serveren godtar', async () => {
    vi.stubGlobal('fetch', answer(200, { revision: 3, saved_at: '2026-12-10T12:00:00.000Z' }));
    const reports: SaveReport[] = [];
    const p = serverPersistence((r) => reports.push(r));
    await p.save(state);
    expect(p.revision()).toBe(3);
    expect(reports.at(-1)).toMatchObject({ state: 'saved' });
  });
});
