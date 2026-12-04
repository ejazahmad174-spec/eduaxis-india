import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bihar & India Government Jobs – Latest Recruitment",
  description:
    "Find the latest Bihar and central government jobs, teaching recruitment, vacancies, eligibility, application dates and official notification links.",
  alternates: { canonical: "/government-jobs" },
  openGraph: {
    title: "Bihar & India Government Jobs – Latest Recruitment | EduAxis India",
    description:
      "Check government job notifications, teaching vacancies, eligibility and official application details.",
    url: "https://www.eduaxisindia.com/government-jobs",
    type: "website",
  },
};

export default function GovernmentJobsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
