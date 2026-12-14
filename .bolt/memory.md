# Project memory

## Product intent & audience

- **Sonder** — AI detector for Scratch projects. Input: project URL/ID or uploaded `.sb3` file; output: 0–100 AI-likelihood score, verdict, evidence. Inspired by ocelot.shrimpscript.workers.dev, aiming for parity-or-better depth and polish without copying it.
- Audience: Scratch community members checking whether projects were AI-made.
- Scope matches Ocelot's richer feature set: **Explore section** (browse/search with sorting + filtering), detected-tools display, community stats, verified human/AI examples, expanded methodology guide, checker, animated report, "recently checked" feed, Trending section (graceful fallback if Scratch list unreachable).
- Footer disclosure (user-supplied, keep verbatim): 'Sonder reads projects through the public Scratch API. It weighs evidence — it can't prove who made something. Not made by or affiliated with the Scratch Team or MIT.'

## Brand personality & voice

- Playful but credible; honest about heuristic limitations. Water/ripple-themed identity (name, ripple logo, metaphors).
- User wants "more advanced, cooler, way more" — favor ambitious, feature-rich builds over minimal versions. Avoid copying Ocelot wording verbatim.

## Visual design & UX direction

- **Approved palette (user-supplied, five colors)**: periwinkle, teal, yellow, pink, blush — bright/light treatment, replacing earlier dark teal.
- Signature visuals: canvas water ripples. Constant pointer-follow ripples were "way too much" — now occasional calm ambient ripples plus a subtle click ring. Keep motion restrained.
- Drifting light "caustics" background; animated score ring in report.
- Report: score ring, per-category breakdown (code/costumes/sounds) as three animated bars, six-tier verdict system as gradient-numbered "six answers" cards, project stats, evidence list, dispute action.
- "How it works": four numbered step cards.

## Decisions, constraints & rationale

- **Link checks fixed (recent work)**: Scratch stores modern projects as JSON + separate assets, not downloadable `.sb3`. Server edge helper now uses Scratch's project-token flow and analyzes returned project JSON directly; binary/ZIP path retained for uploads and legacy projects. Deleted/private/unshared projects may still be unavailable (Scratch doesn't expose them).
- Heuristic engine signals (Ocelot-parity categories, reworded): block structure integrity (valid slot types + random IDs break text-written blocks), file fingerprints (saving tool, compressor/minifier/TurboWarp marks capped below top tier), naming patterns (code-like variable/block names vs plain words; camelCase alone insufficient; titles shaped like chat assistants), compiler tools (goboscript, boiga, TypeScratch, custom block editors like NovaCode/ThunderBlocks — name the tool, check goboscript's own AI-agent marker), costumes (paint-editor signatures, code-like SVG, AI image-gen metadata), sounds (library matches, AI music service tags, unnaturally clean waveforms), creator statements (title/notes/instructions — take explicit AI admissions at face value, ignore mere AI mentions), creator history (for big projects: pre-ChatGPT large projects give creators half-weight habits; sudden size leaps only count beside even code, capped mid-verdict).
- Existing engine signals retained: AI mentions, compiler fingerprints, code-like variable names, machine-generated costume names, AI music tags; score + per-category AI-share.
- Uploads analyzed fully client-side. Every check persisted and shown in recents feed; Supabase client uses a normal singleton pattern.
- Per-sprite detail view and studio checking intentionally out of scope for now.

## Open questions & assumptions

- `.sb3` upload size cap undefined; assumes browser memory limits suffice.
- Disputed reports pulled from public list — no moderation flow yet.
- Scoring weights unvalidated; may need tuning. Creator-history weighting depends on creator profile fetch reliability.
- No authentication; checks and disputes are public.
- Possible future: per-sprite detail view, studio checking, further parity features.