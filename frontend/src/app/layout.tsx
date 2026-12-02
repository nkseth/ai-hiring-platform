import type { Metadata } from 'next';
import './globals.css';
import './theme.css';

export const metadata: Metadata = {
  title: 'HireFlow Dashboard',
  description: 'End to end hiring platform for startups',
  icons: {
    icon: [
      { url: '/favicon/favicon.ico', sizes: 'any' },
      { url: '/favicon/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon/favicon-32x32.png', sizes: '32x32', type: 'image/png' }
    ],
    apple: [
      { url: '/favicon/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }
    ],
    other: [
      { rel: 'mask-icon', url: '/favicon/safari-pinned-tab.svg', color: '#5bbad5' }
    ]
  },
  other: {
    'msapplication-TileColor': '#ffffff',
    'msapplication-config': '/favicon/browserconfig.xml'
  }
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return children;
}
