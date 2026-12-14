import { useState } from "react";
import { ChevronDown, Eye, FileSearch, LockKeyhole, Scale, Sparkles } from "lucide-react";

interface MethodItem {
  title: string;
  body: string;
  icon: typeof FileSearch;
}

const methodItems: MethodItem[] = [
  { title: "Words inside the project", body: "A direct note that an AI tool helped create the project is a strong signal. A story, sprite, or title that simply mentions AI is not.", icon: FileSearch },
  { title: "Names on art and audio", body: "A known image or music generator in an asset filename is a weaker signal. Filenames can be renamed, reused, or wrong.", icon: Eye },
  { title: "Code has no tell-all", body: "Block counts, variable names, and compiler choices do not establish authorship. Sonder leaves them out of its AI signals.", icon: Sparkles },
  { title: "The parts outside the file", body: "A person can build from AI advice without leaving a trace in the project. A scan cannot reconstruct that process or identify an author.", icon: Scale },
  { title: "Where the file goes", body: "Scratch links are read from Scratch in your browser; an uploaded .sb3 file stays in your browser too. This site does not save a shared history of checks.", icon: LockKeyhole },
];

export function MethodologySection() {
  const [open, setOpen] = useState(0);

  return (
    <section id="method" className="relative z-10 max-w-4xl mx-auto px-6 pb-24">
      <div className="text-center"><p className="text-sm uppercase tracking-[0.22em] text-lagoon-blue font-semibold">Inside the scan</p><h2 className="font-display text-4xl md:text-5xl font-semibold mt-2">A number is not a maker.</h2><p className="text-mist mt-3 max-w-2xl mx-auto">Sonder has a short checklist, not a window into someone’s creative process. Here’s what makes the list—and what stays off it.</p></div>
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
