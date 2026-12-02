'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useTranslation } from '@/components/providers/i18n-provider';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  AlertCircle,
  Unlink,
  Calendar,
  Mail,
  FileText,
  Users,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { 
  checkIntegrationStatus, 
  disconnectIntegration
} from '@/lib/actions/integration';
import { toast } from 'sonner';
import Image from 'next/image';

interface IntegrationData {
  id: number;
  provider: string;
  email: string;
  status: 'active' | 'expired';
  connectedAt: string;
  lastUpdated: string;
  expiresAt?: string;
  scopes: string[];
  profileInfo: {
    name?: string;
    picture?: string;
  };
}

interface AvailableIntegration {
  provider: string;
  name: string;
  description: string;
  scopes: string[];
  connected: boolean;
}

interface IntegrationSummary {
  totalConnected: number;
  activeConnections: number;
  expiredConnections: number;
  lastActivity: number | null;
}

interface IntegrationStatusData {
  connectedIntegrations: IntegrationData[];
  availableIntegrations: AvailableIntegration[];
  summary: IntegrationSummary;
}

const providerConfig = {
  google: {
    name: 'Google',
    icon: '/icons/google.svg',
  },
  azure: {
    name: 'Microsoft Azure',
    icon: '/icons/microsoft.svg',
  },
  microsoft: {
    name: 'Microsoft',
    icon: '/icons/microsoft.svg',
  }
};

const scopeMapping = {
  'https://www.googleapis.com/auth/calendar': 'calendar',
  'https://www.googleapis.com/auth/calendar.events': 'calendar',
  'https://www.googleapis.com/auth/userinfo.email': 'email',
  'https://www.googleapis.com/auth/userinfo.profile': 'profile',
  'https://www.googleapis.com/auth/drive': 'drive',
  'openid': 'profile'
};

const scopeIcons = {
  calendar: <Calendar className="h-3 w-3" />,
  email: <Mail className="h-3 w-3" />,
  drive: <FileText className="h-3 w-3" />,
  profile: <Users className="h-3 w-3" />,
  files: <FileText className="h-3 w-3" />
};

