import Link from "next/link";
import { Newsreader, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const hankenGrotesk = Hanken_Grotesk({
  variable: "--font-hanken-grotesk",
  subsets: ["latin"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata = {
  title: "Bookshelf — Private Reading Room",
  description: "A teaching project for CSE students learning MongoDB CRUD.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${hankenGrotesk.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg text-text font-sans">
        {/* Slim header */}
        <header className="relative z-10 border-b border-line bg-bg/95">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <Link
              href="/"
              className="font-serif text-2xl tracking-tight text-text transition-colors hover:text-brass"
            >
              Book<span className="italic text-brass">shelf</span>
            </Link>

            <Link
              href="/books/new"
              className="inline-flex items-center rounded-[3px] border border-brass px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider text-brass transition-colors hover:bg-brass hover:text-bg"
            >
              Add a book
            </Link>
          </div>
        </header>

        {/* Main page content */}
        <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-6 py-10">
          {children}
        </main>

        {/* Quiet footer */}
        <footer className="relative z-10 border-t border-line">
          <div className="mx-auto max-w-5xl px-6 py-5 font-mono text-[11px] uppercase tracking-widest text-faint">
            Built for learning MongoDB
          </div>
        </footer>

        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#171510",
              color: "#ECE5D6",
              border: "1px solid #2A261E",
              borderRadius: "3px",
              fontFamily: "var(--font-hanken-grotesk), sans-serif",
            },
          }}
        />
      </body>
    </html>
  );
}
