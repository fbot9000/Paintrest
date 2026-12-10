/**
 * The schema version of the data (DbState.schema_version). The browser migrates
 * older data up to it (`migrate` in src/data/store.ts); the server saves only this
 * version (server/data-store.ts). Raise it with every change of shape, with a step
 * in `migrate` and a test.
 */
export const SCHEMA_VERSION = 6;
