import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";

type Props = { children: React.ReactNode; params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const baseUrl = "https://eduaxisindia.com";
  const fallback: Metadata = {
    title: "Government Job Notification",
    description: "Check government recruitment notifications and eligibility details on EduAxis India.",
    robots: { index: false, follow: true },
  };

  if (!supabase || !/^\\d+$/.test(id)) return fallback;

  const { data: job } = await supabase
    .from("government_jobs")
    .select("id, title, organization, post_name, state, qualification, vacancies, last_date, status, last_verified_at")
    .eq("id", Number(id))
    .in("status", ["published", "closed"])
    .maybeSingle();

  if (!job) return fallback;

  const description = [
    job.organization,
    job.post_name,
    job.state,
    job.vacancies ? `${job.vacancies} vacancies` : null,
    job.qualification,
    job.last_date ? `Last date: ${job.last_date}` : null,
    "Check eligibility and official application details on EduAxis India.",
  ].filter(Boolean).join(" - ").replace(/\\s+/g, " ").slice(0, 160);
  const canonical = `${baseUrl}/government-jobs/${job.id}`;
  const isOpen = job.status === "published";

  return {
    title: job.title,
    description,
    alternates: { canonical },
    robots: { index: isOpen, follow: true },
    openGraph: {
      title: job.title,
      description,
      url: canonical,
      type: "article",
      siteName: "EduAxis India",
    },
    twitter: { card: "summary", title: job.title, description },
  };
}

export default function GovernmentJobLayout({ children }: Props) {
  return children;
}
