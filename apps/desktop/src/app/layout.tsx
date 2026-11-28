import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Outfit } from "next/font/google";
import { APP_THEME_COLOR } from "@/lib/app-theme";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const themeScript = `(function(){try{var t=localStorage.getItem("shachi-theme")||localStorage.getItem("pengudeck-theme");document.documentElement.dataset.theme=t==="light"?"light":"dark";}catch(e){document.documentElement.dataset.theme="dark";}})();`;

const platformScript = `(function(){try{var d=document.documentElement;d.dataset.platform=/Mac/.test(navigator.userAgent)||/Mac/.test(navigator.platform)?"macos":"other";d.dataset.native=window.isTauri?"true":"false";}catch(e){}})();`;

export const metadata: Metadata = {
  applicationName: "Shachi",
  title: {
    default: "Shachi — SSH Command Deck",
    template: "%s · Shachi",
  },
  description:
    "Shachi is an SSH command deck for remote Linux: terminals, files, databases, Docker, Kubernetes, and monitoring in one desktop app.",
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: APP_THEME_COLOR,
  colorScheme: "dark light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${inter.variable} ${jetBrainsMono.variable} ${outfit.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: platformScript }} />
      </head>
      <body className="h-dvh overflow-hidden antialiased">{children}</body>
    </html>
  );
}
