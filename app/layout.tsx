import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "FounderReach",
  description: "Your next opportunity starts with the right conversation.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        {children}
        {/* Toast notifications appear here; call toast("...") from any client component. */}
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
