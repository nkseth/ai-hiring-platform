export enum HiringStageType {
  SOURCING = 'SOURCING',
  SCREENING = 'SCREENING',
  ASSESSMENT = 'ASSESSMENT',
  INTERVIEW = 'INTERVIEW',
  OFFER = 'OFFER',
  HIRING = 'HIRING'
}

export enum ScreeningStageOption {
  MANUAL = 'MANUAL',
  AI_VERIFICATION = 'AI_VERIFICATION',
  AI_SCREENING = 'AI_SCREENING',
  AI_INTERVIEW = 'AI_INTERVIEW'
}

export enum InterviewStageOption {
  TECHNICAL = 'TECHNICAL',
  NONTECHNICAL = 'NONTECHNICAL'
}

export enum AssessmentStageOption {
  TECHNICAL = 'TECHNICAL',
  NONTECHNICAL = 'NONTECHNICAL'
}

export interface HiringFlowLevel {
  id?: number;
  stageId?: number;
  screeningStageOption?: ScreeningStageOption;
  interviewStageOption?: InterviewStageOption;
  assessmentStageOption?: AssessmentStageOption;
  levelName: string;
  levelDescription: string;
  levelType: string;
  levelStatus: string;
  levelOrder: number;
}

export interface HiringFlowStage {
  id?: number;
  stageName: string;
  stageOrder: number;
  stageType: HiringStageType;
  screeningStageOption?: ScreeningStageOption;
  interviewStageOption?: InterviewStageOption;
  assessmentStageOption?: AssessmentStageOption;
  hiringFlowLevel?: HiringFlowLevel[];
}

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

export interface HiringFlow {
  id: number;
  organizationId: number;
  name: string;
  description: string;
  isActive: boolean;
  hiringFlowStages: HiringFlowStage[];
  createdByUser: User;
  updatedByUser: User;
  deletedByUser: User;
  updatedBy: number;
  updatedByName: string;
  createdAt: string; // ISO 8601 date string
  updatedAt: string; // ISO 8601 date string
}

export const STAGE_ORDER = [
  HiringStageType.SOURCING,
  HiringStageType.SCREENING,
  HiringStageType.ASSESSMENT,
  HiringStageType.INTERVIEW,
  HiringStageType.OFFER,
  HiringStageType.HIRING
];

export const NON_DELETABLE_STAGES = [
  HiringStageType.SOURCING,
  HiringStageType.HIRING
];

export const SINGLE_LEVEL_STAGES = [
  HiringStageType.SOURCING,
  HiringStageType.HIRING
];

// Each stage type can appear only once in a hiring flow
export const getAvailableStageTypes = (
  existingStages: HiringFlowStage[]
): HiringStageType[] =>
  STAGE_ORDER.filter(
    (stageType) => !existingStages.some((stage) => stage.stageType === stageType)
  );

export const getStageDisplayName = (stageType: HiringStageType): string => {
  return stageType
    .replace('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (l) => l.toUpperCase());
};

export const createDefaultStage = (
  stageType: HiringStageType,
  stageOrder = 0,
  name?: string
): HiringFlowStage => ({
  stageName: name ?? getStageDisplayName(stageType),
  stageOrder,
  stageType,
  ...(stageType === HiringStageType.SCREENING && {
    screeningStageOption: ScreeningStageOption.MANUAL
  }),
  ...(stageType === HiringStageType.INTERVIEW && {
    interviewStageOption: InterviewStageOption.TECHNICAL
  }),
  ...(stageType === HiringStageType.ASSESSMENT && {
    assessmentStageOption: AssessmentStageOption.TECHNICAL
  })
});

export const createDefaultLevel = (stageType: HiringStageType): HiringFlowLevel => {
  const stage = createDefaultStage(stageType);
  return {
    levelName: stage.stageName,
    levelDescription: '',
    levelType: 'Manual',
    levelStatus: 'Active',
    levelOrder: 0,
    screeningStageOption: stage.screeningStageOption,
    interviewStageOption: stage.interviewStageOption,
    assessmentStageOption: stage.assessmentStageOption
  };
};

export const getStageOptionLabel = (stage: HiringFlowStage): string | undefined => {
  if (stage.stageType === HiringStageType.SCREENING) return stage.screeningStageOption;
  if (stage.stageType === HiringStageType.INTERVIEW) return stage.interviewStageOption;
  if (stage.stageType === HiringStageType.ASSESSMENT) return stage.assessmentStageOption;
  return undefined;
};

export const stageConfigAsLevels = (stage: HiringFlowStage): HiringFlowLevel[] => {
  if (stage.hiringFlowLevel && stage.hiringFlowLevel.length > 0) {
    return stage.hiringFlowLevel;
  }
  return [{
    id: stage.id,
    stageId: stage.id,
    levelName: stage.stageName,
    levelDescription: '',
    levelType: 'Manual',
    levelStatus: 'Active',
    levelOrder: 0,
    screeningStageOption: stage.screeningStageOption,
    interviewStageOption: stage.interviewStageOption,
    assessmentStageOption: stage.assessmentStageOption,
  }];
};

export const hasAssessmentStage = (stages: { stageType: string }[] = []) =>
  stages.some((stage) => stage.stageType === 'ASSESSMENT');

export const autoProgressionStages = <T extends { stageType: string; stageOrder: number }>(
  stages: T[] = []
): T[] =>
  stages
    .filter((stage) =>
      ['SOURCING', 'SCREENING', 'ASSESSMENT', 'INTERVIEW'].includes(stage.stageType)
    )
    .sort((a, b) => a.stageOrder - b.stageOrder);

// Helper functions for descriptions
export const getScreeningDescription = (
  option: ScreeningStageOption
): string => {
  switch (option) {
    case ScreeningStageOption.MANUAL:
      return 'Manual review involves human recruiters evaluating applications, resumes, and initial candidate information to determine fit.';
    case ScreeningStageOption.AI_VERIFICATION:
      return 'AI verification automatically validates candidate credentials, qualifications, and basic requirements.';
    case ScreeningStageOption.AI_SCREENING:
      return 'AI screening uses intelligent algorithms to filter candidates based on qualifications, keywords, and requirements.';
    case ScreeningStageOption.AI_INTERVIEW:
      return 'AI interview conducts automated initial interviews to assess basic qualifications and responses.';
    default:
      return '';
  }
};

export const getInterviewDescription = (
  option: InterviewStageOption
): string => {
  switch (option) {
    case InterviewStageOption.TECHNICAL:
      return "Technical interviews focus on evaluating candidates' technical skills, problem-solving abilities, and domain expertise through coding challenges, system design, or technical discussions.";
    case InterviewStageOption.NONTECHNICAL:
      return 'Non-technical interviews assess soft skills, cultural fit, communication abilities, behavioral traits, and general suitability for the role and organization.';
    default:
      return '';
  }
};

export const getAssessmentDescription = (
  option: AssessmentStageOption
): string => {
  switch (option) {
    case AssessmentStageOption.TECHNICAL:
      return 'Technical assessments evaluate specific technical competencies through practical tests, coding challenges, or skill-based evaluations relevant to the job requirements.';
    case AssessmentStageOption.NONTECHNICAL:
      return 'Non-technical assessments focus on cognitive abilities, personality traits, communication skills, and behavioral patterns to determine overall job fit.';
    default:
      return '';
  }
};
