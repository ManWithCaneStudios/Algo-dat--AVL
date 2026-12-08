import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import AudioController from "@/components/AudioController";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "AVL Tutorial",
  description: "Interaktives Tutorial zu AVL-Bäumen",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${nunito.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <AudioController />
      </body>
    </html>
  );
}
