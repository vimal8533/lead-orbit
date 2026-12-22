import "./globals.css";

export const metadata = {
  title: "LeadOrbit — Automated Lead Distribution & Provider Management Platform",
  description:
    "LeadOrbit is an automated lead distribution and provider management platform.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
