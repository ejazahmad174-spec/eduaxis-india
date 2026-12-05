import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'Author Login | EduAxis India' },
  description: 'Sign in to your EduAxis India contributor account to manage your educational articles.',
  robots: { index: false, follow: true },
};

export default function AuthorLoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
