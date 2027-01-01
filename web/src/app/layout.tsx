import type { Metadata, Viewport } from "next";
import { Raleway } from "next/font/google";
import "./globals.css";

const raleway = Raleway({
  variable: "--font-raleway",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Nexo Brasil | Painel de indicadores municipais",
  description:
    "Compare saneamento, educação, saúde e gestão fiscal entre os 5.570 municípios brasileiros, com dados oficiais do IBGE, INEP e FIRJAN.",
};

export const viewport: Viewport = {
  themeColor: "#071D41",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${raleway.variable} h-full antialiased`}>
      <body className="h-full bg-bg font-sans text-fg">{children}</body>
    </html>
  );
}
