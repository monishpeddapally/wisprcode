"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/* ----------------------------------------------------------------
   Content: what someone says → what wisprcode writes.
   Tokens are tagged so we can tint code without a syntax engine:
     t = ink (normal)   d = dim (comment)   a = accent (vermilion)
   Kept deliberately sparse so red stays an accent, not a theme.
-----------------------------------------------------------------*/

type Tok = ["t" | "d" | "a", string];

type Example = {
  say: string;
  file: string;
  lang: string;
  context: string;
  lines: Tok[][];
};

const EXAMPLES: Example[] = [
  {
    say: "make this debounce hook support an immediate option",
    file: "useDebounce.ts",
    lang: "TypeScript",
    context: "useDebounce() selected",
    lines: [
      [["d", "// selected function → add immediate mode"]],
      [
        ["t", "export function "],
        ["a", "useDebounce"],
        ["t", "<T>(value: T, delay = 300, immediate = false) {"],
      ],
      [
        ["t", "  const [v, setV] = "],
        ["a", "useState"],
        ["t", "(value)"],
      ],
      [["t", "  "], ["a", "useEffect"], ["t", "(() => {"]],
      [["t", "    if (immediate) setV(value)"]],
      [["t", "    else {"]],
      [["t", "      const id = setTimeout(() => setV(value), delay)"]],
      [["t", "      return () => clearTimeout(id)"]],
      [["t", "    }"]],
      [["t", "  }, [value, delay, immediate])"]],
      [["t", "  return v"]],
      [["t", "}"]],
    ],
  },
  {
    say: "add an unauthorized check before returning the user",
    file: "app/api/me/route.ts",
    lang: "TypeScript",
    context: "GET() selected",
    lines: [
      [["d", "// selected route → add auth guard"]],
      [
        ["t", "export async function "],
        ["a", "GET"],
        ["t", "(req: Request) {"],
      ],
      [
        ["t", "  const user = await "],
        ["a", "auth"],
        ["t", ".getUser(req)"],
      ],
      [["t", "  if (!user) return new Response("], ["a", '"Unauthorized"'], ["t", ", { status: 401 })"]],
      [["t", "  return Response."], ["a", "json"], ["t", "(user)"]],
      [["t", "}"]],
    ],
  },
  {
    say: "top five customers by revenue this month",
    file: "top_customers.sql",
    lang: "SQL",
    context: "new query",
    lines: [
      [["d", "-- highest spend, current month"]],
      [["a", "select"], ["t", " c.name, "], ["a", "sum"], ["t", "(o.total) as revenue"]],
      [["a", "from"], ["t", " customers c"]],
      [["a", "join"], ["t", " orders o on o.customer_id = c.id"]],
      [["a", "where"], ["t", " o.created_at >= date_trunc('month', now())"]],
      [["a", "group by"], ["t", " c.name"]],
      [["a", "order by"], ["t", " revenue desc"]],
      [["a", "limit"], ["t", " 5;"]],
    ],
  },
];

type Cell = { c: string; k: Tok[0]; line: number };
type Phase = "listen" | "speak" | "type" | "hold";

/** Flatten an example into a per-character stream we can reveal by count. */
function flatten(ex: Example): Cell[] {
  const cells: Cell[] = [];
  ex.lines.forEach((line, li) => {
    if (li > 0) cells.push({ c: "\n", k: "t", line: li });
    for (const [k, text] of line) {
      for (const ch of text) cells.push({ c: ch, k, line: li });
    }
  });
  return cells;
}

const COLOR: Record<Tok[0], string> = {
  t: "var(--code)",
  d: "var(--code-dim)",
  a: "var(--red-ink)",
};

