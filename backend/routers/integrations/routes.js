import azureRoutes from "./azure-integration.js";
import googleRoutes from "./google-integration.js";

async function integrationRoutes(fastify, options) {
  await googleRoutes(fastify);
  await azureRoutes(fastify);

  // Get integration status for all OAuth accounts
  fastify.get("/status", {
    preValidation: [fastify.authenticate],
    errorHandler: (error, request, reply) => {
      // Custom error handler to prevent double responses
      if (reply.sent || reply.raw.headersSent) {
        console.error('[INTEGRATIONS-STATUS-ERROR-HANDLER] Response already sent, ignoring error:', error.message);
        return;
      }
      console.error('[INTEGRATIONS-STATUS-ERROR-HANDLER]', error);
      return reply.status(500).send({
        success: false,
        error: "Failed to get integration status"
      });
    }
  }, async (request, reply) => {
    try {
      // Prevent double responses
      if (reply.sent || reply.raw.headersSent) {
        return;
      }

      const userId = request.user.id;

      // Get all OAuth accounts for the user
      const oauthAccounts = await fastify.prisma.oauthAccount.findMany({
        where: {
          userId: userId,
        },
        select: {
          id: true,
          provider: true,
          email: true,
          tokenExpiresAt: true,
          scope: true,
          createdAt: true,
          updatedAt: true,
          profileData: true,
        },
      });

      // Process each account to determine status
      const integrations = oauthAccounts.map(account => {
        const now = new Date();
        const isExpired = account.tokenExpiresAt && account.tokenExpiresAt < now;
        
        return {
          id: account.id,
          provider: account.provider,
          email: account.email,
          status: isExpired ? 'expired' : 'active',
          connectedAt: account.createdAt,
          lastUpdated: account.updatedAt,
          expiresAt: account.tokenExpiresAt,
          scopes: account.scope ? account.scope.split(' ') : [],
          profileInfo: {
            name: account.profileData?.name || null,
            picture: account.profileData?.picture || null,
          }
        };
      });

      // Create summary of available integrations (mutual exclusivity policy)
      const hasAnyConnection = integrations.length > 0;
      const connectedProvider = hasAnyConnection ? integrations[0].provider : null;
      
      const availableIntegrations = [
        {
          provider: 'google',
          name: 'Google',
          description: 'Connect Google Calendar, Drive, and Gmail',
          scopes: ['calendar', 'drive', 'email', 'profile'],
          connected: integrations.some(int => int.provider === 'google'),
          available: !hasAnyConnection || connectedProvider === 'google',
          blockedBy: hasAnyConnection && connectedProvider !== 'google' ? connectedProvider : null,
        },
        {
          provider: 'azure',
          name: 'Microsoft',
          description: 'Connect Outlook, OneDrive, and Teams',
          scopes: ['calendar', 'files', 'email', 'teams'],
          connected: integrations.some(int => int.provider === 'azure'),
          available: !hasAnyConnection || connectedProvider === 'azure',
          blockedBy: hasAnyConnection && connectedProvider !== 'azure' ? connectedProvider : null,
        },
      ];

      const response = {
        success: true,
        data: {
          connectedIntegrations: integrations,
          availableIntegrations: availableIntegrations,
          policy: {
            mutualExclusivity: true,
            description: "Only one OAuth provider can be connected at a time. To switch providers, disconnect the current one first.",
            maxConnections: 1,
          },
          summary: {
            totalConnected: integrations.length,
            activeConnections: integrations.filter(int => int.status === 'active').length,
            expiredConnections: integrations.filter(int => int.status === 'expired').length,
            lastActivity: integrations.length > 0 
              ? Math.max(...integrations.map(int => new Date(int.lastUpdated).getTime()))
              : null,
            canConnectNew: integrations.length === 0,
            connectedProvider: hasAnyConnection ? connectedProvider : null,
          }
        }
      };

      return reply.send(response);
    } catch (error) {
      console.error("[INTEGRATIONS-STATUS-ERROR]", error);
      if (!reply.sent && !reply.raw.headersSent) {
        return reply.status(500).send({
          success: false,
          error: "Failed to get integration status"
        });
      }
    }
  });

  // Get detailed status for a specific integration
  fastify.get("/status/:provider", {
    preValidation: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const userId = request.user.id;
      const { provider } = request.params;

      // Validate provider
      const validProviders = ['google', 'azure', 'github', 'slack'];
      if (!validProviders.includes(provider)) {
        return reply.status(400).send({
          success: false,
          error: `Invalid provider. Supported providers: ${validProviders.join(', ')}`
        });
      }

      // Get OAuth account for specific provider
      const oauthAccount = await fastify.prisma.oauthAccount.findFirst({
        where: {
          userId: userId,
          provider: provider,
        },
        select: {
          id: true,
          provider: true,
          providerUserId: true,
          email: true,
          tokenExpiresAt: true,
          scope: true,
          createdAt: true,
          updatedAt: true,
          profileData: true,
        },
      });

      if (!oauthAccount) {
        return reply.status(404).send({
          success: false,
          error: `No ${provider} integration found for this user`,
          connected: false
        });
      }

      // Determine token status
      const now = new Date();
      const isExpired = oauthAccount.tokenExpiresAt && oauthAccount.tokenExpiresAt < now;
      const timeUntilExpiry = oauthAccount.tokenExpiresAt 
        ? Math.max(0, Math.floor((oauthAccount.tokenExpiresAt - now) / (1000 * 60 * 60))) 
        : null;

      const response = {
        success: true,
        data: {
          id: oauthAccount.id,
          provider: oauthAccount.provider,
          providerUserId: oauthAccount.providerUserId,
          email: oauthAccount.email,
          status: isExpired ? 'expired' : 'active',
          tokenStatus: {
            isExpired: isExpired,
            expiresAt: oauthAccount.tokenExpiresAt,
            hoursUntilExpiry: timeUntilExpiry,
          },
          permissions: {
            scopes: oauthAccount.scope ? oauthAccount.scope.split(' ') : [],
            scopeCount: oauthAccount.scope ? oauthAccount.scope.split(' ').length : 0,
          },
          profile: {
            name: oauthAccount.profileData?.name || null,
            email: oauthAccount.profileData?.email || null,
            picture: oauthAccount.profileData?.picture || null,
            locale: oauthAccount.profileData?.locale || null,
          },
          timestamps: {
            connectedAt: oauthAccount.createdAt,
            lastUpdated: oauthAccount.updatedAt,
          },
          connected: true
        }
      };

      reply.send(response);
    } catch (error) {
      console.error(`Error getting ${request.params.provider} integration status:`, error);
      reply.status(500).send({
        success: false,
        error: `Failed to get ${request.params.provider} integration status`
      });
    }
  });

  // Disconnect OAuth integration by provider
  fastify.delete("/disconnect/:provider", {
    preValidation: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const userId = request.user.id;
      const { provider } = request.params;

      // Validate provider
      const validProviders = ['google', 'azure'];
      if (!validProviders.includes(provider)) {
        return reply.status(400).send({
          success: false,
          error: `Invalid provider. Supported providers: ${validProviders.join(', ')}`
        });
      }

      // Delete OAuth account from database for specific provider
      const deletedAccount = await fastify.prisma.oauthAccount.deleteMany({
        where: {
          userId: userId,
          provider: provider,
        },
      });

      if (deletedAccount.count === 0) {
        return reply.status(404).send({
          success: false,
          error: `${provider.charAt(0).toUpperCase() + provider.slice(1)} account not found or already disconnected`
        });
      }

      console.log(`${provider.charAt(0).toUpperCase() + provider.slice(1)} OAuth account disconnected for user:`, userId);

      reply.send({
        success: true,
        message: `${provider.charAt(0).toUpperCase() + provider.slice(1)} account disconnected successfully`,
        provider: provider,
        disconnectedAccounts: deletedAccount.count,
        policy: {
          canConnectOther: true,
          message: "You can now connect a different OAuth provider if needed."
        }
      });
    } catch (error) {
      console.error(`Error disconnecting ${request.params.provider} OAuth:`, error);
      reply.status(500).send({
        success: false,
        error: `Failed to disconnect ${request.params.provider} account`
      });
    }
  });


}

export default integrationRoutes;
