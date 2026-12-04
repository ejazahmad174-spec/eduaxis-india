import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Online Courses for Students & Competitive Exams",
  description:
    "Explore structured online courses, subject-wise learning and exam preparation resources for school students and competitive examination aspirants.",
  alternates: { canonical: "/courses" },
  openGraph: {
    title: "Online Courses for Students & Competitive Exams | EduAxis India",
    description:
      "Discover structured learning courses for academic and competitive examinations.",
    url: "https://eduaxisindia.com/courses",
    type: "website",
  },
};

export default function CoursesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