export function IntegrationComponent() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const [data, setData] = useState<IntegrationStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState<number | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);

  const loadIntegrationStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await checkIntegrationStatus();
    
      if (!response.error && response.data) {
        setData(response.data);
      } else {
        setError(t('integrations.messages.loadError'));
      }
    } catch (err: any) {
      setError(err.message || t('integrations.messages.loadError'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIntegrationStatus();
  }, [loadIntegrationStatus]);

  const handleConnect = async (provider: string) => {
    if (!session?.accessToken) {
      toast.error(t('integrations.messages.pleaseLogin'));
      return;
    }

    setConnecting(provider);
    try {
      // Map 'microsoft' to 'azure' for redirect
      const redirectProvider = provider === 'microsoft' ? 'azure' : provider;
      const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const redirectUrl = `${backendUrl}/integrations/auth/${redirectProvider}/initiate?token=${session.accessToken}`;

      // Open in new window with specific dimensions
      const popup = window.open(
        redirectUrl,
        `${redirectProvider}-oauth`,
        'width=500,height=600,scrollbars=yes,resizable=yes'
      );

      if (!popup) {
        toast.error(t('integrations.messages.allowPopups'));
        setConnecting(null);
        return;
      }

      // Listen for the popup to close (user completed or cancelled OAuth)
      const checkClosed = setInterval(() => {
        if (popup?.closed) {
          clearInterval(checkClosed);
          // Refresh integration status after OAuth window closes
          setTimeout(() => {
            loadIntegrationStatus();
          }, 1000);
          setConnecting(null);
        }
      }, 1000);

      // Set a timeout to stop checking after 5 minutes
      setTimeout(() => {
        clearInterval(checkClosed);
        if (!popup?.closed) {
          setConnecting(null);
        }
      }, 300000); // 5 minutes

    } catch (err: any) {
      toast.error(err.message || t('integrations.messages.connectError'));
      setConnecting(null);
    }
  };

  const handleDisconnect = async (provider: string, integrationId: number) => {
    setDisconnecting(integrationId);
    
    try {
      const response = await disconnectIntegration(provider);
      
      if (!response.error) {
        toast.success(t('integrations.messages.disconnectSuccess'));
        await loadIntegrationStatus();
      } else {
        toast.error(t('integrations.messages.disconnectError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('integrations.messages.disconnectError'));
    } finally {
      setDisconnecting(null);
    }
  };

  const mapScopes = (scopes: string[]) => {
    return scopes
      .map(scope => scopeMapping[scope as keyof typeof scopeMapping] || scope)
      .filter((scope, index, self) => self.indexOf(scope) === index); // Remove duplicates
  };

  if (loading) {
    return (
      <div className='space-y-3'>
        {[1, 2, 3].map((i) => (
          <div key={i} className='flex items-center justify-between p-4  border rounded-xl'>
            <div className="flex items-center gap-4">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
            <Skeleton className="h-8 w-20 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  // Filter integrations: show only connected ones if any are connected, otherwise show all
  const hasConnectedIntegrations = data?.connectedIntegrations && data.connectedIntegrations.length > 0;
  const integrationsToShow = hasConnectedIntegrations
    ? data?.availableIntegrations.filter(integration => integration.connected)
    : data?.availableIntegrations;

  return (
    <div className='space-y-8'>
 
   

      {/* Minimalistic Integration Cards */}
      <div className='space-y-3'>
        {integrationsToShow?.map((integration) => {
          const connectedIntegration = data?.connectedIntegrations.find(
            conn => conn.provider === integration.provider
          );
          const config = providerConfig[integration.provider as keyof typeof providerConfig];
          const isConnected = integration.connected;

          return (
            <div
              key={integration.provider}
              className='group flex items-center justify-between p-4  border rounded-xl hover:shadow-sm transition-all duration-200'
            >
              {/* Left side - Provider info */}
              <div className='flex items-center gap-4'>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg">
                  {config?.icon ? (
                    <Image
                      src={config.icon}
                      alt={integration.name}
                      width={24}
                      height={24}
                      className="h-6 w-6"
                    />
                  ) : (
                    <div className="h-5 w-5 rounded bg-gray-200" />
                  )}
                </div>
                
                <div className='flex-1'>
                  <div className='flex items-center gap-3'>
                    <h3 className='font-medium '>{integration.name}</h3>
                    {isConnected && (
                      <div className='flex items-center gap-1'>
                        <div className='h-1.5 w-1.5 bg-primary rounded-full'></div>
                        <span className='text-xs text-primary font-medium'>{t('integrations.status.connected')}</span>
                      </div>
                    )}
                  </div>
                  
                  {isConnected && connectedIntegration ? (
                    <div className='flex items-center gap-2 mt-1'>
                      <Avatar className="h-5 w-5">
                        <AvatarImage src={connectedIntegration.profileInfo.picture} />
                        <AvatarFallback className='text-xs'>
                          {connectedIntegration.profileInfo.name?.charAt(0) || connectedIntegration.email.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className='text-sm  truncate max-w-48'>
                        {connectedIntegration.profileInfo.name || connectedIntegration.email}
                      </span>
                     
                    </div>
                  ) : (
                    <p className='text-sm mt-1'>{integration.description}</p>
                  )}
                </div>
              </div>

              {/* Right side - Actions */}
              <div className='flex items-center gap-2'>
                {isConnected ? (
                  <>
                    {connectedIntegration?.scopes && (
                      <div className='hidden sm:flex items-center gap-1 mr-2'>
                        {mapScopes(connectedIntegration.scopes).slice(0, 2).map((scope) => (
                          <div key={scope} className='p-1 rounded '>
                            {scopeIcons[scope as keyof typeof scopeIcons]}
                          </div>
                        ))}
                        {mapScopes(connectedIntegration.scopes).length > 2 && (
                          <span className='text-xs  ml-1'>
                            +{mapScopes(connectedIntegration.scopes).length - 2}
                          </span>
                        )}
                      </div>
                    )}
                    <Button
                      onClick={() => handleDisconnect(integration.provider, connectedIntegration!.id)}
                      disabled={disconnecting === connectedIntegration!.id}
                      variant="outline"
                      size="sm"
                      className="h-8 px-3 "
                    >
                      {disconnecting === connectedIntegration!.id ? (
                        <RefreshCw className="h-3 w-3 animate-spin" />
                      ) : (
                        <>
                          <Unlink className="h-3 w-3 mr-1" />
                          <span className='hidden sm:inline'>{t('integrations.actions.disconnect')}</span>
                        </>
                      )}
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={() => handleConnect(integration.provider)}
                    disabled={!session?.accessToken || connecting === integration.provider}
                    
                    size="sm"
                    className="h-8 px-4"
                  >
                    {connecting === integration.provider ? (
                      <RefreshCw className="h-3 w-3 animate-spin mr-1" />
                    ) : (
                      <ExternalLink className="h-3 w-3 mr-1" />
                    )}
                    {t('integrations.actions.connect')}
                  </Button>
                )}
              </div>
            </div>
          );
        })}

        {/* Coming soon placeholder - only show when no integrations are connected */}
        {!hasConnectedIntegrations && (
          <div className='flex items-center justify-center p-8 border-2 border-dashed  rounded-xl'>
            <div className='text-center'>
              <div className='text-gray-400 mb-2'>
                <svg className='h-8 w-8 mx-auto' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                  <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={1} d='M12 6v6m0 0v6m0-6h6m-6 0H6' />
                </svg>
              </div>
              <p className='text-sm text-gray-500 font-medium'>{t('integrations.comingSoon.title')}</p>
            </div>
          </div>
        )}
      </div>

      {/* Login prompt if not authenticated */}
      {!session?.accessToken && (
        <div className='text-center p-4  border border-amber-200 rounded-xl'>
          <p className='text-sm text-amber-700'>
            {t('integrations.messages.pleaseLogin')}
          </p>
        </div>
      )}
    </div>
  );
}
