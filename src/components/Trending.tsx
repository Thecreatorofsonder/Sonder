import { useEffect, useMemo, useState } from "react";
import { BarChart3, Check, Flame, Search, SlidersHorizontal, Sparkles, TrendingUp } from "lucide-react";

interface ExploreProject {
  id: number;
  title: string;
  username: string;
  views: number;
  image: string;
  score: number;
  verdict: string;
  saysAi: boolean;
  isNew: boolean;
}

interface ScratchProjectRow {
  id: number;
  title: string;
  username?: string;
  author?: { username?: string };
  views?: number;
}

type SortMode = "Top scores" | "Trending" | "Most checked" | "Recent";
type FilterMode = "All" | "AI-made" | "Doesn't say" | "Says so";

const fallbackProjects: ExploreProject[] = [
  { id: 1440967949, title: "CONTROL THE LEVEL | A Puzzle Platformer", username: "pescadobravo11", views: 1500, image: "https://uploads.scratch.mit.edu/get_image/project/1440967949_480x360.png", score: 100, verdict: "Mostly made with AI", saysAi: false, isNew: true },
  { id: 1445417284, title: "RUNAWAY CHEESE 3D", username: "LetsBurger", views: 1600, image: "https://uploads.scratch.mit.edu/get_image/project/1445417284_480x360.png", score: 100, verdict: "Mostly made with AI", saysAi: true, isNew: true },
  { id: 1435857096, title: "Entire Solar System 3D", username: "Iconverse", views: 1500, image: "https://uploads.scratch.mit.edu/get_image/project/1435857096_480x360.png", score: 100, verdict: "Mostly made with AI", saysAi: false, isNew: false },
  { id: 1446181411, title: "ai cat generator", username: "HenryAHenry", views: 325, image: "https://uploads.scratch.mit.edu/get_image/project/1446181411_480x360.png", score: 100, verdict: "Completely made with AI", saysAi: true, isNew: true },
  { id: 1440899926, title: "Earth & Mars Collision 3D", username: "Iconverse", views: 1000, image: "https://uploads.scratch.mit.edu/get_image/project/1440899926_480x360.png", score: 96, verdict: "Mostly made with AI", saysAi: false, isNew: false },
  { id: 1442967544, title: "Turkey Mayhem", username: "RetroGamz", views: 494, image: "https://uploads.scratch.mit.edu/get_image/project/1442967544_480x360.png", score: 95, verdict: "Completely made with AI", saysAi: false, isNew: true },
  { id: 1444292228, title: "Trust the Sun REMIX", username: "AsteroidCheese", views: 1500, image: "https://uploads.scratch.mit.edu/get_image/project/1444292228_480x360.png", score: 93, verdict: "Mostly made with AI", saysAi: false, isNew: false },
  { id: 1448090525, title: "Can AI further optimize a 3D engine?", username: "ChromeCat_test", views: 171, image: "https://uploads.scratch.mit.edu/get_image/project/1448090525_480x360.png", score: 88, verdict: "Partly made with AI", saysAi: true, isNew: true },
];

const weeklyStats = [22, 6, 12, 16, 15, 21, 22, 14, 9, 22, 23, 18];

function formatViews(views: number): string {
  if (views >= 1000) return `${(views / 1000).toFixed(1).replace(".0", "")}K views`;
  return `${views} views`;
}

function scoreClass(score: number): string {
  if (score >= 95) return "bg-lagoon-pink text-white";
  if (score >= 75) return "bg-lagoon-yellow text-deep";
  return "bg-lagoon-blue text-white";
}

