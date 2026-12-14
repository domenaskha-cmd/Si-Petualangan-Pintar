import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Fredoka, Nunito } from "next/font/google";
import AvatarLibrary from "@/components/AvatarLibrary";
import "./globals.css";
import "./explorer.css";
import "./studio.css";

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Si Petualangan Pintar • Game Belajar Petualangan 3D SD",
  description:
    "Aplikasi belajar game petualangan kota terbuka 3D ramah anak SD (Kelas 1 sampai Kelas 6) dengan 6 avatar 3D, 6 dunia, 60 misi kuis numerasi & literasi, serta save otomatis!",
  icons: {
    icon: "/compass.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f8f9f5",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${fredoka.variable} ${nunito.variable}`}>
      <body className="font-sans bg-sky-300 text-slate-900 antialiased overflow-x-hidden">
        <AvatarLibrary/>
        {children}
      </body>
    </html>
  );
}
