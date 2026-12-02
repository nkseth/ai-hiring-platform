/**
 * Claim the single open AnalysisQueue slot allowed by the partial unique
 * index one_open_analysis_per_candidate_type (PENDING/PROCESSING per
 * candidateId+type). Call initiation already inserts that row; webhooks must
 * reuse it instead of creating a second open row.
 *
 * @param {object} prisma
 * @param {{ type: string, candidateId: number, data: object }} opts
 *   `data` is the AnalysisQueue create/update payload without `type`.
 */
export async function upsertOpenAnalysisQueue(prisma, { type, candidateId, data }) {
    const openWhere = {
        candidateId: Number(candidateId),
        type,
        status: { in: ['PENDING', 'PROCESSING'] }
    };

    const existing = await prisma.analysisQueue.findFirst({
        where: openWhere,
        select: { id: true }
    });

    if (existing) {
        return prisma.analysisQueue.update({
            where: { id: existing.id },
            data
        });
    }

    try {
        return await prisma.analysisQueue.create({
            data: { ...data, type }
        });
    } catch (err) {
        if (err.code !== 'P2002') throw err;

        const raced = await prisma.analysisQueue.findFirst({
            where: openWhere,
            select: { id: true }
        });
        if (!raced) throw err;

        console.log(`[ANALYSIS QUEUE] Unique conflict on (${candidateId}, ${type}) — reusing open row ${raced.id}`);
        return prisma.analysisQueue.update({
            where: { id: raced.id },
            data
        });
    }
}

export function analysisAlreadyQueued(entry) {
    if (!entry) return false;
    if (entry.status === 'PROCESSING' || entry.status === 'COMPLETED') return true;
    const result = entry.result && typeof entry.result === 'object' ? entry.result : {};
    return Boolean(result.outcome);
}
