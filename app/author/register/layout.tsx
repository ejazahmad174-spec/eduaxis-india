import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Author Registration | EduAxis India",
  robots: { index: false, follow: true },
  alternates: { canonical: "/author/register" },
};

export default function AuthorRegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
