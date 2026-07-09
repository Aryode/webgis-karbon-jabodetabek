import { Inter } from "next/font/google";
import "./globals.css";

// Mengimpor font Inter dari Google Fonts
const inter = Inter({ 
  subsets: ["latin"], 
  variable: "--font-sans" 
});

export const metadata = {
  title: "Web GIS Karbon | Jabodetabek",
  description: "Dasbor Analitik Estimasi Stok Karbon menggunakan Model GTB",
  icons: {
    icon: [
      { url: '/gisicon.png' },
    ],
    shortcut: '/gisicon.png',
    apple: '/gisicon.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      {/* Memasukkan variabel font dan antialiasing agar teks terlihat sangat tajam */}
      <body className={`${inter.variable} font-sans antialiased bg-slate-50 text-slate-900`}>
        {children}
      </body>
    </html>
  );
}