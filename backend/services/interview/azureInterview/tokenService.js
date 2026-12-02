/**
 * Azure Token Service
 * Handles Azure OAuth token refresh and management
 */

// In-memory lock map to prevent concurrent token refresh race conditions.
// Key: `azure_refresh_${userId}`, Value: Promise of the in-flight refresh.
const refreshLocks = new Map();

/**
 * Check if error is authentication related
 * @param {Error} error - Error object
 * @returns {Boolean}
 */
export function isAuthError(error) {
  const msg = (error && (error.message || error.toString())) || "";
  return /TOKEN_EXPIRED|TEAMS_TOKEN_EXPIRED|CALENDAR_TOKEN_EXPIRED|Authentication(Error)?|invalid_token|invalid_grant|expired|Unauthoriz|bearer|authenticat(e|ing)/i.test(msg);
}

/**
 * Refresh Azure access token
 * @param {PrismaClient} prisma - Database client
 * @param {Object} oauthAccount - OAuth account
 * @returns {Promise<String>} - New access token
 */
export async function refreshAzureAccessToken(prisma, oauthAccount) {
  const tenantId = process.env.AZURE_TENANT_ID || "common";
  const tokenURL = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;

  if (!oauthAccount.refreshToken) {
    throw new Error('No refresh token available for Azure account');
  }

  if (!process.env.AZURE_CLIENT_ID || !process.env.AZURE_CLIENT_SECRET) {
    throw new Error('Azure OAuth credentials not configured: AZURE_CLIENT_ID and AZURE_CLIENT_SECRET are required');
  }

  try {
    const response = await fetch(tokenURL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: process.env.AZURE_CLIENT_ID,
        client_secret: process.env.AZURE_CLIENT_SECRET,
        refresh_token: oauthAccount.refreshToken,
        scope: 'openid profile email offline_access User.Read Calendars.ReadWrite OnlineMeetings.ReadWrite',
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[AZURE TOKEN] Refresh failed:', response.status, errorData);
      throw new Error(`Token refresh failed: ${response.status} - ${errorData.error_description || response.statusText}`);
    }

    const tokens = await response.json();

    // Update the account in database
    const updatedAccount = await prisma.oauthAccount.update({
      where: { id: oauthAccount.id },
      data: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || oauthAccount.refreshToken,
        tokenExpiresAt: tokens.expires_in 
          ? new Date(Date.now() + tokens.expires_in * 1000)
          : null,
        scope: tokens.scope || oauthAccount.scope,
        updatedAt: new Date(),
      },
    });

    console.log('[AZURE TOKEN] Token refreshed successfully');
    return updatedAccount.accessToken;
  } catch (error) {
    console.error('[AZURE TOKEN] Error refreshing token:', error);
    throw error;
  }
}

/**
 * Get fresh Azure access token (refresh if needed)
 * @param {PrismaClient} prisma - Database client
 * @param {Number} userId - User ID
 * @returns {Promise<String>} - Access token
 */
export async function getFreshAzureAccessToken(prisma, userId) {
  const azureAccount = await prisma.oauthAccount.findFirst({
    where: {
      userId: userId,
      provider: 'azure',
    },
  });

  if (!azureAccount) {
    throw new Error('No Azure account found');
  }

  // Check if token is expired or will expire soon (within 5 minutes)
  const now = new Date();
  const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);
  
  if (!azureAccount.tokenExpiresAt || azureAccount.tokenExpiresAt <= fiveMinutesFromNow) {
    console.log('[AZURE TOKEN] Token expired or expiring soon, refreshing...');

    const lockKey = `azure_refresh_${userId}`;

    // If another request is already refreshing, wait for it instead of double-refreshing
    if (refreshLocks.has(lockKey)) {
      console.log('[AZURE TOKEN] Waiting for in-flight refresh...');
      await refreshLocks.get(lockKey);
      // Re-read from DB — the other request already updated the token
      const updated = await prisma.oauthAccount.findFirst({
        where: { userId, provider: 'azure' },
      });
      return updated.accessToken;
    }

    // Set lock — store the refresh promise so concurrent callers can await it
    const refreshPromise = refreshAzureAccessToken(prisma, azureAccount)
      .finally(() => refreshLocks.delete(lockKey));

    refreshLocks.set(lockKey, refreshPromise);
    return await refreshPromise;
  }

  return azureAccount.accessToken;
}

/**
 * Get Azure account for user
 * @param {PrismaClient} prisma - Database client
 * @param {Number} userId - User ID
 * @returns {Promise<Object>} - Azure OAuth account
 */
export async function getAzureAccount(prisma, userId) {
  const azureAccount = await prisma.oauthAccount.findFirst({
    where: {
      userId: userId,
      provider: 'azure',
    },
  });

  if (!azureAccount) {
    throw Object.assign(
      new Error('No Azure account linked. Please connect your Azure account first.'),
      { statusCode: 403, needsConnection: true, provider: 'azure' }
    );
  }

  return azureAccount;
}
