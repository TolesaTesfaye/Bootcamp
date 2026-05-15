import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { BookOpen, ShieldAlert } from "lucide-react";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center px-4 md:px-6">
          <Link href="/" className="mr-6 flex items-center space-x-2">
            <BookOpen className="h-6 w-6 text-primary" />
            <span className="hidden font-bold sm:inline-block tracking-tight text-lg">
              Bootcamp
            </span>
          </Link>
          <nav className="flex flex-1 items-center space-x-6 text-sm font-medium">
            <Link
              href="/"
              className={`transition-colors hover:text-foreground/80 ${
                location === "/" || location.startsWith("/courses")
                  ? "text-foreground"
                  : "text-foreground/60"
              }`}
            >
              Catalog
            </Link>
          </nav>
          <div className="flex items-center space-x-4">
            <Link
              href="/admin"
              className={`flex items-center gap-2 text-sm font-medium transition-colors hover:text-foreground/80 ${
                location.startsWith("/admin")
                  ? "text-foreground"
                  : "text-foreground/60"
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              Admin
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
