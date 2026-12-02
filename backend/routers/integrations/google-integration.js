import { google } from "googleapis";
import crypto from 'node:crypto';
import { getRedisClient } from '../../services/database/redisService.js';

// Security: HTML/JS escape helpers to prevent XSS in OAuth callback pages
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJs(str) {
  if (!str) return '';
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/</g, '\\x3c')
    .replace(/>/g, '\\x3e')
    .replace(/\n/g, '\\n');
}

export default async function googleRoutes(fastify) {
  const FRONTEND_ORIGIN = process.env.FRONTEND_URL || 'https://hireflow.example.com';
  // Initiate Google OAuth flow - Pass token as query param
  fastify.get("/auth/google/initiate", async (request, reply) => {
    const { token } = request.query;

    if (!token) {
      return reply.status(400).send({ error: "Token required" });
    }

    try {
      // Verify JWT token to get user info
      const decoded = await fastify.jwt.verify(token);
      if (!decoded || !decoded.id) {
        return reply.status(401).send({ error: "Invalid token" });
      }

      // Check for existing OAuth connections (mutual exclusivity)
      const existingConnections = await fastify.prisma.oauthAccount.findMany({
        where: {
          userId: decoded.id,
        },
        select: {
          provider: true,
          email: true,
        },
      });

      // If user has any existing OAuth connection, prevent new connections
      if (existingConnections.length > 0) {
        const existingProvider = existingConnections[0];
        return reply.status(409).send({
          error: "Another OAuth account is already connected",
          message: `You already have a ${existingProvider.provider} account (${existingProvider.email}) connected. Please disconnect it first before connecting a Google account.`,
          existingConnection: {
            provider: existingProvider.provider,
            email: existingProvider.email,
          },
          requiresDisconnection: true
        });
      }

      // Create OAuth client
      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        process.env.GOOGLE_REDIRECT_URL
      );

      const scopes = [
        "https://www.googleapis.com/auth/userinfo.profile",
        "https://www.googleapis.com/auth/userinfo.email",
        "https://www.googleapis.com/auth/calendar",
        "https://www.googleapis.com/auth/calendar.events",
      ];

      // Generate opaque state token — do NOT embed the JWT in the URL
      const stateToken = crypto.randomBytes(32).toString('hex');
      const redis = getRedisClient();
      await redis.set(
        `oauth:state:${stateToken}`,
        JSON.stringify({ userId: decoded.id }),
        'EX', 600 // 10 minute TTL
      );

      const url = oauth2Client.generateAuthUrl({
        access_type: "offline",
        scope: scopes,
        state: stateToken,
        prompt: "consent",
      });

      reply.redirect(url);
    } catch (error) {
      console.error("Error initiating OAuth:", error);
      reply.status(500).send({ error: "Failed to initiate OAuth" });
    }
  });

  // Handle Google OAuth callback
  fastify.get("/auth/google/callback", async (request, reply) => {
    const { code, state } = request.query;

     if (!code) {
      // Return HTML that closes the window and sends error message to parent
      return reply.type('text/html').send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>OAuth Callback</title>
        </head>
        <body>
          <script>
            window.opener?.postMessage({
              type: 'oauth_callback',
              success: false,
              error: 'Authorization code not received'
            }, '${FRONTEND_ORIGIN}');
            window.close();
          </script>
        </body>
        </html>
      `);
    }

    try {
      // Retrieve and consume the opaque state token (one-time use)
      const redis = getRedisClient();
      const stateJson = await redis.get(`oauth:state:${state}`);
      if (!stateJson) {
        return reply.type('text/html').send(`
          <!DOCTYPE html>
          <html>
          <head><title>OAuth Callback</title></head>
          <body>
            <script>
              window.opener?.postMessage({
                type: 'oauth_callback', success: false,
                error: 'Invalid or expired state parameter'
              }, '${FRONTEND_ORIGIN}');
              window.close();
            </script>
          </body>
          </html>
        `);
      }
      await redis.del(`oauth:state:${state}`);
      const { userId } = JSON.parse(stateJson);

       if (!userId) {
        // Return HTML that closes the window and sends error message to parent
        return reply.type('text/html').send(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>OAuth Callback</title>
          </head>
          <body>
            <script>
              window.opener?.postMessage({
                type: 'oauth_callback',
                success: false,
                error: 'Invalid state parameter'
              }, '${FRONTEND_ORIGIN}');
              window.close();
            </script>
          </body>
          </html>
        `);
      }

      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        process.env.GOOGLE_REDIRECT_URL
      );

      // Exchange code for tokens
      const { tokens } = await oauth2Client.getToken(code);
      oauth2Client.setCredentials(tokens);

      // Get user profile from Google
      const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
      const { data: profile } = await oauth2.userinfo.get();

      // Store OAuth account in database
      await fastify.prisma.oauthAccount.upsert({
        where: {
          provider_providerUserId: {
            provider: "google",
            providerUserId: profile.id,
          },
        },
        update: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token || undefined,
          tokenExpiresAt: tokens.expiry_date
            ? new Date(tokens.expiry_date)
            : null,
          scope: tokens.scope,
          email: profile.email,
          profileData: profile,
          updatedAt: new Date(),
        },
        create: {
          userId: userId,
          provider: "google",
          providerUserId: profile.id,
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token || null,
          tokenExpiresAt: tokens.expiry_date
            ? new Date(tokens.expiry_date)
            : null,
          scope: tokens.scope,
          email: profile.email,
          profileData: profile,
        },
      });

      console.log("Google OAuth account saved successfully for user:", userId);

      // Show success message and close tab - consistent with Azure
      reply.type('text/html').send(`
        <html>
          <head>
            <title>Google OAuth Success</title>
            <style>
              body { font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background-color: #f5f5f5; }
              .success-container { background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); text-align: center; max-width: 400px; }
              .success-icon { color: #4285f4; font-size: 48px; margin-bottom: 20px; }
              .success-title { color: #333; margin-bottom: 10px; }
              .success-message { color: #666; margin-bottom: 20px; line-height: 1.5; }
              .account-info { background: #f8f9fa; padding: 15px; border-radius: 4px; margin: 15px 0; font-size: 14px; }
              .close-button { background-color: #4285f4; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; font-size: 16px; }
              .close-button:hover { background-color: #3367d6; }
            </style>
          </head>
          <body>
            <div class="success-container">
              <div class="success-icon">✓</div>
              <h2 class="success-title">Google Account Connected!</h2>
              <p class="success-message">
                Your Google account has been successfully connected.
              </p>
              <div class="account-info">
                <strong>Account:</strong> ${escapeHtml(profile.email)}<br>
                <strong>Name:</strong> ${escapeHtml(profile.name || profile.email)}
              </div>
              <p class="success-message">
                You can now close this tab and return to the application.
              </p>
              <button class="close-button" onclick="closeTab()">Close Tab</button>
            </div>
            <script>
              function closeTab() {
                if (window.opener) {
                  window.opener.postMessage({ 
                    type: 'OAUTH_SUCCESS', 
                    provider: 'google',
                    data: {
                      email: '${escapeJs(profile.email)}',
                      name: '${escapeJs(profile.name || profile.email)}',
                      picture: '${escapeJs(profile.picture || '')}',
                      accountType: 'personal'
                    }
                  }, '${escapeJs(FRONTEND_ORIGIN)}');
                  window.close();
                } else {
                  if (window.history.length > 1) {
                    window.history.back();
                  } else {
                    window.close();
                  }
                }
              }
              setTimeout(closeTab, 5000);
            </script>
          </body>
        </html>
      `);
    } catch (error) {
      console.error("Error in Google OAuth callback:", error);
      
      // Show error message and close tab
      reply.type('text/html').send(`
        <html>
          <head>
            <title>Google OAuth Error</title>
            <style>
              body { font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background-color: #f5f5f5; }
              .error-container { background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); text-align: center; max-width: 400px; }
              .error-icon { color: #f44336; font-size: 48px; margin-bottom: 20px; }
              .error-title { color: #333; margin-bottom: 10px; }
              .error-message { color: #666; margin-bottom: 20px; }
              .close-button { background-color: #f44336; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; font-size: 16px; }
              .close-button:hover { background-color: #da190b; }
            </style>
          </head>
          <body>
            <div class="error-container">
              <div class="error-icon">✗</div>
              <h2 class="error-title">Connection Failed</h2>
              <p class="error-message">
                Sorry, we couldn't connect your Google account. Please try again.<br><br>
                You can close this tab and return to the application.
              </p>
              <button class="close-button" onclick="closeTab()">Close Tab</button>
            </div>
            <script>
              function closeTab() {
                if (window.opener) {
                  window.opener.postMessage({ 
                    type: 'OAUTH_ERROR', 
                    error: 'Failed to complete OAuth process' 
                  }, '${escapeJs(FRONTEND_ORIGIN)}');
                  window.close();
                } else {
                  if (window.history.length > 1) {
                    window.history.back();
                  } else {
                    window.close();
                  }
                }
              }
              setTimeout(closeTab, 5000);
            </script>
          </body>
        </html>
      `);
    }
  });


  // Disconnect Google OAuth account
  fastify.delete("/disconnect", {
    preValidation: [fastify.authenticate],
  }, async (request, reply) => {
    try {
      const userId = request.user.id;

      // Delete Google OAuth account from database
      const deletedAccount = await fastify.prisma.oauthAccount.deleteMany({
        where: {
          userId: userId,
          provider: "google",
        },
      });

      if (deletedAccount.count === 0) {
        return reply.status(404).send({
          error: "Google account not found or already disconnected"
        });
      }

      console.log("Google OAuth account disconnected for user:", userId);

      reply.send({
        success: true,
        message: "Google account disconnected successfully",
        provider: "google",
        disconnectedAccounts: deletedAccount.count,
        policy: {
          canConnectOther: true,
          message: "You can now connect a different OAuth provider if needed."
        }
      });
    } catch (error) {
      console.error("Error disconnecting Google OAuth:", error);
      reply.status(500).send({
        error: "Failed to disconnect Google account"
      });
    }
  });
}
