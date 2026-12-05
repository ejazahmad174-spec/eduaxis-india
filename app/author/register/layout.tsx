import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'Author Registration | EduAxis India' },
  description: 'Apply to become an EduAxis India contributor and share useful educational knowledge with learners.',
  robots: { index: false, follow: true },
};

export default function AuthorRegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
