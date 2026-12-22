import { Red_Hat_Display, Instrument_Sans, Spline_Sans_Mono } from "next/font/google";
import "./globals.css";

const redHatDisplay = Red_Hat_Display({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-red-hat-display",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-spline-sans-mono",
  display: "swap",
});

export const metadata = {
  title: "LeadOrbit — Automated Lead Distribution & Provider Management Platform",
  description:
    "LeadOrbit is an automated lead distribution and provider management platform.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${redHatDisplay.variable} ${instrumentSans.variable} ${splineSansMono.variable}`}
    >
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
        />
      </head>
      <body className="bg-light-surface text-light-on-surface font-body antialiased">
        {children}
      </body>
    </html>
  );
}
