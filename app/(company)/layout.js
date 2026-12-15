import { Cormorant_Garamond } from "next/font/google";
import "./company.css";

// perennisfons.com keeps the holding company's own green, gold and cream.
const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["600"], style: ["normal", "italic"], display: "swap", variable: "--font-serif" });

export default function CompanyLayout({ children }) {
  return <div className={`co ${serif.variable}`}>{children}</div>;
}
