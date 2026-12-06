import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Current Affairs & eBook Store for Competitive Exams",
  description:
    "Explore verified daily current affairs, news analysis, Bihar updates, free PDFs and premium exam-oriented eBooks for UPSC, BPSC, SSC and other competitive exams.",
  alternates: { canonical: "/current-affairs" },
  openGraph: {
    title: "Current Affairs & eBook Store for Competitive Exams | EduAxis India",
    description:
      "Read verified current affairs and explore free PDFs and premium eBooks for competitive examination preparation.",
    url: "https://eduaxisindia.com/current-affairs",
    type: "website",
  },
};

export default function CurrentAffairsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
