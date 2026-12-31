import type { Metadata } from 'next';
import {
  Be_Vietnam_Pro,
  Cormorant_Garamond,
  Inter,
  Noto_Serif,
  Playfair_Display,
} from 'next/font/google';
import './globals.css';
import { AppProvider } from '../src/components/AppContext';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const notoSerif = Noto_Serif({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '600', '700'],
  variable: '--font-noto-serif',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '600', '700'],
  variable: '--font-playfair',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Minh Kính — Huyền Học Đông Tây',
  description:
    'Không gian chiêm nghiệm cổ học Đông – Tây: Tử Vi Đẩu Số, Bát Tự Tứ Trụ, Bản Đồ Sao Tây Phương, 12 Cung Hoàng Đạo và Tarot 78 lá.',
  icons: {
    icon: [
      { url: '/favicon.svg?v=2', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png?v=2', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'Minh Kính — Huyền Học Đông Tây',
    description:
      'Không gian chiêm nghiệm cổ học Đông – Tây: Tử Vi Đẩu Số, Bát Tự Tứ Trụ, Bản Đồ Sao Tây Phương, 12 Cung Hoàng Đạo và Tarot 78 lá.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Minh Kính — Huyền Học Đông Tây',
    description:
      'Không gian chiêm nghiệm cổ học Đông – Tây: Tử Vi Đẩu Số, Bát Tự Tứ Trụ, Bản Đồ Sao Tây Phương, 12 Cung Hoàng Đạo và Tarot 78 lá.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="vi"
      data-theme="eastern-paper"
      className={`${beVietnamPro.variable} ${inter.variable} ${notoSerif.variable} ${playfair.variable} ${cormorant.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning className="min-h-screen antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
