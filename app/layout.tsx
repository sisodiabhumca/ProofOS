import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "ProofOS — Evidence engine for agents",
  description: "Replayable, signed proof bundles for every meaningful agent result."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/" className="brand" aria-label="ProofOS home">
            <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
            <span>ProofOS</span>
          </Link>
          <nav aria-label="Primary navigation">
            <Link href="/">Runs</Link>
            <a href="/api/mcp">MCP</a>
          </nav>
          <span className="system-status"><span /> Evidence engine online</span>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
