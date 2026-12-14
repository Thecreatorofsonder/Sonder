import { useEffect, useMemo, useState } from "react";
import { Check, Flame, Search, TrendingUp } from "lucide-react";

interface ExploreProject {
  id: number;
  title: string;
  username: string;
  views: number;
  image: string;
}

interface ScratchProjectRow {
  id: number;
  title: string;
  username?: string;
  author?: { username?: string };
  views?: number;
}

type SortMode = "Trending" | "Most viewed";

const fallbackProjects: ExploreProject[] = [
  { id: 1440967949, title: "CONTROL THE LEVEL | A Puzzle Platformer", username: "pescadobravo11", views: 1500, image: "https://uploads.scratch.mit.edu/get_image/project/1440967949_480x360.png" },
  { id: 1445417284, title: "RUNAWAY CHEESE 3D", username: "LetsBurger", views: 1600, image: "https://uploads.scratch.mit.edu/get_image/project/1445417284_480x360.png" },
  { id: 1435857096, title: "Entire Solar System 3D", username: "Iconverse", views: 1500, image: "https://uploads.scratch.mit.edu/get_image/project/1435857096_480x360.png" },
  { id: 1446181411, title: "ai cat generator", username: "HenryAHenry", views: 325, image: "https://uploads.scratch.mit.edu/get_image/project/1446181411_480x360.png" },
  { id: 1440899926, title: "Earth & Mars Collision 3D", username: "Iconverse", views: 1000, image: "https://uploads.scratch.mit.edu/get_image/project/1440899926_480x360.png" },
  { id: 1442967544, title: "Turkey Mayhem", username: "RetroGamz", views: 494, image: "https://uploads.scratch.mit.edu/get_image/project/1442967544_480x360.png" },
  { id: 1444292228, title: "Trust the Sun REMIX", username: "AsteroidCheese", views: 1500, image: "https://uploads.scratch.mit.edu/get_image/project/1444292228_480x360.png" },
  { id: 1448090525, title: "Can AI further optimize a 3D engine?", username: "ChromeCat_test", views: 171, image: "https://uploads.scratch.mit.edu/get_image/project/1448090525_480x360.png" },
];

function formatViews(views: number): string {
  if (views >= 1000) return `${(views / 1000).toFixed(1).replace(".0", "")}K views`;
  return `${views} views`;
}

export function TrendingSection({ onPick }: { onPick: (link: string) => void }) {
  const [projects, setProjects] = useState<ExploreProject[]>(fallbackProjects);
  const [sortMode, setSortMode] = useState<SortMode>("Trending");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("https://api.scratch.mit.edu/search/projects?limit=8&sort=trending");
        if (!response.ok) throw new Error("Scratch unavailable");
        const rows = (await response.json()) as ScratchProjectRow[];
        if (!active || !Array.isArray(rows) || rows.length === 0) return;
        setProjects(rows.map((row) => ({
          id: row.id,
          title: row.title,
          username: row.username ?? row.author?.username ?? "Scratch creator",
          views: row.views ?? 0,
          image: `https://uploads.scratch.mit.edu/get_image/project/${row.id}_480x360.png`,
        })));
        setIsLive(true);
      } catch {
        // Curated fallback keeps Explore useful when Scratch is unavailable.
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const visibleProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects
      .filter((project) => !query || `${project.title} ${project.username}`.toLowerCase().includes(query))
      .sort((a, b) => {
        if (sortMode === "Most viewed") return b.views - a.views;
        return 0;
      });
  }, [projects, search, sortMode]);

  return (
    <section id="explore" className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="w-6 h-6 text-lagoon-pink" />
            <p className="text-sm uppercase tracking-[0.22em] text-lagoon-pink font-semibold">Scratch, in motion</p>
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-semibold mt-2">A window onto new projects</h2>
          <p className="text-mist mt-2">Pick something to inspect. Sonder does not assign a score until you ask it to check.</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-mist">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lagoon-teal/10 px-3 py-1.5">
            <Check className="w-3.5 h-3.5 text-lagoon-teal" /> {isLive ? "live from Scratch" : "saved picks · not live"}
          </span>
        </div>
      </div>

      <div className="mt-8 grid lg:grid-cols-[1fr_auto] gap-3 items-center">
        <div className="flex flex-wrap gap-2">
          {(["Trending", "Most viewed"] as SortMode[]).map((tab) => (
            <button key={tab} onClick={() => setSortMode(tab)} className={`rounded-full px-4 py-2 text-sm border transition ${sortMode === tab ? "bg-deep text-white border-deep" : "border-black/10 hover:border-lagoon-teal hover:text-lagoon-teal"}`}>
              {tab}
            </button>
          ))}
        </div>
        <label className="relative block min-w-52">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mist" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a title or creator" className="w-full rounded-full border border-black/10 bg-white pl-9 pr-4 py-2 text-sm outline-none focus:border-lagoon-teal" />
        </label>
      </div>

      {loading && <p className="mt-6 text-sm text-mist">Asking Scratch for its latest list…</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {visibleProjects.map((project, index) => (
          <button key={project.id} onClick={() => onPick(`https://scratch.mit.edu/projects/${project.id}`)} className="glass-card rounded-3xl overflow-hidden text-left group hover:-translate-y-1 transition-all duration-300" style={{ animationDelay: `${index * 60}ms` }}>
            <div className="relative aspect-video overflow-hidden bg-lagoon-blush/20">
              <img src={project.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" onError={(event) => { (event.target as HTMLImageElement).style.opacity = "0"; }} />
              <span className="absolute top-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-deep">Not scanned</span>
            </div>
            <div className="p-4">
              <p className="font-semibold truncate group-hover:text-lagoon-teal transition-colors">{project.title}</p>
              <div className="flex items-center justify-between mt-3 text-xs text-mist/75">
                <span>by @{project.username}</span>
                <span>{formatViews(project.views)}</span>
              </div>
              <span className="inline-block mt-3 text-xs font-semibold text-lagoon-teal">Inspect this project →</span>
            </div>
          </button>
        ))}
      </div>
      {visibleProjects.length === 0 && <p className="mt-10 text-center text-mist">No titles or creators match that search.</p>}

      <div className="glass-card rounded-3xl p-6 md:p-8 mt-10">
        <div className="flex items-center gap-2"><TrendingUp className="w-5 h-5 text-lagoon-pink" /><p className="font-display text-2xl font-semibold">No score before the scan</p></div>
        <p className="text-mist text-sm mt-2">A project’s popularity or title is not evidence. Each result comes from a check you start.</p>
      </div>
    </section>
  );
}
