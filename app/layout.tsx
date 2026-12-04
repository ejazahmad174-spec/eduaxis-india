import type { Metadata } from 'next';
import GoogleAnalytics from '../components/GoogleAnalytics';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://eduaxisindia.com'),
  title: {
    default: 'EduAxis India: Bihar Exam Preparation, Jobs & Study Resources',
    template: '%s | EduAxis India',
  },
  description:
    'Prepare for Bihar and national examinations with online mock tests, study materials, courses, current affairs and the latest government job updates.',
  keywords: [
    'EduAxis India',
    'Bihar exam preparation',
    'Bihar government jobs',
    'BSEB study materials',
    'online mock tests',
    'competitive exam preparation',
    'current affairs for competitive exams',
    'online courses',
  ],
  authors: [{ name: 'EduAxis India' }],
  creator: 'EduAxis India',
  publisher: 'EduAxis India',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://eduaxisindia.com',
    siteName: 'EduAxis India',
    title: 'EduAxis India: Bihar Exam Preparation, Jobs & Study Resources',
    description:
      'Explore exam preparation, mock tests, study materials, online courses, current affairs and government job updates.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "EducationalOrganization",
                  "@id": "https://eduaxisindia.com/#organization",
                  "name": "EduAxis India",
                  "url": "https://eduaxisindia.com",
                  "description": "Educational resources, exam preparation, online courses and government job updates.",
                  "email": "eduaxisindiateam@gmail.com"
                },
                {
                  "@type": "WebSite",
                  "@id": "https://eduaxisindia.com/#website",
                  "url": "https://eduaxisindia.com",
                  "name": "EduAxis India",
                  "publisher": { "@id": "https://eduaxisindia.com/#organization" },
                  "inLanguage": "en-IN"
                }
              ]
            })
          }}
        />
        {children}
        <GoogleAnalytics />
      </body>
    </html>
  );
}
