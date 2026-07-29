import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = {
  title: "Health Dashboard",
  description: "A simple, voice-friendly health tracker for you and your family",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 3, // allow pinch-zoom up to 3x — never lock this for accessibility
  themeColor: "#1d4ed8",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Resolve accessibility prefs server-side, before first paint, so a
  // high-contrast / large-text user never sees a flash of the default
  // theme. This is why it lives in the root layout rather than a client
  // effect — a client-side toggle would be too late for the people who
  // need it most.
  const session = await getServerSession(authOptions);
  let fontSizeScale = 1.0;
  let highContrast = false;

  if (session?.user) {
    const profile = await db.profile.findUnique({
      where: { userId: session.user.id },
      select: { fontSizeScale: true, highContrast: true },
    });
    if (profile) {
      fontSizeScale = profile.fontSizeScale;
      highContrast = profile.highContrast;
    }
  }

  return (
    <html
      lang="en"
      className={highContrast ? "high-contrast" : undefined}
      style={{ fontSize: `${18 * fontSizeScale}px` }}
    >
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
