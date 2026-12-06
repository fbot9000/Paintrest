/**
 * The research agent on the server (R-5: one module, one mission per file).
 *
 * - loop.ts runs one turn step by step: the tools and the steps. It knows no mission.
 * - mission.ts says what a mission is; missions/index.ts lists them, one file each.
 * - instructions.ts holds the instructions the panel, the hunt, the survey and the plan share.
 * - actions.ts reads the model's JSON actions; verify.ts checks sources and pictures.
 *
 * The messages to and from the browser are typed in shared/agent.ts.
 */
export { runResearch } from './loop.ts';
export type { ResearchDeps } from './common.ts';
