import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.premiumstorekathua.shop"),
  title: "₹50,00,000 Loan. 1 Son. 1 Mission. | Mission 50 Lakh",
  description:
    "Join the journey to help Shivam Gupta (Kathua, J&K) repay his family's ₹50 lakh loan. Every rupee counts. 100% transparent.",
  keywords: ["donation", "crowdfunding", "loan", "help", "mission", "support", "India", "Mission 50 Lakh"],
  icons: {
    icon: "/donation/logo.png",
    apple: "/donation/logo.png",
  },
  openGraph: {
    title: "₹50,00,000 Loan. 1 Son. 1 Mission. | Mission 50 Lakh",
    description: "Join the journey to help Shivam Gupta repay his family's ₹50 lakh loan.",
    type: "website",
    locale: "en_IN",
    images: ["/donation/logo.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0B1D2A",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://irdcsjgvgwmgqqecnonw.supabase.co" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://irdcsjgvgwmgqqecnonw.supabase.co" />
      </head>
      <body>{children}</body>
    </html>
  );
}
