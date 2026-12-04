import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import BlogListingClient from './BlogListingClient';

type Article = {
  id: string;
  title: string;
  slug: string;
  language: 'English' | 'Hindi' | 'Urdu';
  category: string | null;
  excerpt: string | null;
  featured_image_url: string | null;
  author_name: string | null;
  is_featured: boolean;
  published_at: string | null;
  created_at: string;
};

export const metadata: Metadata = {
  title: 'Educational Blogs, Ideas & Learning Resources',
  description: 'Explore educational articles, student guidance, motivation and practical knowledge in English, Hindi and Urdu on EduAxis India.',
  alternates: { canonical: 'https://www.eduaxisindia.com/blogs' },
  openGraph: {
    type: 'website',
    url: 'https://www.eduaxisindia.com/blogs',
    title: 'Educational Blogs, Ideas & Learning Resources | EduAxis India',
    description: 'Explore educational articles, student guidance, motivation and practical knowledge in English, Hindi and Urdu.',
  },
};

export const revalidate = 300;

async function getPublishedArticles(): Promise<Article[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await client
    .from('blog_articles')
    .select('id,title,slug,language,category,excerpt,featured_image_url,author_name,is_featured,published_at,created_at')
    .eq('status', 'published')
    .order('published_at', { ascending: false });

  if (error) {
    console.error('Published blog listing query failed:', error.message);
    return [];
  }
  return (data || []) as Article[];
}

export default async function BlogsPage() {
  const articles = await getPublishedArticles();
  return <BlogListingClient initialArticles={articles} />;
}
