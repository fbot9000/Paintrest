/**
 * The research agent on the server (R-5: one module, one mission per file).
 *
 * - loop.ts runs one turn step by step: tools, phases and the final answer.
 * - instructions.ts holds the general instructions; each mission adds its own.
 * - missions/ has one file per mission: instructions, step limits and the checks of its answer.
 * - actions.ts reads the model's JSON actions; verify.ts checks sources and pictures.
 *
 * The messages to and from the browser are typed in shared/agent.ts.
 */
export { runResearch } from './loop.ts';
export type { ResearchDeps } from './common.ts';
