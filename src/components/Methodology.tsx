import { useState } from "react";
import { ChevronDown, Eye, FileSearch, LockKeyhole, Scale, Sparkles } from "lucide-react";

interface MethodItem {
  title: string;
  body: string;
  icon: typeof FileSearch;
}

const methodItems: MethodItem[] = [
  { title: "Block structure", body: "Sonder checks whether block IDs match Scratch's usual format. Odd IDs can point to project rewriting, but do not identify why it happened; the scan does not infer authorship from block counts.", icon: FileSearch },
  { title: "Project file marks", body: "The project can name an editor or compiler, but tool fingerprints are not reliable proof of AI use. Sonder does not add AI points for ordinary editor or compression marks.", icon: Scale },
  { title: "Names and titles", body: "A large set of variable and custom-block names written in code-like form counts only as a weak clue. CamelCase by itself is ignored. A title matters only when it directly describes AI help.", icon: Sparkles },
  { title: "Code-making tools", body: "Custom block compilers can leave marks, but using one is not an AI signal by itself. Sonder does not score compiler markers unless there is a specific, verifiable AI-use disclosure.", icon: FileSearch },
  { title: "Artwork and sound", body: "Sonder looks for known generator names in costume and sound filenames. For uploaded .sb3 files, it also checks SVG text for image-tool names; Scratch-link scans cannot inspect those asset contents. It does not judge polish or compare audio waveforms.", icon: Eye },
  { title: "What the creator says", body: "A direct statement that a tool helped make the project is strong evidence. Mentioning AI in a story, title, or character name is not enough.", icon: FileSearch },
  { title: "Earlier projects", body: "Creator history could add context, but Sonder does not fetch or compare a creator's other projects. This part is not included in the score.", icon: LockKeyhole },
  { title: "What this scan cannot see", body: "A project built by hand from AI instructions may leave no machine-readable trace. Sonder's score is its own rounded heuristic, not a probability, a verdict on a person, or another service's score.", icon: Scale },
];

export function MethodologySection() {
  const [open, setOpen] = useState(0);

  return (
    <section id="method" className="relative z-10 max-w-4xl mx-auto px-6 pb-24">
      <div className="text-center"><p className="text-sm uppercase tracking-[0.22em] text-lagoon-blue font-semibold">Inside the scan</p><h2 className="font-display text-4xl md:text-5xl font-semibold mt-2">A number is not a maker.</h2><p className="text-mist mt-3 max-w-2xl mx-auto">Sonder's own checklist looks for a handful of signals in the project file. Some kinds of evidence need tools or history this site does not have, so they are not guessed or scored.</p></div>
      <div className="mt-10 space-y-3">
        {methodItems.map((item, index) => {
          const Icon = item.icon;
          const isOpen = open === index;
          return (
            <div key={item.title} className={`glass-card rounded-2xl overflow-hidden transition-all ${isOpen ? "ring-2 ring-lagoon-blue/20" : ""}`}>
              <button onClick={() => setOpen(isOpen ? -1 : index)} className="w-full flex items-center gap-4 text-left px-5 py-4"><span className="w-10 h-10 rounded-xl bg-lagoon-blue/12 flex items-center justify-center shrink-0"><Icon className="w-5 h-5 text-lagoon-blue" /></span><span className="flex-1 font-semibold">{item.title}</span><ChevronDown className={`w-5 h-5 text-mist transition-transform ${isOpen ? "rotate-180" : ""}`} /></button>
              {isOpen && <div className="px-5 pb-5 pl-[76px] text-sm text-mist leading-relaxed animate-rise">{item.body}</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
