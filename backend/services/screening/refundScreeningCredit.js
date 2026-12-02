/**
 * Refund the screening credit at most once per attempt (guarded by a flag in attempt.metaData),
 * so the never-connected refund and the final-failure refund can't both fire.
 * `refund` is injectable for tests; it defaults to creditManager.refundCredits (lazy-loaded
 * because that module opens the Prisma client on import).
 */
export async function refundScreeningCreditOnce(prisma, { attemptId, organizationId, creditTransactionId, reason, jobId }, refund) {
    if (!creditTransactionId || !organizationId) return false;
    const attempt = await prisma.levelAttempt.findUnique({ where: { id: attemptId }, select: { metaData: true } });
    if (attempt?.metaData?.creditRefunded) return false;
    refund ??= (await import('../utils/creditManager.js')).refundCredits;
    await refund(organizationId, 'SCREENING', creditTransactionId, reason, jobId, prisma);
    await prisma.levelAttempt.update({
        where: { id: attemptId },
        data: { metaData: { ...(attempt?.metaData || {}), creditRefunded: true } }
    });
    return true;
}
