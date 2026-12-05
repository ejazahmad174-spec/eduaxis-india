import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import ArticleDisplay from './ArticleDisplay';

type Article = {
  id: string;
  title: string;
  slug: string;
  language: string;
  category: string | null;
  excerpt: string | null;
  content: string;
  featured_image_url: string | null;
  author_name: string | null;
  published_at: string | null;
  created_at: string;
};

type PageProps = { params: Promise<{ id: string }> };

export const revalidate = 300;

function getPublicSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function normalizeSlugParam(slug: string): string {
  // Next.js normally decodes dynamic route params. Decode defensively as well
  // so percent-encoded Unicode slugs also resolve if an upstream layer retains encoding.
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

async function getArticle(slug: string): Promise<Article | null> {
  const normalizedSlug = normalizeSlugParam(slug);
  const client = getPublicSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('blog_articles')
    .select('id,title,slug,language,category,excerpt,content,featured_image_url,author_name,published_at,created_at')
    .eq('slug', normalizedSlug)
    .eq('status', 'published')
    .maybeSingle();

  if (error) {
    console.error('Published blog article query failed:', error.message);
    return null;
  }
  return data as Article | null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const article = await getArticle(id);

  if (!article) {
    return {
      title: 'Article Not Found',
      robots: { index: false, follow: true },
    };
  }

  const canonical = `https://eduaxisindia.com/blogs/${encodeURIComponent(article.slug)}`;
  const description = (article.excerpt || article.content || 'Read this article on EduAxis India.')
    .replace(/\s+/g, ' ')
    .slice(0, 160);

  return {
    title: article.title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'article',
      url: canonical,
      title: article.title,
      description,
      siteName: 'EduAxis India',
      publishedTime: article.published_at || article.created_at,
      authors: [article.author_name || 'EduAxis India'],
      ...(article.featured_image_url ? { images: [{ url: article.featured_image_url, alt: article.title }] } : {}),
    },
    twitter: {
      card: article.featured_image_url ? 'summary_large_image' : 'summary',
      title: article.title,
      description,
      ...(article.featured_image_url ? { images: [article.featured_image_url] } : {}),
    },
  };
}

export default async function BlogArticlePage({ params }: PageProps) {
  const { id } = await params;
  const article = await getArticle(id);
  if (!article) notFound();
  return <ArticleDisplay article={article} />;
}
