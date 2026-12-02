/**
 * Bulk Action Handlers - Registry
 * Each handler: async (candidate, config, bulkAction, context) => result
 * context = { prisma, fastify }
 */

export { handleAdvanceStage } from './advanceStage.js';
export { handleSendNotification } from './sendNotification.js';
export { handleScheduleScreeningCall } from './scheduleScreeningCall.js';
export { handleCancelScreeningCall } from './cancelScreeningCall.js';
export { handleRescheduleScreeningCall } from './rescheduleScreeningCall.js';
export { handleScheduleInterview } from './scheduleInterview.js';
export { handleAddToAssessment } from './addToAssessment.js';

export { handleArchiveCandidates } from './archiveCandidates.js';

import { handleAdvanceStage } from './advanceStage.js';
import { handleSendNotification } from './sendNotification.js';
import { handleScheduleScreeningCall } from './scheduleScreeningCall.js';
import { handleCancelScreeningCall } from './cancelScreeningCall.js';
import { handleRescheduleScreeningCall } from './rescheduleScreeningCall.js';
import { handleScheduleInterview } from './scheduleInterview.js';
import { handleAddToAssessment } from './addToAssessment.js';
import { handleArchiveCandidates } from './archiveCandidates.js';

/**
 * Action handler map — used by the worker to dispatch processing
 */
export const actionHandlers = {
  ADVANCE_STAGE: handleAdvanceStage,
  SEND_NOTIFICATION: handleSendNotification,
  SCHEDULE_SCREENING_CALL: handleScheduleScreeningCall,
  CANCEL_SCREENING_CALL: handleCancelScreeningCall,
  RESCHEDULE_SCREENING_CALL: handleRescheduleScreeningCall,
  SCHEDULE_INTERVIEW: handleScheduleInterview,
  ADD_TO_ASSESSMENT: handleAddToAssessment,

  ARCHIVE_CANDIDATES: handleArchiveCandidates,
};
