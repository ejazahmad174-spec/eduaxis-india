import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";

type RouteProps = { params: Promise<{ id: string }> };
type LayoutProps = { children: React.ReactNode };

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { id } = await params;
  let slug = id;
  try { slug = decodeURIComponent(id); } catch { /* Keep the original route value. */ }
  const baseUrl = "https://eduaxisindia.com";
  const fallback: Metadata = {
    title: "Education Article",
    description: "Read educational articles and exam preparation guidance on EduAxis India.",
    robots: { index: false, follow: true },
  };

  if (!supabase) return fallback;

  const { data: article } = await supabase
    .from("blog_articles")
    .select("title, slug, excerpt, content, featured_image_url, author_name, published_at")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!article) return fallback;

  const plainText = String(article.excerpt || article.content || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const description = (plainText || article.title).slice(0, 160);
  const canonical = `${baseUrl}/blogs/${encodeURIComponent(article.slug)}`;
  const image = article.featured_image_url || undefined;

  return {
    title: article.title,
    description,
    alternates: { canonical },
    openGraph: {
      title: article.title,
      description,
      url: canonical,
      type: "article",
      siteName: "EduAxis India",
      publishedTime: article.published_at || undefined,
      authors: article.author_name ? [article.author_name] : undefined,
      images: image ? [{ url: image, alt: article.title }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: article.title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default function BlogArticleLayout({ children }: LayoutProps) {
  return children;
}
