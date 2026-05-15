import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { BookOpen, ShieldCheck, Menu, X, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Catalog" },
  ];

  const isActive = (href: string) => {
    if (href === "/") return location === "/" || (location.startsWith("/courses") && !location.startsWith("/admin"));
    return location.startsWith(href);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="container flex h-16 items-center px-4 md:px-6">
          <Link href="/" className="mr-8 flex items-center gap-2 group">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
              <GraduationCap className="h-4 w-4 text-primary" />
            </div>
            <span className="font-extrabold text-lg tracking-tight">
              Boot<span className="text-primary">camp</span>
            </span>
          </Link>

          <nav className="hidden md:flex flex-1 items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  isActive(link.href)
                    ? "text-foreground bg-muted"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }`}
              >
                {link.label}
                {isActive(link.href) && (
                  <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-primary rounded-full" />
                )}
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3 ml-auto">
            <Link href="/admin">
              <Button
                variant={location.startsWith("/admin") ? "default" : "outline"}
                size="sm"
                className="gap-2"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
              </Button>
            </Link>
          </div>

          <button
            className="ml-auto md:hidden p-2 rounded-md hover:bg-muted transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-border/60 bg-background animate-fade-in">
            <nav className="container flex flex-col gap-1 px-4 py-3">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${
                    isActive(link.href)
                      ? "text-foreground bg-muted"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2 px-3 py-2.5 text-sm font-medium rounded-md transition-colors mt-1 ${
                  location.startsWith("/admin")
                    ? "text-primary-foreground bg-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
              </Link>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1 animate-fade-in">{children}</main>

      <footer className="border-t border-border/60 py-6 mt-auto">
        <div className="container px-4 md:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">Bootcamp</span>
          </div>
          <p>Learn. Build. Ship.</p>
        </div>
      </footer>
    </div>
  );
}
