/** Every mission, by the kind of focus it starts from (R-5 step 5). A new mission is added here. */
import type { AnyFocus } from '../../../shared/agent.ts';
import type { MissionRun, Run } from '../mission.ts';
import { gameInfoLookup } from './game-info.ts';
import { gameSurvey } from './game-survey.ts';
import { imageHunt } from './images.ts';
import { knowledgeResearch } from './knowledge.ts';
import { paintImageSearch } from './paint-image.ts';
import { panel } from './panel.ts';
import { paintPlan } from './plan.ts';

const MISSIONS: { [K in AnyFocus['kind']]: (run: Run, focus: Extract<AnyFocus, { kind: K }>) => MissionRun } = {
  images: imageHunt,
  plan: paintPlan,
  knowledge: knowledgeResearch,
  game: gameSurvey,
  game_info: gameInfoLookup,
  paint_image: paintImageSearch,
};

/** Starts the mission for a focus, or the panel's plain question when there is none. */
export function startMission(run: Run, focus: AnyFocus | null | undefined): MissionRun {
  if (!focus) return panel(run);
  return (MISSIONS[focus.kind] as (run: Run, focus: AnyFocus) => MissionRun)(run, focus);
}
