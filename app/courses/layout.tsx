import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Online Courses for School & Competitive Exams",
  description:
    "Explore subject-wise online courses for school students and competitive exam preparation, with structured lessons and learning resources.",
  alternates: { canonical: "/courses" },
  openGraph: {
    title: "Online Courses for School & Competitive Exams | EduAxis India",
    description:
      "Discover structured subject learning and examination preparation courses.",
    url: "https://www.eduaxisindia.com/courses",
    type: "website",
  },
};

export default function CoursesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
