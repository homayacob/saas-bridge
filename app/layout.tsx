import type { Metadata, Viewport } from "next";
import { VoiceAssistant } from "@/components/voice-assistant";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"], display: "swap" });
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hoelia · Satış Kiti",
  description:
    "Kategori ekipleri için: ürün linkini canlı fiyat, stok ve müşteri sesiyle kaynaklı bir Satış Kiti'ne ve şeffaf bir fiyat kararına çevirir.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${inter.variable} ${playfair.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-page text-ink">
        {children}
        <VoiceAssistant />
      </body>
    </html>
  );
}
