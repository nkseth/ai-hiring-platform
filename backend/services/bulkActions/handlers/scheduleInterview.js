/**
 * Handler: SCHEDULE_INTERVIEW
 * Creates interview records for candidates using existing interview logic.
 * Tracks slot usage via _slotIndex on bulkAction to distribute candidates across available slots.
 */

export async function handleScheduleInterview(candidate, config, bulkAction, context) {
  const { prisma } = context;
  const { interviewType = 'NONTECHNICAL', duration = 60, slots = [], participantEmails = [] } = config;

  if (!slots || slots.length === 0) {
    throw new Error('At least one interview time slot is required');
  }

  // Distribute candidates across available slots round-robin
  if (bulkAction._slotIndex === undefined) {
    bulkAction._slotIndex = 0;
  }
  const slot = slots[bulkAction._slotIndex % slots.length];
  bulkAction._slotIndex++;

  // Create the interview record
  const interview = await prisma.interview.create({
    data: {
      jobId: bulkAction.jobId,
      jobUserId: candidate.id,  // Link to candidate
      interviewDate: new Date(slot.startTime),
      interviewStartTime: new Date(slot.startTime),
      interviewEndTime: new Date(slot.endTime),
      interviewDuration: duration,
      interviewType: interviewType.toUpperCase(),
      status: 'SCHEDULED',
      interviewTitle: `Bulk Interview - ${candidate.name || candidate.email}`,
      participants: {
        create: [
          // Add candidate as participant
          {
            email: candidate.email,
            role: 'CANDIDATE',
            status: 'PENDING',
          },
          // Add interviewers
          ...participantEmails.map((email) => ({
            email,
            role: 'INTERVIEWER',
            status: 'PENDING',
          })),
        ],
      },
    },
  });

  return { interviewId: interview.id, status: 'SCHEDULED' };
}
