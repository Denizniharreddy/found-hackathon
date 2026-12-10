import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  ArrowRight,
  Smartphone,
  MessageSquare,
  MapPin,
} from "lucide-react";
import FoundWorkspace from "@/components/FoundWorkspace";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Tag Your Belonging",
    description:
      "Register an item on Found to get a revocable random link, write it to an NFC sticker, and keep a backup QR label.",
    icon: Smartphone,
  },
  {
    step: "02",
    title: "Tap Opens Item Page",
    description:
      "Anyone who finds it taps the NFC tag (or scans the QR code) to view only safe item details and message you privately.",
    icon: MessageSquare,
  },
  {
    step: "03",
    title: "Safe Public Handoff",
    description:
      "Reply inside Found's private inbox, agree on a public meeting spot, and never expose your phone, email, or home address.",
    icon: ShieldCheck,
  },
];

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-md px-5 py-3 font-mono text-sm transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export default function Home() {
  return (
    <div className="flex flex-col text-slate-900">
      {/* Hero Section */}
      <section className="border-b border-slate-200/80">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:px-8">
          {/* Hero Copy: Page Title as Primary Brand Element */}
          <div className="min-w-0 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-md border border-emerald-600/30 bg-emerald-50/90 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-800">
              <span>NFC Tap Recovery &bull; Private In-App Messaging</span>
            </div>

            <h1 className="mt-4 text-6xl font-black leading-none tracking-tight text-slate-950 sm:text-7xl lg:text-[5rem]">
              Found<span className="text-emerald-600">.</span>
            </h1>

            <h2 className="mt-4 max-w-2xl text-2xl font-extrabold leading-snug text-slate-900 sm:text-3xl">
              Tap an NFC tag, message the owner{" "}
              <span className="text-emerald-700 underline decoration-emerald-400/70 decoration-2 underline-offset-4">
                privately on Found
              </span>
              , and arrange a safe handoff.
            </h2>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-[15px]">
              Protect belongings with revocable NFC and backup QR tags. Finders
              never see your phone number, email, or exact location—only a
              safe item page with private in-app chat.
            </p>

            {/* Primary Call-to-Actions */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                href="#tags"
                className={`${BUTTON_BASE} bg-emerald-600 font-semibold text-white shadow-sm hover:bg-emerald-700 hover:shadow-md`}
              >
                Create NFC / QR Tag
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#inbox"
                className={`${BUTTON_BASE} border border-emerald-600/45 bg-white/90 font-semibold text-emerald-800 shadow-xs hover:border-emerald-600 hover:bg-emerald-50 hover:shadow-sm`}
              >
                <MessageSquare className="h-4 w-4" />
                Private Inbox
              </a>
              <a
                href="#map"
                className={`${BUTTON_BASE} border border-slate-300 bg-white/90 font-medium text-slate-800 shadow-xs hover:border-emerald-600/45 hover:bg-emerald-50/70 hover:text-emerald-900 hover:shadow-sm`}
              >
                <MapPin className="h-4 w-4 text-emerald-600" />
                Browse Map
              </a>
            </div>
          </div>

          {/* Right Hero Card: Core NFC -> Message -> Handoff Flow */}
          <div className="min-w-0 lg:col-span-5">
            <div className="liquid-glass rounded-lg p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-4">
                <div className="min-w-0">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Core Recovery Flow
                  </span>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                    NFC Tap to Safe Handoff
                  </h2>
                </div>
                <span className="shrink-0 rounded-md border border-emerald-600/35 bg-emerald-600 px-2.5 py-1 font-mono text-xs font-bold text-white">
                  Privacy First
                </span>
              </div>

              <div className="mt-4 space-y-2.5 font-mono text-xs sm:text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200/90 bg-white/85 px-3.5 py-2.5">
                  <span className="text-slate-600">1. Tap NFC / Scan QR</span>
                  <span className="font-semibold text-slate-900">
                    Opens safe item page
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200/90 bg-white/85 px-3.5 py-2.5">
                  <span className="text-slate-600">2. Message Owner</span>
                  <span className="font-semibold text-emerald-800">
                    Private in-app inbox
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200/90 bg-white/85 px-3.5 py-2.5">
                  <span className="text-slate-600">3. In-Person Handoff</span>
                  <span className="font-semibold text-slate-900">
                    Public spot, zero leaks
                  </span>
                </div>
              </div>

              <div className="mt-5 rounded-md border border-emerald-600/30 bg-emerald-50/85 p-3.5">
                <div className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div className="min-w-0 text-xs leading-relaxed text-slate-700">
                    <p className="font-semibold text-emerald-900">
                      Try the Sample NFC Item Page
                    </p>
                    <p className="mt-1 text-slate-700">
                      Preview what a finder sees after tapping a tag—safe item
                      details and a private <strong>Message owner</strong>{" "}
                      action.
                    </p>
                    <Link
                      href="/recover/demo-tag-backpack-7c3e9a1b"
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 font-mono text-xs font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                    >
                      Simulate NFC Tap
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Workspace: NFC Tags -> Private Inbox -> Optional Reports & Map */}
      <FoundWorkspace />

      {/* How It Works Summary */}
      <section
        id="how-it-works"
        className="scroll-mt-24 border-t border-slate-200/80 bg-white/75 py-14 backdrop-blur-xs"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
              How Found Works
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-950 sm:text-4xl">
              Three steps to safe recovery
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex flex-col rounded-lg border border-slate-200/90 bg-white p-6 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-600/40 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-md border border-emerald-600/25 bg-emerald-50 text-emerald-700">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-700">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-xl font-extrabold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