export default function Terminal() {
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("listen");
  const [count, setCount] = useState(0);
  const reduced = useRef(false);

  const ex = EXAMPLES[idx];
  const cells = useMemo(() => flatten(ex), [ex]);

  useEffect(() => {
    reduced.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced.current) {
      setPhase("hold");
      setCount(flatten(EXAMPLES[0]).length); // fully revealed, no loop
    }
  }, []);

  // reset when the example changes
  useEffect(() => {
    if (reduced.current) return;
    setPhase("listen");
    setCount(0);
  }, [idx]);

  // the state machine: listen → speak → type (char by char) → hold → next
  useEffect(() => {
    if (reduced.current) return;
    let t: ReturnType<typeof setTimeout>;

    if (phase === "listen") {
      t = setTimeout(() => setPhase("speak"), 1250);
    } else if (phase === "speak") {
      t = setTimeout(() => setPhase("type"), 1050);
    } else if (phase === "type") {
      if (count < cells.length) {
        const ch = cells[count].c;
        const ms =
          ch === "\n" ? 130 : ch === " " ? 24 : 15 + Math.random() * 30;
        t = setTimeout(() => setCount((c) => c + 1), ms);
      } else {
        t = setTimeout(() => setPhase("hold"), 200);
      }
    } else if (phase === "hold") {
      t = setTimeout(() => setIdx((i) => (i + 1) % EXAMPLES.length), 2600);
    }

    return () => clearTimeout(t);
  }, [phase, count, cells.length]);

  const revealed = reduced.current ? cells : cells.slice(0, count);
  const typing = phase === "type" && count < cells.length;
  const showCode = phase === "type" || phase === "hold";

  // regroup revealed cells back into lines of same-kind spans
  const lines: Tok[][] = [];
  for (const cell of revealed) {
    if (cell.c === "\n") {
      lines.push([]);
      continue;
    }
    if (lines.length === 0) lines.push([]);
    const cur = lines[lines.length - 1];
    const last = cur[cur.length - 1];
    if (last && last[0] === cell.k) last[1] += cell.c;
    else cur.push([cell.k, cell.c]);
  }
  if (lines.length === 0) lines.push([]);

  return (
    <div className="window w-full select-none">
      {/* title bar */}
      <div className="window-bar">
        <span className="dot" style={{ background: "#e5392e" }} />
        <span className="dot" style={{ background: "#e6c34a" }} />
        <span className="dot" style={{ background: "#cdccc4" }} />
        <span className="mono ml-2 text-[0.72rem] text-faint">
          wisprcode — voice session
        </span>
        <span className="mono ml-auto hidden text-[0.7rem] text-faint sm:inline">
          hold{" "}
          <kbd className="rounded border border-line-2 bg-paper-2 px-1.5 py-0.5 text-ink-2">
            Right ⌥
          </kbd>{" "}
          to talk
        </span>
      </div>

      {/* file tab */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-4 py-2">
        <span className="mono text-[0.72rem] text-ink-2">{ex.file}</span>
        <span className="h-[3px] w-7 rounded-full" style={{ background: "var(--red)" }} />
        <span className="mono text-[0.68rem] text-red">{ex.context}</span>
        <span className="label ml-auto">{ex.lang}</span>
      </div>

      {/* voice row */}
      <div className="flex min-h-[3.25rem] items-center gap-3 border-b border-line bg-paper-2/40 px-4 py-3">
        <span
          aria-hidden
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
          style={{ background: "var(--red-wash)" }}
        >
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: "var(--red)" }}
          />
        </span>

        {phase === "listen" ? (
          <span className="flex items-center gap-3">
            <span className="wave" aria-hidden>
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <i key={i} style={{ animationDelay: `${i * 0.09}s` }} />
              ))}
            </span>
            <span className="mono text-[0.78rem] text-muted">listening…</span>
          </span>
        ) : (
          <span className="serif text-[1.02rem] italic leading-snug text-ink-2">
            &ldquo;{ex.say}&rdquo;
          </span>
        )}
      </div>

      {/* code body */}
      <div className="relative px-4 py-4 sm:px-5">
        <pre className="mono overflow-x-auto text-[0.82rem] leading-[1.7]">
          <code>
            {showCode ? (
              lines.map((line, li) => (
                <div key={li} className="whitespace-pre">
                  {line.length === 0 ? (
                    " "
                  ) : (
                    line.map(([k, text], ti) => (
                      <span key={ti} style={{ color: COLOR[k] }}>
                        {text}
                      </span>
                    ))
                  )}
                  {typing && li === lines.length - 1 && (
                    <span className="caret" aria-hidden />
                  )}
                </div>
              ))
            ) : (
              <div className="flex items-center gap-2 text-faint">
                <span>
                  {phase === "listen"
                    ? "// selected context ready"
                    : "// transcribing…"}
                </span>
                <span className="caret" aria-hidden />
              </div>
            )}
          </code>
        </pre>
      </div>

      {/* status footer */}
      <div className="flex items-center justify-between border-t border-line px-4 py-2.5">
        <span className="flex items-center gap-2">
          <span className="live-dot" aria-hidden />
          <span className="mono text-[0.7rem] tracking-wide text-muted">
            {phase === "listen" && "capturing audio"}
            {phase === "speak" && "transcribing speech"}
            {phase === "type" && `writing → ${ex.file}`}
            {phase === "hold" && "inserted at cursor ✓"}
          </span>
        </span>
        <span className="mono text-[0.7rem] text-faint">
          {String(idx + 1).padStart(2, "0")} / {String(EXAMPLES.length).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}
