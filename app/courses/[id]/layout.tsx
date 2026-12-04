import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";

type RouteProps = { params: Promise<{ id: string }> };
type LayoutProps = { children: React.ReactNode };

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { id } = await params;
  const fallback: Metadata = {
    title: "Online Course",
    description: "Explore structured online learning courses on EduAxis India.",
    robots: { index: false, follow: true },
  };

  if (!supabase) return fallback;

  const { data: course } = await supabase
    .from("courses")
    .select("id, title, description, category, subject, class_level, status, thumbnail_url")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (!course) return fallback;

  const description = [
    course.description,
    course.subject,
    course.class_level ? `Class ${course.class_level}` : null,
    "Learn with structured lessons and resources on EduAxis India.",
  ].filter(Boolean).join(" - ").replace(/\s+/g, " ").slice(0, 160);
  const canonical = `https://www.eduaxisindia.com/courses/${encodeURIComponent(course.id)}`;
  const image = course.thumbnail_url || undefined;

  return {
    title: course.title,
    description,
    alternates: { canonical },
    openGraph: {
      title: course.title,
      description,
      url: canonical,
      type: "website",
      siteName: "EduAxis India",
      images: image ? [{ url: image, alt: course.title }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: course.title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default function CourseDetailLayout({ children }: LayoutProps) {
  return children;
}
