import { Cormorant_Garamond, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
});
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const figures = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-figures",
});

export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://predict.perennisfons.com"),
  title: {
    default: "Perennis Prediction",
    template: "%s | Perennis Prediction",
  },
  description:
    "Data-driven football and basketball predictions from Perennis Fons Holdings Limited. One source. Many streams.",
  icons: { icon: "/mark-green.png" },
};

export const viewport = {
  themeColor: "#0F3C35",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${figures.variable}`}>
      <body>{children}</body>
    </html>
  );
}
