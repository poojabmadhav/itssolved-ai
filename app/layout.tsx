import type { Metadata } from "next";
import { Inter, Caveat } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const inter = Inter({ subsets: ["latin"] });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });

const SITE_TITLE = "ItsSolved.ai: AI Tools & Solutions";
const SITE_DESCRIPTION = "Portfolio of AI-powered tools designed to solve real problems.";
const SITE_URL = "https://itssolved.ai";

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  applicationName: "ItsSolved.ai",
  authors: [{ name: "Pooja", url: SITE_URL }],
  creator: "Pooja",
  publisher: "ItsSolved.ai",
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "ItsSolved.ai",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    // Next.js auto-generates these from app/icon.tsx, but declare explicitly
    // so the metadata object alone is sufficient for tools that read it.
    icon: "/icon",
    shortcut: "/icon",
    apple: "/icon",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} ${caveat.variable} text-[#000000] antialiased min-h-screen flex flex-col`}>
        <Navbar />
        <main className="flex-1 flex flex-col">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
