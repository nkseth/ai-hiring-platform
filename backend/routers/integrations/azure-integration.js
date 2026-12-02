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

export default async function azureRoutes(fastify) {
  const tenantId = process.env.AZURE_TENANT_ID || "common";
  const authorizeURL = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize`;
  const tokenURL = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;
  const FRONTEND_ORIGIN = process.env.FRONTEND_URL || 'https://hireflow.example.com';

  // Initiate Azure OAuth flow
  fastify.get("/auth/azure/initiate", async (request, reply) => {
    const { token } = request.query;

    if (!token) {
      return reply.status(400).send({ error: "Token required" });
    }

    try {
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
          message: `You already have a ${existingProvider.provider} account (${existingProvider.email}) connected. Please disconnect it first before connecting a Microsoft account.`,
          existingConnection: {
            provider: existingProvider.provider,
            email: existingProvider.email,
          },
          requiresDisconnection: true
        });
      }

      // Generate opaque state token — do NOT embed the JWT in the URL
      const stateToken = crypto.randomBytes(32).toString('hex');
      const redis = getRedisClient();
      await redis.set(
        `oauth:state:${stateToken}`,
        JSON.stringify({ userId: decoded.id }),
        'EX', 600 // 10 minute TTL
      );

      const scopes = [
        "openid",
        "profile",
        "email", 
        "offline_access", // IMPORTANT: Required for refresh tokens
        "User.Read",
        "Calendars.ReadWrite",
        "OnlineMeetings.ReadWrite",
        "Mail.Read", // Optional: if you need email access
      ];

      const url =
        `${authorizeURL}?client_id=${process.env.AZURE_CLIENT_ID}` +
        `&response_type=code` +
        `&redirect_uri=${encodeURIComponent(process.env.AZURE_REDIRECT_URL)}` +
        `&response_mode=query` +
        `&scope=${encodeURIComponent(scopes.join(" "))}` +
        `&state=${stateToken}` +
        `&prompt=consent` +
        `&domain_hint=common`; // Support both work/school and personal accounts

      return reply.redirect(url);
    } catch (error) {
      fastify.log.error(error, "Error initiating Azure OAuth");
      return reply.status(500).send({ error: "Failed to initiate OAuth" });
    }
  });

  // Handle Azure OAuth callback
  fastify.get("/auth/azure/callback", async (request, reply) => {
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

      // Exchange code for tokens via POST
      const tokenRes = await fetch(tokenURL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: process.env.AZURE_CLIENT_ID,
          client_secret: process.env.AZURE_CLIENT_SECRET,
          code: code,
          redirect_uri: process.env.AZURE_REDIRECT_URL,
          grant_type: "authorization_code",
        }),
      });

      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        fastify.log.error("Azure token exchange failed", errText);
        return reply.redirect(
          `${process.env.FRONTEND_URL}/dashboard/integrations?auth=error&message=token_failed`
        );
      }

      const tokens = await tokenRes.json();

      // Fetch user profile from Microsoft Graph
      const graphRes = await fetch("https://graph.microsoft.com/v1.0/me", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });

      if (!graphRes.ok) {
        const errText = await graphRes.text();
        fastify.log.error("Graph API failed", errText);
        return reply.redirect(
          `${process.env.FRONTEND_URL}/dashboard/integrations?auth=error&message=graph_failed`
        );
      }

      const profile = await graphRes.json();

      // Enhanced email extraction for different Microsoft account types
      let realEmail = profile.mail;
      let accountType = 'work'; // default assumption
      let emailSource = 'mail';
      let isNativeOutlookAccount = false;
      
      // Determine account type and extract real email
      if (!realEmail && profile.userPrincipalName) {
        if (profile.userPrincipalName.includes('#EXT#')) {
          // External user format: email_domain.com#EXT#@tenant.onmicrosoft.com
          const emailPart = profile.userPrincipalName.split('#EXT#')[0];
          realEmail = emailPart.replace(/_/g, '@').replace(/([^@]+)@(.+)/, (match, local, domain) => {
            // Replace underscores with dots in domain part only
            const domainFixed = domain.replace(/_/g, '.');
            return `${local}@${domainFixed}`;
          });
          accountType = 'external';
          emailSource = 'userPrincipalName_external';
          isNativeOutlookAccount = false; // External users don't have native Outlook mailboxes
        } else if (profile.userPrincipalName.includes('@outlook.com') || 
                   profile.userPrincipalName.includes('@hotmail.com') ||
                   profile.userPrincipalName.includes('@live.com') ||
                   profile.userPrincipalName.includes('@msn.com')) {
          // Personal Microsoft account - these should have native calendar access
          realEmail = profile.userPrincipalName;
          accountType = 'personal';
          emailSource = 'userPrincipalName_personal';
          isNativeOutlookAccount = true;
        } else {
          // Work/school account
          realEmail = profile.userPrincipalName;
          accountType = 'work';
          emailSource = 'userPrincipalName_work';
          isNativeOutlookAccount = true;
        }
      } else if (realEmail) {
        // Email was found in mail field
        if (realEmail.includes('@outlook.com') || 
            realEmail.includes('@hotmail.com') ||
            realEmail.includes('@live.com') ||
            realEmail.includes('@msn.com')) {
          accountType = 'personal';
          isNativeOutlookAccount = true;
        } else {
          // Work/school account
          isNativeOutlookAccount = true;
        }
        emailSource = 'mail';
      }

      // Detect account capabilities based on account type and email domain
      let hasExchangeOnline = true;
      let calendarSupported = true;
      let teamsSupported = true;
      
      if (accountType === 'external') {
        // External users (like Gmail through Azure) don't have Exchange mailboxes
        hasExchangeOnline = false;
        calendarSupported = false;
        teamsSupported = false;
      } else if (accountType === 'personal' && isNativeOutlookAccount) {
        // Personal Outlook accounts have calendar but limited Teams
        hasExchangeOnline = true;
        calendarSupported = true;
        teamsSupported = false; // Personal accounts typically don't have Teams meetings
      }

      // Store account metadata for better error handling
      const accountMetadata = {
        ...profile,
        accountType,
        emailSource,
        hasExchangeOnline,
        calendarSupported,
        teamsSupported,
        isNativeOutlookAccount,
        detectedCapabilities: {
          calendar: calendarSupported,
          teams: teamsSupported,
          exchange: hasExchangeOnline
        }
      };

      // Store in DB with enhanced metadata
      await fastify.prisma.oauthAccount.upsert({
        where: {
          provider_providerUserId: {
            provider: "azure",
            providerUserId: profile.id,
          },
        },
        update: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token || undefined,
          tokenExpiresAt: tokens.expires_in
            ? new Date(Date.now() + tokens.expires_in * 1000)
            : null,
          scope: tokens.scope,
          email: realEmail,
          profileData: accountMetadata,
          updatedAt: new Date(),
        },
        create: {
          userId,
          provider: "azure",
          providerUserId: profile.id,
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token || null,
          tokenExpiresAt: tokens.expires_in
            ? new Date(Date.now() + tokens.expires_in * 1000)
            : null,
          scope: tokens.scope,
          email: realEmail,
          profileData: accountMetadata,
        },
      });

      fastify.log.info("Azure OAuth account saved successfully", { 
        userId, 
        email: realEmail, 
        accountType, 
        emailSource,
        capabilities: accountMetadata.detectedCapabilities 
      });

      // Show success message and close tab
      reply.type('text/html').send(`
        <html>
          <head>
            <title>Azure OAuth Success</title>
            <style>
              body { font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background-color: #f5f5f5; }
              .success-container { background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); text-align: center; max-width: 500px; }
              .success-icon { color: #1976D2; font-size: 48px; margin-bottom: 20px; }
              .success-title { color: #333; margin-bottom: 10px; }
              .success-message { color: #666; margin-bottom: 20px; line-height: 1.5; }
              .account-info { background: #f8f9fa; padding: 15px; border-radius: 4px; margin: 15px 0; font-size: 14px; }
              .capability-badge { display: inline-block; background: #e3f2fd; color: #1976d2; padding: 4px 8px; border-radius: 12px; font-size: 12px; margin: 2px; }
              .capability-badge.disabled { background: #fafafa; color: #999; }
              .close-button { background-color: #1976D2; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; font-size: 16px; }
              .close-button:hover { background-color: #1565c0; }
            </style>
          </head>
          <body>
            <div class="success-container">
              <div class="success-icon">✓</div>
              <h2 class="success-title">Microsoft Account Connected!</h2>
              <p class="success-message">
                Your Microsoft account has been successfully connected.
              </p>
              <div class="account-info">
                <strong>Account:</strong> ${escapeHtml(realEmail)}<br>
                <strong>Type:</strong> ${escapeHtml(accountType.charAt(0).toUpperCase() + accountType.slice(1))} Account<br>
                <div style="margin-top: 10px;">
                  <strong>Available Features:</strong><br>
                  <span class="capability-badge ${calendarSupported ? '' : 'disabled'}">
                    ${calendarSupported ? '✓' : '✗'} Calendar Access
                  </span>
                  <span class="capability-badge ${teamsSupported ? '' : 'disabled'}">
                    ${teamsSupported ? '✓' : '✗'} Teams Meetings
                  </span>
                </div>
                ${!calendarSupported && accountType === 'external' ? 
                  '<div style="margin-top: 10px; font-size: 12px; color: #e91e63;"><strong>Note:</strong> External accounts (like Gmail) connected through Azure don\'t have Outlook calendar access. Please use a native Outlook.com, Hotmail.com, or work/school account for calendar features.</div>' : 
                  !teamsSupported ? '<div style="margin-top: 10px; font-size: 12px; color: #666;">Note: Personal accounts support calendar but may require manual meeting links</div>' : ''
                }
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
                    provider: 'azure',
                    data: {
                      email: '${escapeJs(realEmail)}',
                      name: '${escapeJs(profile.displayName || realEmail)}',
                      picture: '',
                      accountType: '${escapeJs(accountType)}',
                      capabilities: {
                        calendar: ${calendarSupported},
                        teams: ${teamsSupported},
                        exchange: ${hasExchangeOnline}
                      }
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
      fastify.log.error(error, "Azure OAuth callback failed");
      // Show error message and close tab
      reply.type('text/html').send(`
        <html>
          <head>
            <title>Azure OAuth Error</title>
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
                Sorry, we couldn't connect your Microsoft account. Please try again.<br><br>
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
}
