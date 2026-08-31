import Image from "next/image";
import { ExternalLink, Check } from "lucide-react";

// Macros is deployed from its own repository (poojabmadhav/macros) so it can be
// moved off itssolved.ai without touching this site. Only this constant ties them together.
const MACROS_URL = "https://macros.itssolved.ai";

const FEATURES = [
  {
    title: "Say it, don't tap it",
    description:
      "Speak or type a whole meal in one go. It works out the food, the portion, the meal and the date from ordinary sentences.",
    items: [
      "“3 tbsp of low fat cottage cheese”",
      "“coffee with 6oz of 2% milk twice today”",
      "“2 ragi mudde with bassaru for lunch”",
      "“about half a serving of tempeh”",
    ],
  },
  {
    title: "It asks when it isn't sure",
    description:
      "A vague portion or a close match between two foods gets a question with tap-to-answer options, rather than a silent guess.",
    items: ["Portion prompts", "Did-you-mean matching", "One-tap answers", "Edit anything after"],
  },
  {
    title: "Learns the food you actually eat",
    description:
      "Karnataka and South Indian dishes are in from the start. Anything missing, you describe once and it is known from then on.",
    items: ["Ragi mudde", "Bassaru", "Sambar", "Akki rotti", "Bisibelebath", "Kosambari", "Chitranna", "Majjige huli"],
  },
  {
    title: "Goals that are floors and ceilings",
    description:
      "Calories can be a limit while protein and fiber are minimums, so the charts show whether you cleared a floor rather than just how close you got.",
    items: ["At most / at least / target", "Per-macro reference lines", "Unlogged days marked as such", "CSV and JSON export"],
  },
];

export default function MacrosPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2b1d13] via-[#8A5F41] to-[#CCD67F]">
      {/* Hero */}
      <section className="max-w-5xl mx-auto px-4 py-10 md:py-16">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div>
            <span className="text-[10px] tracking-[0.2em] bg-[#CCD67F] text-black px-2.5 py-1 font-bold uppercase">
              Live
            </span>
            <h1 className="text-4xl md:text-5xl font-bold text-white mt-5 mb-3">Macros</h1>
            <p className="text-[10px] tracking-[0.15em] text-[#F3E4C9] uppercase mb-5">
              Voice-first nutrition tracking
            </p>
            <p className="text-white/80 leading-relaxed mb-3">
              Most food trackers make you search a database and tap through portion pickers for
              every single item. Macros takes a sentence instead. You say what you ate and how
              much, and it works out the protein, carbs, fat and fiber.
            </p>
            <p className="text-white/60 text-sm leading-relaxed mb-8">
              Everything stays on your device. No account, no server, no analytics.
            </p>
            <a
              href={MACROS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#F3E4C9] text-[#2b1d13] font-bold px-6 py-3 hover:bg-white transition-colors"
            >
              Open Macros
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          <div className="flex justify-center">
            <div className="bg-[#F3E4C9] p-3 shadow-2xl">
              <Image
                src="/macros-preview.png"
                alt="Macros showing a day's meals, each with the words spoken, the portion in grams, and its macros"
                width={390}
                height={800}
                className="w-full max-w-[300px] h-auto"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-4 py-10 border-t border-[#F3E4C9]/25">
        <h2 className="text-3xl font-bold text-white mb-8">What it does</h2>
        <div className="grid md:grid-cols-2 gap-8">
          {FEATURES.map((feature, i) => (
            <div
              key={i}
              className="p-8 bg-white/90 border border-[#F3E4C9]/40 hover:border-[#F3E4C9] transition-colors backdrop-blur shadow-lg"
            >
              <h3 className="text-xl font-bold text-[#2b1d13] mb-3">{feature.title}</h3>
              <p className="text-[#6B7280] text-sm mb-6">{feature.description}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {feature.items.map((item, j) => (
                  <div key={j} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#8A5F41] shrink-0" />
                    <span className="text-sm text-[#6B7280]">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Install note */}
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <div className="p-6 bg-white/90 border border-[#F3E4C9]/40 backdrop-blur">
          <p className="text-[#2b1d13] text-sm">
            <strong>Add it to your Home Screen.</strong> On iPhone: Share → Add to Home Screen. It
            then runs full screen, works offline, and keeps your log for months — a plain browser
            tab can be cleared by Safari after about a week.
          </p>
        </div>
      </section>
    </div>
  );
}
