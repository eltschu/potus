import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Home, ArrowLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404: route not found —", location.pathname);
  }, [location.pathname]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6 py-16 text-foreground">
      {/* backdrop */}
      <div className="pointer-events-none absolute inset-0 opacity-60">
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,hsl(var(--primary)/0.08),transparent_60%)]" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-xl text-center">
        <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-2xl border border-border/60 bg-card/60 shadow-lg backdrop-blur">
          <Compass className="h-10 w-10 text-primary" />
        </div>

        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.24em] text-primary">
          Error 404
        </p>
        <h1 className="mb-4 font-serif text-6xl font-bold leading-none tracking-tight text-foreground sm:text-7xl">
          Off the map
        </h1>
        <p className="mx-auto mb-8 max-w-md text-base leading-relaxed text-muted-foreground">
          The page you tried to reach doesn't exist — it may have been moved,
          renamed, or never existed in the first place.
        </p>

        <div className="mb-6 rounded-lg border border-border/50 bg-muted/40 px-4 py-3 text-left font-mono text-xs text-muted-foreground">
          <span className="text-primary">GET</span>{" "}
          <span className="break-all">{location.pathname}</span>
        </div>

        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link to="/">
              <Home className="mr-2 h-4 w-4" />
              Back to home
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="w-full sm:w-auto"
          >
            <Link to="/campaigns">
              <ArrowLeft className="mr-2 h-4 w-4" />
              My campaigns
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
