import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Upload, Link2, Droplets, Sparkles, ShieldCheck, AlertTriangle, X, Flag, Download } from "lucide-react";
import { TrendingSection } from "@/components/Trending";
import { VerifiedSection } from "@/components/Verified";
import { MethodologySection } from "@/components/Methodology";
import { RippleCanvas } from "@/components/RippleCanvas";
import { analyzeProjectJson, analyzeZipBytes, extractProjectId, VERDICTS, type AnalysisResult } from "@/lib/analyzer";
import { supabase } from "@/lib/supabase";

const STEPS = [
  { label: "Opening the project", detail: "Preparing its saved data." },
  { label: "Reading project text", detail: "Looking for direct AI-use clues." },
  { label: "Checking asset names", detail: "Matching known generator markers." },
  { label: "Gathering the clues", detail: "Putting the evidence in view." },
];

interface RecentCheck {
  id: string;
  project_id: string;
  title: string | null;
  source: string;
  score: number;
  verdict: string;
  created_at: string;
}

function ReportCard({
  result,
  recordId,
  onReset,
}: {
  result: AnalysisResult;
  recordId: string | null;
  onReset: () => void;
}) {
  const [displayed, setDisplayed] = useState(0);
  const [disputed, setDisputed] = useState(false);
  const verdict = VERDICTS[result.verdictIndex];
  const circumference = 2 * Math.PI * 52;
  const [dashTo, setDashTo] = useState(circumference);

  useEffect(() => {
    const start = performance.now();
    const dur = 1400;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayed(Math.round(result.score * eased));
      setDashTo(circumference * (1 - (result.score / 100) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [result.score, circumference]);

  const dispute = async () => {
    if (recordId && supabase) {
      await supabase.from("scratch_checks").delete().eq("id", recordId);
    }
    setDisputed(true);
  };

  return (
    <div className="glass-card rounded-3xl p-6 md:p-8 animate-rise">
      <div className="flex flex-col md:flex-row items-center gap-8">
        <div className="relative shrink-0">
          <svg width="140" height="140" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(24,50,79,0.12)" strokeWidth="9" />
            <circle
              cx="60" cy="60" r="52" fill="none" strokeLinecap="round" strokeWidth="9"
              stroke="url(#scoreGrad)"
              strokeDasharray={circumference}
              strokeDashoffset={dashTo}
              transform="rotate(-90 60 60)"
            />
            <defs>
              <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00c8a4" />
                <stop offset="55%" stopColor="#438bff" />
                <stop offset="100%" stopColor="#ff4f79" />
              </linearGradient>
            </defs>
            <text x="60" y="58" textAnchor="middle" fill="#18324f" fontSize="30" fontWeight="700" fontFamily="Outfit">{displayed}</text>
            <text x="60" y="78" textAnchor="middle" fill="#637187" fontSize="10" fontFamily="Outfit">of 100</text>
          </svg>
        </div>
        <div className="flex-1 text-center md:text-left">
          <p className="font-display text-2xl md:text-3xl font-semibold">{verdict.label}</p>
          <p className="mt-1 text-mist">{verdict.blurb}</p>
          <p className="mt-2 text-sm text-mist">
            Signal score: <span className="text-foam font-semibold">{result.score}/100</span>. A heuristic, not a probability.
          </p>
          <p className="mt-1 text-xs text-mist/80">
            A low score means no specific signal was found; it does not prove the project was made by hand.
          </p>
          <div className="mt-3 space-y-1.5 text-left">
            {([
              { label: "Code", value: result.breakdown.code, color: "bg-lagoon-teal" },
              { label: "Costumes", value: result.breakdown.costumes, color: "bg-lagoon-green" },
              { label: "Sounds", value: result.breakdown.sounds, color: "bg-lagoon-blue" },
            ]).map((row) => (
              <div key={row.label} className="flex items-center gap-2 text-xs text-mist">
                <span className="w-16 text-right shrink-0">{row.label}</span>
                <div className="flex-1 h-2 rounded-full bg-deep-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color} transition-all duration-1000`}
                    style={{ width: `${Math.round(row.value * 100)}%` }}
                  />
                </div>
                <span className="w-10 shrink-0 text-mist/60">{Math.round(row.value * 100)}%</span>
              </div>
            ))}
          </div>
          {result.stats.title && (
            <p className="mt-1 text-sm text-mist/70">“{result.stats.title}”{result.stats.author ? ` by @${result.stats.author}` : ""}</p>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Scripts", value: result.stats.scripts },
          { label: "Sprites", value: result.stats.sprites },
          { label: "Costumes", value: result.stats.costumes },
          { label: "Sounds", value: result.stats.sounds },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-black/10 bg-deep-2/60 px-4 py-3 text-center">
            <p className="text-2xl font-bold text-gradient">{s.value}</p>
            <p className="text-xs text-mist mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <h3 className="font-display text-lg font-semibold">Clues in this project</h3>
        {result.evidence.length === 0 ? (
          <p className="mt-2 text-mist text-sm">Nothing matched Sonder's specific clues. Authorship is still unknown.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {result.evidence.map((e, i) => (
              <li
                key={i}
                className="animate-rise rounded-2xl border border-black/10 bg-deep-2/50 px-4 py-3 flex gap-3 items-start"
                style={{ animationDelay: `${i * 90}ms` }}
              >
                {e.weight > 0 ? (
                  <Sparkles className="w-5 h-5 text-lagoon-teal shrink-0 mt-0.5" />
                ) : (
                  <ShieldCheck className="w-5 h-5 text-lagoon-green shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-semibold">{e.label}</p>
                  <p className="text-sm text-mist mt-0.5">{e.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <button
          onClick={onReset}
          className="ripple-btn flex-1 rounded-2xl bg-gradient-to-r from-lagoon-teal to-lagoon-blue px-6 py-3 font-semibold text-deep"
        >
          Check something else
        </button>
        {disputed ? (
          <p className="flex items-center justify-center rounded-2xl border border-black/10 px-4 py-3 text-sm text-mist">
            Thanks — the report was pulled from the public list.
          </p>
        ) : (
          <button
            onClick={dispute}
            className="ripple-btn rounded-2xl border border-black/10 px-5 py-3 text-sm font-medium text-mist hover:bg-black/5"
          >
            <Flag className="w-4 h-4 inline mr-2 -mt-0.5" />
            Question this score
          </button>
        )}
      </div>
    </div>
  );
}

export function Hero() {
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">("idle");
  const [stepIndex, setStepIndex] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recent, setRecent] = useState<RecentCheck[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadRecent = async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from("scratch_checks")
      .select("id, project_id, title, source, score, verdict, created_at")
      .order("created_at", { ascending: false })
      .limit(8);
    if (data) setRecent(data as RecentCheck[]);
  };

  useEffect(() => {
    loadRecent();
  }, []);

  const recordCheck = async (res: AnalysisResult, source: "link" | "upload") => {
    if (!supabase) {
      setRecordId(null);
      return;
    }
    const { data } = await supabase
      .from("scratch_checks")
      .insert({
        project_id: res.projectId ?? "uploaded-file",
        title: res.stats.title,
        source,
        score: Math.round(res.score),
        verdict: VERDICTS[res.verdictIndex].label,
        scripts: res.stats.scripts,
        sprites: res.stats.sprites,
        costumes: res.stats.costumes,
        sounds: res.stats.sounds,
      })
      .select("id")
      .maybeSingle();
    setRecordId(data?.id ?? null);
    loadRecent();
  };

  const showResult = async (res: AnalysisResult, source: "link" | "upload") => {
    await recordCheck(res, source);
    setResult(res);
    setStatus("done");
  };

  const runCheck = async (bytes: ArrayBuffer, projectId: string | null, meta: { title?: string | null; author?: string | null } | null, source: "link" | "upload") => {
    try {
      const res = await analyzeZipBytes(bytes, projectId, meta);
      await showResult(res, source);
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Something went wrong reading this project.");
    }
  };

  const checkLink = async (linkArg?: string) => {
    const projectId = extractProjectId(linkArg ?? input);
    if (!projectId) {
      setStatus("error");
      setError("That doesn't look like a Scratch project link or id. Try scratch.mit.edu/projects/… or a number.");
      return;
    }
    if (!supabase) {
      setStatus("error");
      setError("Project-link checks are unavailable until the server connection is configured. You can still upload an .sb3 file for local analysis.");
      return;
    }
    if (linkArg) setInput(linkArg);
    setStatus("working");
    setError(null);
    setStepIndex(0);
    setRecordId(null);
    const stepTimer = setInterval(() => setStepIndex((s) => Math.min(s + 1, STEPS.length - 1)), 700);

    try {
      const fnUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scratch-proxy?id=${projectId}`;
      const res = await fetch(fnUrl, {
        headers: { Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` },
      });
      const body: unknown = await res.json();
      if (!res.ok || typeof body !== "object" || body === null) {
        throw new Error("Could not fetch that project from Scratch.");
      }
      const payload = body as {
        error?: unknown;
        meta?: { title?: string | null; author?: string | null; description?: string | null } | null;
        projectJson?: unknown;
        bytesBase64?: string;
      };
      if (typeof payload.error === "string") throw new Error(payload.error);
      clearInterval(stepTimer);
      setStepIndex(STEPS.length - 1);
      if (payload.projectJson !== undefined) {
        const analyzed = await analyzeProjectJson(payload.projectJson, projectId, payload.meta ?? null);
        await showResult(analyzed, "link");
      } else if (typeof payload.bytesBase64 === "string") {
        const bin = Uint8Array.from(atob(payload.bytesBase64), (character) => character.charCodeAt(0));
        await runCheck(bin.buffer, projectId, payload.meta ?? null, "link");
      } else {
        throw new Error("Scratch returned an unreadable project.");
      }
    } catch (e) {
      clearInterval(stepTimer);
      setStatus("error");
      setError(e instanceof Error ? e.message : "Something went wrong talking to Scratch.");
    }
  };

  const checkFile = async (file: File) => {
    if (!file.name.endsWith(".sb3") && !file.name.endsWith(".zip")) {
      setStatus("error");
      setError("Sonder reads .sb3 files (the kind Scratch saves). That file is a different type.");
      return;
    }
    setStatus("working");
    setError(null);
    setStepIndex(0);
    setRecordId(null);
    const stepTimer = setInterval(() => setStepIndex((s) => Math.min(s + 1, STEPS.length - 1)), 700);
    try {
      const bytes = await file.arrayBuffer();
      clearInterval(stepTimer);
      setStepIndex(STEPS.length - 1);
      await runCheck(bytes, null, null, "upload");
    } catch (e) {
      clearInterval(stepTimer);
      setStatus("error");
      setError(e instanceof Error ? e.message : "Could not read that file.");
    }
  };

  const reset = () => {
    setStatus("idle");
    setResult(null);
    setError(null);
    setInput("");
    setRecordId(null);
  };

  return (
    <div id="top" className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-0 animate-caustics" />
      <RippleCanvas className="absolute inset-0 w-full h-full" />
      <div className="absolute -top-32 -left-32 w-[34rem] h-[34rem] rounded-full bg-lagoon-blue/15 blur-3xl animate-drift" />
      <div className="absolute top-1/3 -right-40 w-[30rem] h-[30rem] rounded-full bg-lagoon-blush/30 blur-3xl animate-drift" style={{ animationDelay: "-10s" }} />

      <header className="relative z-10 max-w-6xl mx-auto px-6 pt-6 flex items-center justify-between">
        <a href="#top" className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-lagoon-teal flex items-center justify-center shadow-[4px_4px_0_#438bff]"><Droplets className="w-6 h-6 text-white" /></span>
          <span className="font-display text-2xl font-semibold tracking-tight">Sonder</span>
        </a>
        <nav className="hidden md:flex items-center gap-6 text-sm text-mist">
          <a href="#explore" className="hover:text-lagoon-teal transition-colors">Explore</a>
          <a href="#verified" className="hover:text-lagoon-pink transition-colors">Review notes</a>
          <a href="#method" className="hover:text-lagoon-blue transition-colors">How it reads</a>
        </nav>
        <a href="#checker" className="ripple-btn rounded-full bg-deep px-5 py-2 text-sm font-medium text-white hover:bg-deep/90">
          Start a check
        </a>
      </header>

      <section className="relative z-10 max-w-6xl mx-auto px-6 pt-16 pb-24 text-center">
        <p className="animate-rise text-sm uppercase tracking-[0.25em] text-lagoon-teal font-semibold">A field guide to Scratch project clues</p>
        <h1 className="animate-rise font-display text-5xl md:text-7xl font-semibold leading-[1.08] mt-4" style={{ animationDelay: "80ms" }}>
          Every project leaves traces.<br />
          <span className="text-gradient">None tell the whole story.</span>
        </h1>
        <p className="animate-rise max-w-2xl mx-auto mt-5 text-lg text-mist leading-relaxed" style={{ animationDelay: "160ms" }}>
          Sonder looks for a short list of concrete AI-use signals in Scratch project text and asset names. It shows the clues it found—and keeps the guesswork in its place.
        </p>
        <a
          href={`${import.meta.env.BASE_URL}sonder-intro.sb3`}
          download="sonder-intro.sb3"
          className="ripple-btn mt-6 inline-flex items-center gap-2 rounded-full border border-lagoon-blue/25 bg-white/70 px-5 py-3 text-sm font-semibold text-deep hover:border-lagoon-blue hover:bg-white transition-colors"
        >
          <Download className="w-4 h-4 text-lagoon-blue" />
          Take the Scratch tour (.sb3)
        </a>
        <p className="mt-2 text-xs text-mist/75">Six slides, with a clickable thumbnail sprite.</p>

        <div id="checker" className="animate-rise max-w-2xl mx-auto mt-10" style={{ animationDelay: "240ms" }}>
          {!supabase && (
            <p className="mb-3 text-sm text-mist">
              Link checks and saved notes are offline for now; .sb3 files can still be checked in your browser.
            </p>
          )}
          {status !== "done" && (
            <div
              className={`glass-card rounded-3xl p-2 transition-all duration-300 ${dragOver ? "ring-2 ring-lagoon-teal scale-[1.02]" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) checkFile(f);
              }}
            >
              <div className="flex flex-col sm:flex-row gap-2 p-2">
                <div className="relative flex-1">
                  <Link2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-mist/60" />
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && status !== "working" && checkLink()}
                    placeholder="scratch.mit.edu/projects/… or 1444034134"
                    className="w-full rounded-2xl bg-deep-2/70 border border-black/10 pl-12 pr-4 py-4 text-foam placeholder:text-mist/50 outline-none focus:border-lagoon-teal/60 focus:ring-2 focus:ring-lagoon-teal/20 transition"
                    disabled={status === "working"}
                  />
                </div>
                <button
                  onClick={() => checkLink()}
                  disabled={status === "working"}
                  className="ripple-btn rounded-2xl bg-gradient-to-r from-lagoon-teal to-lagoon-blue px-8 py-4 font-semibold text-deep disabled:opacity-60"
                >
                  {status === "working" ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : "Check"}
                </button>
              </div>
              <div className="flex items-center justify-center gap-2 pb-2 pt-1 text-sm text-mist/80">
                <button
                  className="ripple-btn flex items-center gap-2 rounded-full border border-black/10 px-4 py-1.5 hover:bg-black/5"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={status === "working"}
                >
                  <Upload className="w-4 h-4" /> or drop an .sb3 file
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".sb3,.zip"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) checkFile(f);
                  }}
                />
              </div>
            </div>
          )}

          {status === "error" && (
            <div className="animate-rise mt-4 rounded-2xl border border-lagoon-pink/30 bg-lagoon-blush/30 px-4 py-3 flex items-start gap-3 text-left">
              <AlertTriangle className="w-5 h-5 text-lagoon-pink shrink-0 mt-0.5" />
              <p className="text-sm text-deep">{error}</p>
              <button onClick={() => { setStatus("idle"); setError(null); }} className="ml-auto text-lagoon-pink hover:text-foam">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {status === "working" && (
            <div className="glass-card rounded-3xl p-8 mt-4 text-left">
              <div className="space-y-4">
                {STEPS.map((step, i) => {
                  const active = i === stepIndex;
                  const done = i < stepIndex;
                  return (
                    <div key={step.label} className={`flex items-center gap-4 transition-all duration-500 ${active ? "opacity-100 translate-x-0" : done ? "opacity-60" : "opacity-30 -translate-x-2"}`}>
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-500 ${active ? "border-lagoon-teal bg-lagoon-teal/20" : done ? "border-lagoon-green bg-lagoon-green/20" : "border-black/10"}`}>
                        {done ? <Check className="w-4 h-4 text-lagoon-green" /> : active ? <Loader2 className="w-4 h-4 text-lagoon-teal animate-spin" /> : <span className="w-2 h-2 rounded-full bg-mist/40" />}
                      </div>
                      <div>
                        <p className={`font-semibold ${active ? "text-foam" : "text-mist/70"}`}>{step.label}</p>
                        {active && <p className="text-sm text-mist/80">{step.detail}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {status === "done" && result && (
            <ReportCard result={result} recordId={recordId} onReset={reset} />
          )}
        </div>
      </section>

      <TrendingSection onPick={(link) => checkLink(link)} />

      <VerifiedSection onPick={(link) => checkLink(link)} />

      <MethodologySection />

      <section className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
        <h2 className="font-display text-3xl md:text-4xl font-semibold text-center">From project to field note</h2>
        <div className="grid md:grid-cols-4 gap-4 mt-10">
          {[
            { icon: Link2, title: "Bring a project", body: "Paste a Scratch link or choose an .sb3 file. A file you choose stays in your browser." },
            { icon: Sparkles, title: "Look for narrow signals", body: "Direct AI disclosures and known generator names count. Block style and casual AI mentions do not." },
            { icon: Loader2, title: "Follow the scan", body: "See the steps as Sonder checks the project text and asset filenames." },
            { icon: ShieldCheck, title: "Read the evidence", body: "The score summarizes a few clues; it cannot tell you who made the project." },
          ].map((c, i) => (
            <div key={c.title} className="glass-card rounded-3xl p-6 animate-rise hover:-translate-y-1 transition-transform duration-300" style={{ animationDelay: `${i * 120}ms` }}>
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-2xl bg-lagoon-teal/15 border border-lagoon-teal/30 flex items-center justify-center">
                  <c.icon className="w-5 h-5 text-lagoon-teal" />
                </div>
                <span className="font-display text-4xl font-semibold text-teal-900/60">{i + 1}</span>
              </div>
              <h3 className="font-display text-xl font-semibold mt-4">{c.title}</h3>
              <p className="text-mist mt-2 text-sm leading-relaxed">{c.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
        <h2 className="font-display text-3xl md:text-4xl font-semibold text-center">Reading the signal meter</h2>
        <p className="text-center text-mist mt-2">These levels describe what matched—not the odds that someone used AI.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-10">
          {VERDICTS.map((v, i) => (
            <div
              key={v.label}
              className="glass-card rounded-3xl p-6 animate-rise hover:-translate-y-1 transition-transform duration-300"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full flex items-center justify-center font-display font-semibold text-deep" style={{ background: `linear-gradient(135deg, hsl(${170 - i * 20} 70% 55%), hsl(${195 - i * 20} 80% 60%))` }}>{i + 1}</span>
                <h3 className="font-display text-lg font-semibold">{v.label}</h3>
              </div>
              <p className="text-mist text-sm mt-2">{v.blurb}</p>
            </div>
          ))}
        </div>
      </section>

      {recent.length > 0 && (
        <section className="relative z-10 max-w-6xl mx-auto px-6 pb-28">
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-center">Latest field notes</h2>
          <p className="text-center text-mist mt-2">Recent checks, not a leaderboard or a measure of creator skill.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            {recent.map((r, i) => {
              const hue = r.score > 60 ? "text-lagoon-blue" : r.score > 25 ? "text-lagoon-teal" : "text-lagoon-green";
              return (
                <button
                  key={r.id}
                  onClick={() => {
                    if (r.source === "link" && /^\d+$/.test(r.project_id)) {
                      checkLink(`https://scratch.mit.edu/projects/${r.project_id}`);
                    }
                  }}
                  className={`glass-card rounded-3xl p-5 text-left animate-rise transition-transform duration-300 ${r.source === "link" ? "hover:-translate-y-1" : "opacity-80 cursor-default"}`}
                  style={{ animationDelay: `${i * 70}ms` }}
                >
                  <div className="flex items-baseline justify-between">
                    <p className={`text-3xl font-bold ${hue}`}>{r.score}</p>
                    <p className="text-xs text-mist/60">{r.source === "link" ? "link" : "upload"}</p>
                  </div>
                  <p className="mt-1 font-semibold truncate">{r.title ?? `Project ${r.project_id}`}</p>
                  <p className="text-xs text-mist/70 mt-1 truncate">{r.verdict}</p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <footer className="relative z-10 border-t border-black/10 py-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div><div className="flex items-center gap-2"><Droplets className="w-5 h-5 text-lagoon-teal" /><span className="font-display text-xl font-semibold">Sonder</span></div><p className="text-sm text-mist mt-2 max-w-md">A small set of clues, shown plainly, for people curious about Scratch projects.</p></div>
          <div className="text-sm text-mist/70 md:text-right"><p>Sonder reads projects through the public Scratch API.</p><p>It weighs evidence — it can't prove who made something.</p><p className="mt-2">Not made by or affiliated with the Scratch Team or MIT.</p></div>
        </div>
      </footer>
    </div>
  );
}
