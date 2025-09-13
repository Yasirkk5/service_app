import "./globals.css";
import type { Metadata } from "next";
import { TicketsProvider } from "@/context/TicketsContext";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Field Service | Tickets",
  description: "Create, assign, and close service tickets",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const mode = process.env.NEXT_PUBLIC_MODE || "";
  const isCorporate = mode.toLowerCase() === "corporate";
  return (
    <html lang="en">
      <body className={isCorporate ? "mode-corporate" : undefined}>
        <TicketsProvider>
          <header className="navbar">
            <div className="navbar-inner container">
              <Navbar />
            </div>
          </header>
          <main className="container" style={{ paddingTop: 16 }}>
            {children}
          </main>
          <footer>
            Field Service App • Demo UI • {new Date().getFullYear()}
          </footer>
        </TicketsProvider>
      </body>
    </html>
  );
}
