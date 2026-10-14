"use client";

import Link from "next/link";

import { useEffect, useState } from "react";

const examples = [
  { label: "Python", file: "scratch.py", instruction: "Write a Python function called square that returns its argument times itself.", code: "def square(value):\n    return value * value" },
  { label: "TypeScript", file: "scratch.ts", instruction: "Write a TypeScript function called clamp, with value, minimum and maximum parameters.", code: "function clamp(value: number, min: number, max: number): number {\n  return Math.min(max, Math.max(min, value));\n}" },
  { label: "SQL", file: "scratch.sql", instruction: "Write SQL to select the five largest order totals from an orders table.", code: "SELECT id, total\nFROM orders\nORDER BY total DESC\nLIMIT 5;" },
];
const stages = ["Ready", "Capture", "Transcribe", "Generate", "Insert"];

export default function Demo() {
  const [example, setExample] = useState(0);
  const [stage, setStage] = useState(0);
  const [running, setRunning] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const current = examples[example];

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      if (stage >= 3) { setStage(4); setRunning(false); }
      else setStage(stage + 1);
    }, 850);
    return () => clearTimeout(timer);
  }, [running, stage]);

  useEffect(() => {
    if (!running) return;
    function cancel(event: KeyboardEvent) {
      if (event.key === "Escape") { setRunning(false); setCancelled(true); setStage(0); }
    }
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, [running]);

  function select(index: number) { setExample(index); setRunning(false); setCancelled(false); setStage(0); }

  return (
    <section id="demo" aria-label="Interactive sample walkthrough" className="min-w-0 scroll-mt-24">
      <div className="window">
        <div className="window-bar justify-between">
          <span className="mono text-xs text-ink-2">Interactive walkthrough</span>
          <span className="label">Sample data</span>
        </div>
        <div className="flex flex-wrap gap-2 border-b border-line px-4 py-3" role="group" aria-label="Example language">
          {examples.map((item, index) => (
            <button key={item.label} type="button" aria-pressed={example === index} onClick={() => select(index)} className={`demo-language ${example === index ? "selected" : ""}`}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="p-5 sm:p-6">
          <p className="label">Spoken instruction</p>
          <p className="serif mt-3 min-h-20 text-lg leading-relaxed text-ink-2">&ldquo;{current.instruction}&rdquo;</p>
          <ol className="mt-5 grid grid-cols-4 gap-2" aria-label="Illustrated pipeline">
            {stages.slice(1).map((label, index) => (
              <li key={label} className={`demo-stage ${stage >= index + 1 ? "active" : ""}`}>
                <span className="mono text-[10px]">0{index + 1}</span>
                <span className="mono mt-1 block text-[11px]">{label}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 rounded border border-line bg-paper p-4">
            <div className="mono mb-3 text-xs text-muted">{current.file}</div>
            <pre className="mono min-h-28 overflow-x-auto text-xs leading-6 text-ink"><code>{stage === 4 ? current.code : cancelled ? "// Cancelled. No sample code inserted." : "// Your scratch file starts empty."}</code></pre>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-red" disabled={running} onClick={() => { setStage(1); setCancelled(false); setRunning(true); }}>
              {stage === 4 || cancelled ? "Replay example" : "Run walkthrough"}
            </button>
            {running && <button type="button" className="btn btn-ghost" onClick={() => { setRunning(false); setCancelled(true); setStage(0); }}>Cancel</button>}
            <span role="status" className="mono text-xs text-muted">{cancelled ? "Cancelled" : stage === 4 ? "Sample inserted" : running ? stages[stage] : "Ready to explore"}</span>
          </div>
        </div>
      </div>
      <p className="mono mt-3 text-xs leading-6 text-muted">Fixed examples illustrate the flow. This walkthrough does not record audio, call providers, or execute code. Animation timing is illustrative. <Link className="underline underline-offset-4" href="/install">Use the desktop app for live speech.</Link></p>
    </section>
  );
}
