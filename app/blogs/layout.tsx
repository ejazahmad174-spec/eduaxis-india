import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Education, Exam Preparation & Career Guidance Blogs",
  description:
    "Read practical education articles, Bihar exam preparation guidance, financial literacy lessons and career advice for students and teachers.",
  alternates: { canonical: "/blogs" },
  openGraph: {
    title: "Education, Exam Preparation & Career Guidance Blogs | EduAxis India",
    description:
      "Explore useful learning articles, exam guidance, financial literacy and career advice.",
    url: "https://eduaxisindia.com/blogs",
    type: "website",
  },
};

export default function BlogsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
