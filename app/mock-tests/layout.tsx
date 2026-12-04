import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Online Mock Tests for BSEB & Competitive Exams",
  description:
    "Practise with online mock tests, previous-year questions and subject-wise test series for BSEB board and competitive examinations.",
  alternates: { canonical: "/mock-tests" },
  openGraph: {
    title: "Online Mock Tests for BSEB & Competitive Exams | EduAxis India",
    description:
      "Prepare with exam-focused online mock tests and structured subject-wise test series.",
    url: "https://www.eduaxisindia.com/mock-tests",
    type: "website",
  },
};

export default function MockTestsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
