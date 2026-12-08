import Link from "next/link";
import { Button } from "./ui/button";
import { ArrowRight } from "lucide-react";

const Hero = () => {
  return (
    <section className="relative mx-auto mt-16 mb-10 max-w-3xl space-y-5 px-4 text-center sm:mt-20">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">
        Theme workbench
      </p>
      <h1 className="text-4xl font-semibold tracking-[-0.04em] text-foreground sm:text-5xl md:text-6xl">
        Design a theme that feels like yours
      </h1>

      <p className="mx-auto max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
        Shape the color system, test the details, and export ready-to-use tokens for your next interface.
      </p>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link href="#theme-generator">
          <Button size="lg" className="text-base px-6 py-5">
            <span className="flex items-center gap-2">
              Start designing
              <ArrowRight className="w-4 h-4" />
            </span>
          </Button>
        </Link>
        <Link href="/saved">
          <Button variant="outline" size="lg" className="text-base px-6 py-5">
            Saved themes
          </Button>
        </Link>
      </div>
    </section>
  );
};
export default Hero;
