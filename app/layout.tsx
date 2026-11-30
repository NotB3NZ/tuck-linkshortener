import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tuck — A little link goes a long way",
  description: "Tuck your long links into something a little smaller. Paste, shorten, and share. No account needed.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
