import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Latest Recruitment, Admit Card, Result & Career Updates",
  description:
    "Find the latest recruitment notices, government job updates, admit cards, examination results, answer keys and education career notifications.",
  alternates: { canonical: "/career-updates" },
  openGraph: {
    title: "Latest Recruitment, Admit Card, Result & Career Updates | EduAxis India",
    description:
      "Follow verified recruitment notifications, admit cards, results and career updates.",
    url: "https://eduaxisindia.com/career-updates",
    type: "website",
  },
};

export default function CareerUpdatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
