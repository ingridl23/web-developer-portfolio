import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Orbitron, Space_Grotesk } from "next/font/google";
import "./globals.css";

// Las dos son fuentes variables: un solo archivo cubre todos los grosores,
// así que no hace falta pedir cada peso por separado.
const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: "%s | Ingrid Ledesma",
  },
  description: SITE_DESCRIPTION,
  applicationName: "Portfolio de Ingrid Ledesma",
  authors: [{ name: "Ingrid Ledesma", url: SITE_URL }],
  creator: "Ingrid Ledesma",
  keywords: [
    "Ingrid Ledesma",
    "desarrolladora full stack",
    "desarrolladora web",
    "portfolio",
    "Next.js",
    "React",
    "TypeScript",
    "Supabase",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: "/",
    siteName: "Portfolio de Ingrid Ledesma",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/previewPortfolio.png",
        width: 811,
        height: 593,
        alt: "Vista previa del portfolio de Ingrid Ledesma",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: ["/previewPortfolio.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#8b5cf6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${orbitron.variable} ${spaceGrotesk.variable} h-full antialiased bg-background`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
