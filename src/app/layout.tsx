import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { FieldlyProvider } from "@/context/FieldlyContext";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Fieldly — Better data. Out in the field.",
  description:
    "Plan location-aware surveys, collect offline field insights and interviews, and map GIS data with your team.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#EEF3FA",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="min-h-screen antialiased selection:bg-[#DCE8F7] selection:text-[#111318]">
        <FieldlyProvider>{children}</FieldlyProvider>
      </body>
    </html>
  );
}
