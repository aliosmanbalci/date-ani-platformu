import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { WorkspaceProvider } from "@/components/providers/WorkspaceProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin", "latin-ext"],
  variable: "--font-playfair",
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Date & Anı: Birlikte planlayın, sonsuza dek hatırlayın",
    template: "%s · Date & Anı",
  },
  description:
    "Çiftlere özel ortak date planlama ve dijital anı defteri. Fikirleri toplayın, planlayın; gerçekleşen her date'in fotoğraf, video ve notlarını saklayın.",
  applicationName: "Date & Anı",
  appleWebApp: { capable: true, title: "Date & Anı", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#fff8f4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${inter.variable} ${playfair.variable}`}>
      <body>
        <div className="ambient" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <ToastProvider>
          <WorkspaceProvider>{children}</WorkspaceProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
