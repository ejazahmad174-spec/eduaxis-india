import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free Study Materials, Notes & Exam PDFs",
  description:
    "Access free and premium study materials, subject notes and downloadable PDFs for BSEB board exams and competitive examinations.",
  alternates: { canonical: "/study-materials" },
  openGraph: {
    title: "Free Study Materials, Notes & Exam PDFs | EduAxis India",
    description:
      "Explore subject-wise notes, exam preparation resources and downloadable study PDFs.",
    url: "https://www.eduaxisindia.com/study-materials",
    type: "website",
  },
};

export default function StudyMaterialsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
