import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Recruitment Notices, Admit Cards & Results",
  description:
    "Get the latest recruitment notices, Bihar job updates, admit cards, exam results, answer keys and education career notifications.",
  alternates: { canonical: "/career-updates" },
  openGraph: {
    title: "Recruitment Notices, Admit Cards & Results | EduAxis India",
    description:
      "Follow recruitment announcements, admit cards, examination results and career updates.",
    url: "https://eduaxisindia.com/career-updates",
    type: "website",
  },
};

export default function CareerUpdatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
