import type { Metadata, Viewport } from "next";
import { Cinzel, Cormorant_Garamond, IM_Fell_English } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-cinzel",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const fell = IM_Fell_English({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-fell",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "My Fort Diaries — A Maratha Heritage Atlas",
    template: "%s · My Fort Diaries",
  },
  description:
    "A personal museum of the forts of Maharashtra: an antique map, researched Maratha history, virtual fort tours, and a diary of memories kept at each rampart.",
  keywords: [
    "Maharashtra forts",
    "Maratha history",
    "Raigad",
    "Rajgad",
    "Pratapgad",
    "fort trekking",
    "heritage",
  ],
  openGraph: {
    title: "My Fort Diaries",
    description: "An antique map of Maharashtra's forts, and the memories kept inside them.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#1a100d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${cinzel.variable} ${cormorant.variable} ${fell.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-ink-deep">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
