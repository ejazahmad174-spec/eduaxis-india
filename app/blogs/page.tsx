import { supabase } from "@/lib/supabase";
import BlogsClient from "./BlogsClient";
import type { Metadata } from "next";

export const revalidate = 300;

type Article = {
  id: string;
  title: string;
  slug: string;
  language: "English" | "Hindi" | "Urdu";
  category: string | null;
  excerpt: string | null;
  featured_image_url: string | null;
  author_name: string | null;
  is_featured: boolean;
  published_at: string | null;
  created_at: string;
};

export const metadata: Metadata = {
  title: "Education, Exam Preparation & Career Guidance Blogs",
  description:
    "Read practical education articles, Bihar exam preparation guidance, financial literacy lessons and career advice for students and teachers.",
  alternates: { canonical: "/blogs" },
  openGraph: {
    title: "Education, Exam Preparation & Career Guidance Blogs | EduAxis India",
    description:
      "Explore useful learning articles, exam guidance, financial literacy and career advice.",
    url: "https://eduaxisindia.com/blogs",
    type: "website",
  },
};

async function getPublishedArticles(): Promise<{ articles: Article[]; error: string }> {
  if (!supabase) {
    return { articles: [], error: "Blog service is temporarily unavailable." };
  }

  const { data, error } = await supabase
    .from("blog_articles")
    .select("id,title,slug,language,category,excerpt,featured_image_url,author_name,is_featured,published_at,created_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  if (error) {
    console.error("Published blog listing query failed:", error.message);
    return { articles: [], error: "Articles could not be loaded. Please try again later." };
  }

  return { articles: (data || []) as Article[], error: "" };
}

export default async function BlogsPage() {
  const { articles, error } = await getPublishedArticles();
  return <BlogsClient initialArticles={articles} initialError={error} />;
}
