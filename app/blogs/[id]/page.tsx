import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import BlogArticleClient from "./BlogArticleClient";

export const revalidate = 300;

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

type BlogArticlePageProps = {
  params: Promise<{ id: string }>;
};

async function getPublishedArticle(slug: string): Promise<Article | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("blog_articles")
    .select("id,title,slug,language,category,excerpt,content,featured_image_url,author_name,published_at,created_at")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    console.error("Published blog article query failed:", error.message);
    return null;
  }

  return data as Article | null;
}

function articleDescription(article: Article): string {
  const source = article.excerpt || article.content || "";
  const cleaned = source.replace(/\s+/g, " ").trim();
  return cleaned.length > 160 ? cleaned.slice(0, 157).trimEnd() + "..." : cleaned;
}

export async function generateMetadata({ params }: BlogArticlePageProps): Promise<Metadata> {
  const { id } = await params;
  const article = await getPublishedArticle(id);

  if (!article) {
    return {
      title: "Article Not Found | EduAxis India",
      robots: { index: false, follow: true },
    };
  }

  const url = `https://eduaxisindia.com/blogs/${encodeURIComponent(article.slug)}`;
  const description = articleDescription(article);

  return {
    title: `${article.title} | EduAxis India`,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: article.title,
      description,
      url,
      type: "article",
      publishedTime: article.published_at || article.created_at,
      images: article.featured_image_url ? [article.featured_image_url] : undefined,
    },
    twitter: {
      card: article.featured_image_url ? "summary_large_image" : "summary",
      title: article.title,
      description,
      images: article.featured_image_url ? [article.featured_image_url] : undefined,
    },
  };
}

export default async function BlogArticlePage({ params }: BlogArticlePageProps) {
  const { id } = await params;
  const article = await getPublishedArticle(id);

  if (!article) notFound();

  return <BlogArticleClient article={article} />;
}
