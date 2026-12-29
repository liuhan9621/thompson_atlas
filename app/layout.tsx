import type { Metadata } from "next";
import { assetPath } from "./config";
import "./globals.css";

export const metadata: Metadata = {
  title: "Thompson Atlas · Properties of F, T and V",
  description: "A searchable catalogue of results about Thompson’s groups F, T and V, with proof attributions, dates and precise references.",
  icons: { icon: assetPath("/favicon.svg?v=3") }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
