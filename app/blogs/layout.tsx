import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Educational Blogs, Ideas & Learning Resources',
  description: 'Explore educational articles, student guidance, motivation and practical knowledge in English, Hindi and Urdu on EduAxis India.',
  alternates: { canonical: 'https://eduaxisindia.com/blogs' },
  openGraph: {
    type: 'website',
    url: 'https://eduaxisindia.com/blogs',
    title: 'Educational Blogs, Ideas & Learning Resources | EduAxis India',
    description: 'Explore educational articles, student guidance, motivation and practical knowledge in English, Hindi and Urdu.',
  },
};

export default function BlogsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
