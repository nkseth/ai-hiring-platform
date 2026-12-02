/**
 * Fetch the questionnaire questions a recruiter linked to a job and render them
 * as a plain numbered list for the screening call agent.
 *
 * The screening agent only ever sees the job through the {{job_info}} dynamic
 * variable, so linked questions have to ride along inside that text — there is
 * no separate {{screening_questions}} slot, and adding one would break every
 * other call path that doesn't set it (ElevenLabs fails a call when a prompt
 * {{variable}} is missing).
 *
 * Returns '' when the job has no active linked questions.
 */
export async function getJobScreeningQuestionsText(prisma, jobId) {
  if (!jobId) return '';

  const links = await prisma.jobQuestionnaireLink.findMany({
    where: {
      jobId: Number(jobId),
      isActive: true,
      questionnaire: { isActive: true },
    },
    include: { questionnaire: true },
    orderBy: { order: 'asc' },
  });

  if (links.length === 0) return '';

  return links
    .map((link, i) => {
      const q = link.questionnaire;
      const opts =
        Array.isArray(q.options) && q.options.length > 0
          ? ` (options: ${q.options.join(', ')})`
          : '';
      const optional = link.isRequired ? '' : ' [optional]';
      return `${i + 1}. ${q.question}${opts}${optional}`;
    })
    .join('\n');
}
