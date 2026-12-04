import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://eduaxisindia.com";

  const pages = [
    "",
    "/about",
    "/author",
    "/blogs",
    "/career-updates",
    "/courses",
    "/current-affairs",
    "/government-jobs",
    "/mock-tests",
    "/study-materials",
  ];

  const staticPages: MetadataRoute.Sitemap = pages.map((page) => ({
    url: `${baseUrl}${page}`,
    changeFrequency: page === "" ? "daily" : "weekly",
    priority: page === "" ? 1 : 0.8,
  }));

  let blogArticles: { slug: string; published_at: string | null }[] = [];
  let careerUpdates: { id: string; created_at: string | null }[] = [];
  let governmentJobs: { id: number; created_at: string | null; last_verified_at: string | null }[] = [];

  if (supabase) {
    const [blogResult, careerResult, jobsResult] = await Promise.all([
      supabase
        .from("blog_articles")
        .select("slug, published_at")
        .eq("status", "published"),
      supabase
        .from("career_updates")
        .select("id, created_at")
        .eq("status", "published"),
      supabase
        .from("government_jobs")
        .select("id, created_at, last_verified_at")
        .eq("status", "published"),
    ]);

    if (!blogResult.error && blogResult.data) blogArticles = blogResult.data;
    if (!careerResult.error && careerResult.data) careerUpdates = careerResult.data;
    if (!jobsResult.error && jobsResult.data) governmentJobs = jobsResult.data;
  }

  const blogPages: MetadataRoute.Sitemap = blogArticles
    .filter((article) => article.slug)
    .map((article) => ({
      url: `${baseUrl}/blogs/${encodeURIComponent(article.slug)}`,
      lastModified: article.published_at ? new Date(article.published_at) : undefined,
      changeFrequency: "monthly",
      priority: 0.7,
    }));

  const careerUpdatePages: MetadataRoute.Sitemap = careerUpdates
    .filter((item) => item.id)
    .map((item) => ({
      url: `${baseUrl}/career-updates/${item.id}`,
      lastModified: item.created_at ? new Date(item.created_at) : undefined,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  const governmentJobPages: MetadataRoute.Sitemap = governmentJobs
    .filter((job) => Number.isFinite(job.id))
    .map((job) => ({
      url: `${baseUrl}/government-jobs/${job.id}`,
      lastModified: job.last_verified_at
        ? new Date(job.last_verified_at)
        : job.created_at
          ? new Date(job.created_at)
          : undefined,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  return [...staticPages, ...blogPages, ...careerUpdatePages, ...governmentJobPages];
}
