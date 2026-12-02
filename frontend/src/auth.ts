import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { jwtDecode } from 'jwt-decode';


export const authOptions: any = {
  debug: process.env.NODE_ENV === 'development',

  // Ensure NextAuth uses the correct base URL
  trustHost: true,

  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        try {
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/auth/login`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: credentials?.email,
                password: credentials?.password
              })
            }
          );

          const data = await response.json();

          if (!response.ok) {
            return null;
            //return Promise.reject(new Error(data.error || 'Authentication failed'));
          }

          if (response.ok && data.token) {
            return {
              ...data.user,
              // Add any other user properties you want to store in the token..
              accessToken: data.token,
              tokenType: data.type,
              isAdminLogin: false
            };
          }

          return null;
        } catch (error: any) {
          // Return the error message directly
          return null;
        }
      }
    }),
    CredentialsProvider({
      id: 'temp-login',
      name: 'Temporary Login',
      credentials: {
        tempAccessToken: { label: 'Temp Access Token', type: 'text' },
        otp: { label: 'OTP', type: 'text' }
      },
      async authorize(credentials) {
        try {
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/admin/users/login-with-temp-token`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                tempAccessToken: credentials?.tempAccessToken,
                otp: credentials?.otp
              })
            }
          );

          const data = await response.json();

          if (!response.ok) {
            return Promise.reject(
              new Error(data.error || 'Authentication failed')
            );
          }

          if (response.ok && data.token) {
            return {
              ...data.user,
              accessToken: data.token,
              tokenType: data.type,
              isAdminLogin: true,
              expiresAt: data.expiresAt
            };
          }

          return null;
        } catch (error: any) {
          return Promise.reject(
            new Error(error.message || 'Authentication failed')
          );
        }
      }
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }: any) {
      if (trigger === 'update') {
        token.user = session.user;
        token.accessToken = session.accessToken;
        token.tokenType = session.tokenType;
        return token;
      }

      if (user) {
        // Store user data in token
        token.user = user;
        token.accessToken = user.accessToken;
        token.tokenType = user.tokenType;
        token.isAdminLogin = user.isAdminLogin;
        token.lastRefresh = Date.now();
      }
      return token;
    },

    async session({ session, token }: any) {
      if (token) {
        session.user = token.user;
        session.accessToken = token.accessToken as string;
        session.tokenType = token.tokenType as string;
        session.expires = token.expires;
        session.error = token.error;
        session.isAdminLogin = token.isAdminLogin;
      }
      return session;
    }
  },
  pages: {
    signIn: '/auth/sign-in',
    signOut: '/auth/sign-in',
    error: '/auth/sign-in'
  },
  cookies: {
    sessionToken: {
      name: 'hireflow-session-token',
      options: {
        httpOnly: true,
        sameSite: 'strict',
        path: '/',
        secure: process.env.NODE_ENV === 'production'
      }
    }
  },

  secret: process.env.NEXTAUTH_SECRET!
};

export const { auth, handlers, signIn, signOut } = NextAuth(authOptions);
