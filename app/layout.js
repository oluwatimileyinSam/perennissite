import { Anton, Fira_Sans } from "next/font/google";
import "./globals.css";

// Anton: tall scoreboard numerals for chances, odds and headings.
// Fira Sans: clear at small sizes, with even-width figures for tables.
const display = Anton({
  subsets: ["latin", "latin-ext"],
  weight: ["400"],
  display: "swap",
  variable: "--font-display",
});
const body = Fira_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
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

export const viewport = { themeColor: "#07152B" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