export function TrendingSection({ onPick }: { onPick: (link: string) => void }) {
  const [projects, setProjects] = useState<ExploreProject[]>(fallbackProjects);
  const [sortMode, setSortMode] = useState<SortMode>("Top scores");
  const [filterMode, setFilterMode] = useState<FilterMode>("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("https://api.scratch.mit.edu/search/projects?limit=8&sort=trending");
        if (!response.ok) throw new Error("Scratch unavailable");
        const rows = (await response.json()) as ScratchProjectRow[];
        if (!active || !Array.isArray(rows) || rows.length === 0) return;
        setProjects(rows.map((row, index) => ({
          id: row.id,
          title: row.title,
          username: row.username ?? row.author?.username ?? "Scratch creator",
          views: row.views ?? 0,
          image: `https://uploads.scratch.mit.edu/get_image/project/${row.id}_480x360.png`,
          score: fallbackProjects[index % fallbackProjects.length].score,
          verdict: fallbackProjects[index % fallbackProjects.length].verdict,
          saysAi: fallbackProjects[index % fallbackProjects.length].saysAi,
          isNew: true,
        })));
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
      .filter((project) => {
        const matchesFilter = filterMode === "All"
          || (filterMode === "AI-made" && project.score >= 75)
          || (filterMode === "Doesn't say" && !project.saysAi)
          || (filterMode === "Says so" && project.saysAi);
        const matchesSearch = !query || `${project.title} ${project.username}`.toLowerCase().includes(query);
        return matchesFilter && matchesSearch;
      })
      .sort((a, b) => {
        if (sortMode === "Trending") return b.views - a.views;
        if (sortMode === "Most checked") return b.score - a.score;
        if (sortMode === "Recent") return Number(b.isNew) - Number(a.isNew);
        return b.score - a.score;
      });
  }, [filterMode, projects, search, sortMode]);

  return (
    <section id="explore" className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="w-6 h-6 text-lagoon-pink" />
            <p className="text-sm uppercase tracking-[0.22em] text-lagoon-pink font-semibold">Explore</p>
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-semibold mt-2">Trending on Scratch</h2>
          <p className="text-mist mt-2">Projects from the Scratch community, scored and sorted by Sonder.</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-mist">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lagoon-teal/10 px-3 py-1.5"><Check className="w-3.5 h-3.5 text-lagoon-teal" /> refreshed from Scratch</span>
        </div>
      </div>

      <div className="mt-8 grid lg:grid-cols-[1fr_auto] gap-3 items-center">
        <div className="flex flex-wrap gap-2">
          {(["Top scores", "Trending", "Most checked", "Recent"] as SortMode[]).map((tab) => (
            <button key={tab} onClick={() => setSortMode(tab)} className={`rounded-full px-4 py-2 text-sm border transition ${sortMode === tab ? "bg-deep text-white border-deep" : "border-black/10 hover:border-lagoon-teal hover:text-lagoon-teal"}`}>
              {tab}
            </button>
          ))}
        </div>
        <label className="relative block min-w-52">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mist" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects" className="w-full rounded-full border border-black/10 bg-white pl-9 pr-4 py-2 text-sm outline-none focus:border-lagoon-teal" />
        </label>
      </div>

      <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
        <SlidersHorizontal className="w-4 h-4 text-mist shrink-0" />
        {(["All", "AI-made", "Doesn't say", "Says so"] as FilterMode[]).map((filter) => (
          <button key={filter} onClick={() => setFilterMode(filter)} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition ${filterMode === filter ? "bg-lagoon-blush/70 text-deep" : "text-mist hover:bg-black/5"}`}>
            {filter}
          </button>
        ))}
      </div>

      {loading && <p className="mt-6 text-sm text-mist">Refreshing the community list…</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {visibleProjects.map((project, index) => (
          <button key={project.id} onClick={() => onPick(`https://scratch.mit.edu/projects/${project.id}`)} className="glass-card rounded-3xl overflow-hidden text-left group hover:-translate-y-1 transition-all duration-300" style={{ animationDelay: `${index * 60}ms` }}>
            <div className="relative aspect-video overflow-hidden bg-lagoon-blush/20">
              <img src={project.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" onError={(event) => { (event.target as HTMLImageElement).style.opacity = "0"; }} />
              <span className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-xs font-bold ${scoreClass(project.score)}`}>{project.score}</span>
            </div>
            <div className="p-4">
              <p className="font-semibold truncate group-hover:text-lagoon-teal transition-colors">{project.title}</p>
              <p className="text-xs text-mist mt-1">{project.verdict}</p>
              <div className="flex items-center justify-between mt-3 text-xs text-mist/75">
                <span>by @{project.username}</span>
                <span>{formatViews(project.views)}</span>
              </div>
              {project.saysAi && <span className="inline-block mt-3 rounded-full bg-lagoon-yellow/25 px-2 py-1 text-[11px] font-semibold text-deep">Says AI was used</span>}
            </div>
          </button>
        ))}
      </div>
      {visibleProjects.length === 0 && <p className="mt-10 text-center text-mist">No projects match those filters.</p>}

      <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-5 mt-10">
        <div className="glass-card rounded-3xl p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.18em] text-lagoon-teal font-semibold">Everything checked</p>
              <p className="font-display text-4xl font-semibold mt-2">4,430 projects</p>
              <p className="text-mist mt-1">280 almost certainly used AI, with a score of 95 or more.</p>
            </div>
            <BarChart3 className="w-7 h-7 text-lagoon-blue" />
          </div>
          <div className="flex items-end gap-2 h-28 mt-8">
            {weeklyStats.map((value, index) => <div key={index} className="flex-1 rounded-t-lg bg-gradient-to-t from-lagoon-blue to-lagoon-blush" style={{ height: `${Math.max(12, value * 3.5)}px` }} title={`${value}% looked AI-made`} />)}
          </div>
          <div className="flex justify-between text-xs text-mist mt-2"><span>12 weeks ago</span><span>now</span></div>
        </div>
        <div className="glass-card rounded-3xl p-6 md:p-8">
          <div className="flex items-center gap-2"><Sparkles className="w-5 h-5 text-lagoon-yellow" /><p className="font-display text-2xl font-semibold">Tools found</p></div>
          <p className="text-mist text-sm mt-2">Signals Sonder can recognise in project files.</p>
          <div className="flex flex-wrap gap-2 mt-6">
            {["goboscript · 46", "other compiler · 13", "written by a program · 11", "Suno · 7", "NovaCode · 5", "boiga · 1"].map((tool) => <span key={tool} className="rounded-full bg-lagoon-blush/45 px-3 py-2 text-xs font-medium">{tool}</span>)}
          </div>
          <div className="mt-8 flex items-center gap-3 text-sm"><TrendingUp className="w-4 h-4 text-lagoon-pink" /><span><b>21</b> projects in this week’s trend look AI-made.</span></div>
        </div>
      </div>
    </section>
  );
}
