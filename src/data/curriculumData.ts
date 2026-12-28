import type { AcademicStage } from './curriculumTypes.ts';
import { STAGES_MATERNELLE } from './stagesMaternelle.ts';
import { STAGES_PRIMAIRE_AND_CO } from './stagesPrimaireAndCO.ts';
import { STAGES_SECONDARY_AND_PREP, SECONDARY_OPTIONS } from './stagesSecondaryAndPrep.ts';
import { STAGES_L1_L2 } from './stagesL1L2.ts';
import { STAGES_ELITE_AND_CAREER, BEYOND_CLASS_MISSIONS } from './stagesEliteAndCareer.ts';

export type * from './curriculumTypes.ts';
export { SECONDARY_OPTIONS, BEYOND_CLASS_MISSIONS };

export const ACADEMIC_STAGES: AcademicStage[] = [
  ...STAGES_MATERNELLE,
  ...STAGES_PRIMAIRE_AND_CO,
  ...STAGES_SECONDARY_AND_PREP,
  ...STAGES_L1_L2,
  ...STAGES_ELITE_AND_CAREER,
];
