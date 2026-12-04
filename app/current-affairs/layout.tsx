import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Daily Current Affairs for Bihar & Competitive Exams",
  description:
    "Read daily national, international, education and Bihar current affairs with concise summaries and exam-relevant facts for competitive exam preparation.",
  alternates: { canonical: "/current-affairs" },
  openGraph: {
    title: "Daily Current Affairs for Bihar & Competitive Exams | EduAxis India",
    description:
      "Stay updated with daily current affairs, Bihar special news and examination-focused summaries.",
    url: "https://www.eduaxisindia.com/current-affairs",
    type: "website",
  },
};

export default function CurrentAffairsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
