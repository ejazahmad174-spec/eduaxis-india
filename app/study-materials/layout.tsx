import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free & Premium Study Materials, Notes and PDFs",
  description:
    "Access exam-focused study materials, subject notes and downloadable PDFs for school, board and competitive examinations.",
  alternates: { canonical: "/study-materials" },
  openGraph: {
    title: "Free & Premium Study Materials, Notes and PDFs | EduAxis India",
    description:
      "Explore useful study notes, PDFs and subject-wise resources for exam preparation.",
    url: "https://eduaxisindia.com/study-materials",
    type: "website",
  },
};

export default function StudyMaterialsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
