/**
 * Default Currency Service
 * Resolves the default (USD) currency used when an organization is provisioned
 * without an admin explicitly picking one. Guarantees a non-null currencyId:
 * the USD rate row is created (and reactivated) on demand when missing.
 */

export const DEFAULT_CURRENCY = "USD";
const DEFAULT_CURRENCY_RATE = 1;

/**
 * Get the USD currencyId, creating or reactivating the rate row if needed.
 * @param {import('@prisma/client').PrismaClient} prisma - Prisma client or transaction client
 * @returns {Promise<number>} currencyId of the active USD rate
 */
export async function getOrCreateDefaultCurrencyId(prisma) {
  const existing = await prisma.currencyRates.findUnique({
    where: { currency: DEFAULT_CURRENCY },
    select: { currencyId: true, isActive: true },
  });

  if (existing) {
    if (!existing.isActive) {
      await prisma.currencyRates.update({
        where: { currencyId: existing.currencyId },
        data: { isActive: true },
      });
    }
    return existing.currencyId;
  }

  try {
    const created = await prisma.currencyRates.create({
      data: {
        currency: DEFAULT_CURRENCY,
        defaultRate: DEFAULT_CURRENCY_RATE,
        isActive: true,
      },
      select: { currencyId: true },
    });
    return created.currencyId;
  } catch (error) {
    // P2002 = unique constraint. Either another request created USD concurrently,
    // or a different currency already occupies the base rate.
    if (error.code === "P2002") {
      const usd = await prisma.currencyRates.findUnique({
        where: { currency: DEFAULT_CURRENCY },
        select: { currencyId: true },
      });
      if (usd) {
        return usd.currencyId;
      }
      throw new Error(
        `Cannot create the default ${DEFAULT_CURRENCY} currency rate: another currency already uses the base rate ${DEFAULT_CURRENCY_RATE}. Fix the currency_rates seed data.`
      );
    }
    throw error;
  }
}

export default { DEFAULT_CURRENCY, getOrCreateDefaultCurrencyId };
