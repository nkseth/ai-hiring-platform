/**
 * Stage attempt service (flat hiring flow).
 * Attempts hang directly on StageProgress — no LevelProgress.
 */

/**
 * Create a LevelAttempt (stage attempt) for a stage progress row.
 * Reuses an existing IN_PROGRESS attempt on the same stage.
 */
export async function createLevelAttempt(prisma, {
  stageProgressId,
  candidateId,
  jobId,
  organizationId,
  attemptType,
  metadata = {},
  stageProgressDetails = {},
}) {
  if (!stageProgressId) {
    throw new Error('stageProgressId is required to create an attempt');
  }

  try {
    console.log(`Creating ${attemptType} attempt for candidate: ${candidateId}, stage progress: ${stageProgressId}`);

    const existingAttempt = await prisma.levelAttempt.findFirst({
      where: { stageProgressId, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
    });
    if (existingAttempt) {
      return existingAttempt;
    }

    const levelAttempt = await prisma.levelAttempt.create({
      data: {
        stageProgressId,
        status: 'IN_PROGRESS',
        startedAt: new Date(),
        summaryFeedback: `${attemptType} attempt initiated at ${new Date().toISOString()}`,
        metaData: {
          attemptType,
          candidateId,
          jobId,
          organizationId,
          stageProgressId,
          attemptStartedAt: new Date().toISOString(),
          stageProgressDetails,
          ...metadata,
        },
      },
    });

    console.log(`Successfully created ${attemptType} attempt: ${levelAttempt.id} for candidate: ${candidateId}`);
    return levelAttempt;
  } catch (error) {
    if (error.code === 'P2002') {
      return prisma.levelAttempt.findFirst({
        where: { stageProgressId, status: 'IN_PROGRESS' },
        orderBy: { startedAt: 'desc' },
      });
    }
    console.error(`Error creating ${attemptType} attempt:`, error);
    throw error;
  }
}

/** Alias for clarity in new call sites */
export const createStageAttempt = createLevelAttempt;

/**
 * Update LevelAttempt status and merge metadata (does not wipe prior keys).
 */
export async function updateLevelAttemptStatus(prisma, attemptId, status, metadata = {}) {
  try {
    console.log(`Updating attempt ${attemptId} status to: ${status}`);

    const current = await prisma.levelAttempt.findUnique({
      where: { id: attemptId },
      select: { metaData: true },
    });
    if (!current) {
      throw new Error(`LevelAttempt ${attemptId} not found`);
    }

    const { summaryFeedback, ...otherMetadata } = metadata;
    const mergedMeta = {
      ...(current.metaData && typeof current.metaData === 'object' ? current.metaData : {}),
      ...otherMetadata,
    };

    const updateData = {
      status,
      metaData: mergedMeta,
    };

    if (summaryFeedback) {
      updateData.summaryFeedback = summaryFeedback;
    }

    if (status === 'COMPLETED' || status === 'FAILED' || status === 'CANCELED') {
      updateData.completedAt = new Date();
      updateData.metaData = {
        ...mergedMeta,
        [`${status.toLowerCase()}At`]: new Date().toISOString(),
      };
    }

    const updatedAttempt = await prisma.levelAttempt.update({
      where: { id: attemptId },
      data: updateData,
    });

    console.log(`Successfully updated attempt ${attemptId} status to: ${status}`);
    return updatedAttempt;
  } catch (error) {
    console.error(`Error updating attempt ${attemptId} status:`, error);
    throw error;
  }
}

/**
 * Find StageProgress for a candidate + stage type (prefer IN_PROGRESS, then by stage order).
 */
export async function findStageProgressForStage(prisma, candidateId, stageType, status = 'IN_PROGRESS') {
  try {
    console.log(`Finding ${status} StageProgress for candidate: ${candidateId}, stage type: ${stageType}`);

    const stageProgress = await prisma.stageProgress.findFirst({
      where: {
        candidateProgress: {
          jobUserId: Number(candidateId),
        },
        stageType,
        status,
      },
      orderBy: {
        stage: { stageOrder: 'asc' },
      },
      select: {
        id: true,
        name: true,
        status: true,
        stageType: true,
        stageId: true,
        stage: {
          select: {
            id: true,
            stageName: true,
            stageType: true,
            stageOrder: true,
            screeningStageOption: true,
            interviewStageOption: true,
            assessmentStageOption: true,
          },
        },
        candidateProgress: {
          select: {
            id: true,
            jobUserId: true,
            status: true,
          },
        },
      },
    });

    return stageProgress;
  } catch (error) {
    console.error(`Error finding StageProgress for ${stageType}:`, error);
    throw error;
  }
}

export const findLevelProgressForStage = findStageProgressForStage;

/**
 * Create assessment/screening-style attempt by resolving the IN_PROGRESS stage of that type.
 */
export async function createAssessmentAttempt(prisma, {
  candidateId,
  jobId,
  organizationId,
  stageType,
  assessmentId,
  candidateEmail,
  assessmentDetails,
  endpoint,
  metadata = {},
}) {
  const stageProgress = await findStageProgressForStage(prisma, candidateId, stageType);

  if (!stageProgress) {
    throw new Error(`No IN_PROGRESS StageProgress found for ${stageType} stage for candidate ${candidateId}`);
  }

  return await createLevelAttempt(prisma, {
    stageProgressId: stageProgress.id,
    candidateId,
    jobId,
    organizationId,
    attemptType: stageType,
    metadata: {
      ...metadata,
      ...(assessmentId !== undefined && { assessmentId }),
      ...(candidateEmail !== undefined && { candidateEmail }),
      ...(assessmentDetails !== undefined && { assessmentDetails }),
      ...(endpoint !== undefined && { endpoint }),
    },
    stageProgressDetails: {
      stageProgressId: stageProgress.id,
      stageName: stageProgress.stage?.stageName || stageProgress.name,
      stageType: stageProgress.stageType,
      stageOrder: stageProgress.stage?.stageOrder,
    },
  });
}

export async function completeAttemptWithSuccess(prisma, attemptId, successData, customSummary = null) {
  const defaultSummary = `Assessment attempt completed successfully. Candidate has been successfully registered for the assessment.`;
  const summaryFeedback = customSummary || defaultSummary;

  return await updateLevelAttemptStatus(prisma, attemptId, 'COMPLETED', {
    successData,
    codexResponse: successData,
    summaryFeedback,
  });
}

export async function updateAttemptCreation(prisma, attemptId, successData, customSummary = null) {
  const defaultSummary = `Attempt Successfully Created.`;
  const summaryFeedback = customSummary || defaultSummary;

  return await updateLevelAttemptStatus(prisma, attemptId, 'IN_PROGRESS', {
    successData,
    codexResponse: successData,
    summaryFeedback,
  });
}

export async function completeAttemptWithFailure(prisma, attemptId, error, customSummary = null) {
  const errorMessage = typeof error === 'string' ? error : error.message;
  const errorStack = typeof error === 'object' ? error.stack : null;

  const defaultSummary = `Assessment attempt failed. Error: ${errorMessage}`;
  const summaryFeedback = customSummary || defaultSummary;

  return await updateLevelAttemptStatus(prisma, attemptId, 'FAILED', {
    error: errorMessage,
    errorStack,
    summaryFeedback,
  });
}
