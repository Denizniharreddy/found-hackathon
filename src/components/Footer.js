import { Lock } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/90 bg-white/85 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <h3 className="font-geometric text-lg font-extrabold leading-none text-slate-900">
            Found
          </h3>
          <p className="mt-1.5 text-xs text-slate-600">
            AI-Powered Lost &amp; Found Platform
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-600/25 bg-emerald-50 px-3 py-1.5 font-mono font-medium text-emerald-800">
            <Lock className="h-3.5 w-3.5 text-emerald-600" />
            Privacy-First Approximate Locations
          </span>
          <span className="font-mono text-slate-600">
            Hackathon Prototype &bull; Built Step by Step
          </span>
        </div>
      </div>
    </footer>
  );
}
