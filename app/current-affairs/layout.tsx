import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Daily Current Affairs for Competitive Exams",
  description:
    "Read daily national, international, education and Bihar current affairs with concise summaries, key facts and exam-relevant updates.",
  alternates: { canonical: "/current-affairs" },
  openGraph: {
    title: "Daily Current Affairs for Competitive Exams | EduAxis India",
    description:
      "Stay updated with daily current affairs, Bihar special updates and exam-relevant news summaries.",
    url: "https://eduaxisindia.com/current-affairs",
    type: "website",
  },
};

export default function CurrentAffairsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
