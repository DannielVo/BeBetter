import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

import { AppStateProvider } from "@/components/providers/AppStateProvider";
import { SplashScreen } from "@/components/ui/SplashScreen";
import { AuthModal } from "@/components/auth/AuthModal";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const title = "BeBetter";

const description = "AI-Powered English Learning Platform";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className={inter.variable}>
        <body className="font-sans bg-background text-text-primary min-h-screen flex flex-col">
          <AppStateProvider>
            <SplashScreen />
            {children}
            <AuthModal />
          </AppStateProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
