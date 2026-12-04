import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Author Login",
  robots: { index: false, follow: true },
  alternates: { canonical: "/author/login" },
};

export default function AuthorLoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
