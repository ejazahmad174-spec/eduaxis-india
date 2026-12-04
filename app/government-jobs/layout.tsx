import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Latest Government Jobs in India | Recruitment Notifications",
  description:
    "Find the latest central and state government job notifications, Bihar recruitment, teaching jobs, eligibility, vacancies, important dates and official application links.",
  alternates: { canonical: "/government-jobs" },
  openGraph: {
    title: "Latest Government Jobs in India | EduAxis India",
    description:
      "Explore verified government recruitment notifications, eligibility details, vacancies and application dates.",
    url: "https://eduaxisindia.com/government-jobs",
    type: "website",
  },
};

export default function GovernmentJobsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
