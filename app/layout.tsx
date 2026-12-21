import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { Toast } from "@/components/ui/Toast";
import { CursorFollower } from "@/components/motion/CursorFollower";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://kora-skin-gamma.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kora Skin — Calm Botanical Skincare & Daily Wellness",
    template: "%s | Kora Skin",
  },
  description:
    "Small-batch, fragrance-free skincare formulated in Bengaluru for sensitive and everyday skin. Gentle cleansers, Vitamin C serum, ceramide cream, and mineral SPF.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Kora Skin",
    title: "Kora Skin — Calm Botanical Skincare & Daily Wellness",
    description:
      "Fragrance-free daily skincare crafted in small batches in Bengaluru for humid weather and calm skin.",
    images: [
      {
        url: "/images/hero-c15-3d.jpg",
        width: 1344,
        height: 756,
        alt: "Kora Skin C15 Vitamin C Serum floating in golden liquid swirl",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kora Skin — Calm Botanical Skincare & Daily Wellness",
    description:
      "Fragrance-free daily skincare crafted in small batches in Bengaluru for humid weather and calm skin.",
    images: ["/images/hero-c15-3d.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#faf8f4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${cormorant.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-bg text-ink font-sans">
        <StoreProvider>
          <SmoothScroll>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-white"
            >
              Skip to content
            </a>
            <Header />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
            <CartDrawer />
            <Toast />
            <CursorFollower />
          </SmoothScroll>
        </StoreProvider>
      </body>
    </html>
  );
}
