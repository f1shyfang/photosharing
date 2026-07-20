import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Photoflow",
  description: "A calm workspace for sharing post-ready media."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
