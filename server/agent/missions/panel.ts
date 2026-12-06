/** The panel: a question to the agent without a mission of its own (R-5 step 5). */
import { MAX_TOOL_STEPS } from '../common.ts';
import { generalInstructions } from '../instructions.ts';
import { finishProposals } from '../mission.ts';
import type { MissionRun, Run } from '../mission.ts';

export function panel(run: Run): MissionRun {
  return {
    maxSteps: MAX_TOOL_STEPS,
    instructions: (o) => generalInstructions(o, { maxSteps: MAX_TOOL_STEPS }),
    finish: async (a) => finishProposals(run, a.message || '', a.proposals),
  };
}
