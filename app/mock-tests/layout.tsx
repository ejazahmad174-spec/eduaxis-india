import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Online Mock Tests for Board & Competitive Exams",
  description:
    "Practise with exam-focused online mock tests, previous-year question practice and test series for school boards and competitive examinations.",
  alternates: { canonical: "/mock-tests" },
  openGraph: {
    title: "Online Mock Tests for Board & Competitive Exams | EduAxis India",
    description:
      "Improve exam preparation with online mock tests and structured test series.",
    url: "https://eduaxisindia.com/mock-tests",
    type: "website",
  },
};

export default function MockTestsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
