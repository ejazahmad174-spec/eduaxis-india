import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Education Blogs, Exam Preparation & Career Guidance",
  description:
    "Read practical education articles, exam preparation guidance, financial literacy lessons and career advice for students and teachers in India.",
  alternates: { canonical: "/blogs" },
  openGraph: {
    title: "Education Blogs, Exam Preparation & Career Guidance",
    description:
      "Useful learning resources, exam guidance and career advice for students and teachers.",
    url: "https://eduaxisindia.com/blogs",
    type: "website",
  },
};

export default function BlogsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
