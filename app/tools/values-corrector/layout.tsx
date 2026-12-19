import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  alternates: { canonical: null },
  openGraph: null,
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
