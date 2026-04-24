import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  // Hapus baris 'variable' karena kita tidak memerlukannya di cara ini
});

export const metadata: Metadata = {
  title: "PhotoBox — Digital Photo Booth",
  description:
    "Bikin foto lucu & seru! Pilih template, ambil foto, hias, dan download. Photo booth digital yang cute!",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      {/* Masukkan poppins.className langsung ke body */}
      <body className={`${poppins.className} min-h-full flex flex-col bg-[#fff5f9] antialiased`}>
        {children}
      </body>
    </html>
  );
}