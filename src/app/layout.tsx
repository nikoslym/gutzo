import type { Metadata, Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";
import { SoundToggle } from "@/components/sound-toggle";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
});

export const metadata: Metadata = {
  title: "Gutzo",
  description: "Trust your gut. How close can you get?",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4efe6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full bg-paper font-sans text-ink">
        <SoundToggle />
        {children}
      </body>
    </html>
  );
}
