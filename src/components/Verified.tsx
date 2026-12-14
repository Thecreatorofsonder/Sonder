import { useState } from "react";
import { BadgeCheck, ExternalLink, Heart, ShieldCheck } from "lucide-react";

interface VerifiedProject {
  id: number;
  title: string;
  creator: string;
  image: string;
  kind: "Human review label" | "AI review label";
  views: string;
  loves: number;
}

const verifiedProjects: VerifiedProject[] = [
  { id: 1393487870, title: "Team Aftershock Logo and Thumbnail", creator: "krishnadyade_tutor", image: "https://uploads.scratch.mit.edu/get_image/project/1393487870_480x360.png", kind: "AI review label", views: "10", loves: 0 },
  { id: 1448868254, title: "[Cannon-Golf] | #games #all", creator: "amvidanPRO", image: "https://uploads.scratch.mit.edu/get_image/project/1448868254_480x360.png", kind: "AI review label", views: "128", loves: 10 },
  { id: 1375753879, title: "MOVE 20 STEPS by Otomata Labs", creator: "AArt1256", image: "https://uploads.scratch.mit.edu/get_image/project/1375753879_480x360.png", kind: "Human review label", views: "1.9K", loves: 339 },
  { id: 1240406989, title: "✦ INEVITABLE ✦", creator: "-thunderous", image: "https://uploads.scratch.mit.edu/get_image/project/1240406989_480x360.png", kind: "Human review label", views: "3.3K", loves: 492 },
  { id: 1318302718, title: "✦ AFTERGLOW ✦", creator: "-thunderous", image: "https://uploads.scratch.mit.edu/get_image/project/1318302718_480x360.png", kind: "Human review label", views: "1.6K", loves: 318 },
  { id: 746979790, title: "flap", creator: "PersonPersonson", image: "https://uploads.scratch.mit.edu/get_image/project/746979790_480x360.png", kind: "Human review label", views: "1.6K", loves: 60 },
];

type VerificationFilter = "All" | "Human review label" | "AI review label";

export function VerifiedSection({ onPick }: { onPick: (link: string) => void }) {
  const [filter, setFilter] = useState<VerificationFilter>("All");
  const [link, setLink] = useState("");
  const visible = filter === "All" ? verifiedProjects : verifiedProjects.filter((project) => project.kind === filter);

  return (
    <section id="verified" className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">
        <div>
          <div className="flex items-center gap-2"><BadgeCheck className="w-6 h-6 text-lagoon-teal" /><p className="text-sm uppercase tracking-[0.22em] text-lagoon-teal font-semibold">Separate review notes</p></div>
          <h2 className="font-display text-4xl md:text-5xl font-semibold mt-2">Labels beside the scan</h2>
          <p className="text-mist mt-2 max-w-xl">These review labels are separate from Sonder’s automated check. They offer context, not proof of how a project was made.</p>
        </div>
        <div className="flex gap-2">
          {(["All", "Human review label", "AI review label"] as VerificationFilter[]).map((tab) => <button key={tab} onClick={() => setFilter(tab)} className={`rounded-full px-3 py-2 text-xs border transition ${filter === tab ? "bg-deep text-white border-deep" : "border-black/10 hover:border-lagoon-teal"}`}>{tab === "All" ? tab : tab.replace(" review label", "")}</button>)}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
        {visible.map((project, index) => (
          <article key={project.id} className="glass-card rounded-3xl overflow-hidden animate-rise" style={{ animationDelay: `${index * 70}ms` }}>
            <button onClick={() => onPick(`https://scratch.mit.edu/projects/${project.id}`)} className="block w-full aspect-video overflow-hidden bg-lagoon-blush/20 group">
              <img src={project.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
            </button>
            <div className="p-5">
              <div className="flex items-start justify-between gap-2"><h3 className="font-semibold leading-snug">{project.title}</h3><ShieldCheck className={`w-5 h-5 shrink-0 ${project.kind === "AI review label" ? "text-lagoon-pink" : "text-lagoon-teal"}`} /></div>
              <p className={`inline-block mt-3 rounded-full px-2.5 py-1 text-xs font-semibold ${project.kind === "AI review label" ? "bg-lagoon-pink/15 text-lagoon-pink" : "bg-lagoon-teal/15 text-lagoon-teal"}`}>{project.kind === "AI review label" ? "AI-assisted" : "Human-made"}</p>
              <div className="flex items-center justify-between text-xs text-mist mt-4"><span>by @{project.creator}</span><span className="flex items-center gap-2"><span>{project.views} views</span><span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5" />{project.loves}</span></span></div>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-8 rounded-3xl bg-lagoon-blush/35 border border-lagoon-pink/15 p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-5">
        <div className="flex-1"><p className="font-display text-2xl font-semibold">Have a project in mind?</p><p className="text-sm text-mist mt-1">Bring its Scratch address back to the checker for a closer look.</p></div>
        <div className="flex w-full md:w-auto gap-2"><input value={link} onChange={(event) => setLink(event.target.value)} placeholder="Paste a Scratch address" className="min-w-0 flex-1 md:w-56 rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-lagoon-pink" /><button onClick={() => { if (link.trim()) onPick(link); }} className="ripple-btn rounded-2xl bg-lagoon-pink px-4 py-3 text-sm font-semibold text-white">Open checker</button></div>
      </div>

      <div className="flex justify-center mt-6"><a href="https://scratch.mit.edu/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-mist hover:text-lagoon-teal transition-colors">Visit the Scratch studio <ExternalLink className="w-4 h-4" /></a></div>
    </section>
  );
}
