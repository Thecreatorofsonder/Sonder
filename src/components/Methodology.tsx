import { useState } from "react";
import { ChevronDown, Eye, FileSearch, LockKeyhole, Scale, Sparkles } from "lucide-react";

interface MethodItem {
  title: string;
  body: string;
  icon: typeof FileSearch;
}

const methodItems: MethodItem[] = [
  { title: "Blocks and scripts", body: "Sonder looks at the structure behind every block: its values, IDs, scripts and patterns. Text written out by a program often leaves different fingerprints from blocks assembled in the editor.", icon: FileSearch },
  { title: "Names, titles and creator notes", body: "Code-like variable names can be a clue when almost every name looks machine-written. A camelCase name on its own does not count, because plenty of Scratch creators use one.", icon: Sparkles },
  { title: "Costumes and sounds", body: "Sonder checks costume metadata, file fingerprints and names associated with image or music generators. A tool fingerprint is evidence, not a verdict by itself.", icon: Eye },
  { title: "What Sonder cannot see", body: "An AI can give instructions while a person drags every block by hand. That project may look hand-made. Sonder weighs evidence; it cannot prove who made something.", icon: Scale },
  { title: "Your file stays private", body: "A dropped .sb3 file is read inside your browser and is not uploaded. A project link is different: the public Scratch file is fetched so it can be analyzed, and only the summary appears in Recently checked.", icon: LockKeyhole },
];

export function MethodologySection() {
  const [open, setOpen] = useState(0);

  return (
    <section id="method" className="relative z-10 max-w-4xl mx-auto px-6 pb-24">
      <div className="text-center"><p className="text-sm uppercase tracking-[0.22em] text-lagoon-blue font-semibold">How Sonder decides</p><h2 className="font-display text-4xl md:text-5xl font-semibold mt-2">Evidence, not accusations.</h2><p className="text-mist mt-3 max-w-2xl mx-auto">The score is a helpful signal for curiosity, not a label for a creator. Here is what it can and cannot tell you.</p></div>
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
