import fp from "fastify-plugin";
import { google } from "googleapis";
import { refreshAzureAccessToken } from "../services/interview/azureInterview/tokenService.js";

async function checkOAuthProvider(fastify, options) {

  fastify.decorate("checkOAuthProvider", function (provider) {
    return async function (request, reply) {
      // If response has already been sent by a previous middleware, skip
      if (reply.sent) {
        return;
      }

      try {
        if (!request.user || !request.user.id) {
          if (!reply.sent) {
            return reply.status(401).send({ error: "Authentication required" });
          }
          return;
        }

        let account = await fastify.prisma.oauthAccount.findFirst({
          where: {
            userId: request.user.id,
            provider,
          },
        });

        if (!account) {
          return reply
            .status(403)
            .send({ error: `No ${provider} account linked` });
        }

        let accessToken = account.accessToken;
        let refreshToken = account.refreshToken;
        let tokenExpiresAt = account.tokenExpiresAt;

        const now = new Date();

        // If expired → try refresh based on provider
        if (tokenExpiresAt && tokenExpiresAt <= now) {
          if (!refreshToken) {
            return reply
              .status(401)
              .send({
                error:
                  `${provider} token expired and no refresh token available. Please reconnect your ${provider} account.`,
              });
          }

          if (provider === 'google') {
            // Google token refresh via googleapis SDK
            try {
              const oauth2Client = new google.auth.OAuth2(
                process.env.GOOGLE_CLIENT_ID,
                process.env.GOOGLE_CLIENT_SECRET,
                process.env.GOOGLE_REDIRECT_URL
              );

              oauth2Client.setCredentials({ refresh_token: refreshToken });

              const { credentials } = await oauth2Client.refreshAccessToken();

              // Update DB with new tokens
              await fastify.prisma.oauthAccount.update({
                where: { id: account.id },
                data: {
                  accessToken: credentials.access_token,
                  tokenExpiresAt: credentials.expiry_date
                    ? new Date(credentials.expiry_date)
                    : null,
                  refreshToken: credentials.refresh_token || refreshToken,
                  updatedAt: new Date(),
                },
              });

              accessToken = credentials.access_token;
              refreshToken = credentials.refresh_token || refreshToken;
              tokenExpiresAt = credentials.expiry_date
                ? new Date(credentials.expiry_date)
                : null;

              // Re-fetch the account so request.oauthAccount has fresh tokens
              account = await fastify.prisma.oauthAccount.findFirst({
                where: { id: account.id },
              });
            } catch (refreshError) {
              fastify.log.error(refreshError, `Failed to refresh ${provider} token`);
              return reply
                .status(401)
                .send({
                  error: `${provider} token expired and refresh failed. Please reconnect your ${provider} account.`,
                });
            }
          } else if (provider === 'azure' || provider === 'microsoft') {
            // Azure/Microsoft token refresh
            try {
              accessToken = await refreshAzureAccessToken(fastify.prisma, account);
              // Re-fetch account to get updated tokens
              const updatedAccount = await fastify.prisma.oauthAccount.findFirst({
                where: { id: account.id },
              });
              if (updatedAccount) {
                refreshToken = updatedAccount.refreshToken;
                tokenExpiresAt = updatedAccount.tokenExpiresAt;
                account = updatedAccount; // Use fresh account object
              }
            } catch (refreshError) {
              fastify.log.error(refreshError, `Failed to refresh ${provider} token`);
              return reply
                .status(401)
                .send({
                  error: `${provider} token expired and refresh failed. Please reconnect your ${provider} account.`,
                });
            }
          } else {
            return reply
              .status(401)
              .send({
                error: `${provider} token expired. Please reconnect your ${provider} account.`,
              });
          }
        }

        // Attach updated tokens to request
        request.oauthProvider = provider;
        request.oauthToken = accessToken;
        request.oauthRefreshToken = refreshToken;
        request.oauthAccount = account;

        return;
      } catch (error) {
        fastify.log.error(error, "Failed to verify OAuth provider account");
        if (!reply.sent) {
          return reply
            .status(500)
            .send({ error: "Failed to verify OAuth provider account" });
        }
      }
    };
  });
}

export default fp(checkOAuthProvider);
