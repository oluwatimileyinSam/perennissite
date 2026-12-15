import { Barlow_Condensed, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

// Barlow Condensed reads like a scoreboard and keeps long fixture names on
// one line. IBM Plex Sans is built for data and lines up odds in columns.
const display = Barlow_Condensed({
  subsets: ["latin", "latin-ext"],
  weight: ["600"],
  display: "swap",
  variable: "--font-display",
});
const body = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-body",
});

export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://predict.perennisfons.com"),
  title: { default: "Perennis Prediction", template: "%s | Perennis Prediction" },
  description:
    "Football and basketball picks with the chance of winning on every one, and a public record of every result.",
  icons: { icon: "/mark-gold.png", apple: "/mark-gold.png" },
  openGraph: {
    title: "Perennis Prediction",
    description: "Every pick comes with its chance. Every result stays on the record.",
    images: ["/share.png"],
  },
};

export const viewport = { themeColor: "#0E1B2E" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
