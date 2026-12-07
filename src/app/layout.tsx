import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { FieldlyProvider } from "@/context/FieldlyContext";
import { PwaProvider } from "@/components/PwaProvider";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Fieldly — Better data. Out in the field.",
  description:
    "Plan location-aware surveys, collect offline field insights, and map GIS data with your team.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Fieldly",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EEF3FA" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('fieldly_appearance');var m=(s==='light'||s==='dark'||s==='system')?s:'dark';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[#DCE8F7] selection:text-[#111318] dark:selection:bg-[#1e3a5f] dark:selection:text-[#f5f7fb]">
        <div className="fieldly-starfield" aria-hidden="true" />
        <PwaProvider>
          <FieldlyProvider>{children}</FieldlyProvider>
        </PwaProvider>
      </body>
    </html>
  );
}
