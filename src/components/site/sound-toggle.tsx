"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Opt-in ambient sound. Muted by default; nothing plays until the visitor presses the button.
 * The tone is synthesised with the Web Audio API (no audio files are downloaded). The choice is not persisted,
 * so sound never starts on its own on a later visit.
 */
export function SoundToggle({ className = "" }: { className?: string }) {
  const [on, setOn] = useState(false);
  const ctx = useRef<{ ac: AudioContext; gain: GainNode; oscs: OscillatorNode[] } | null>(null);
  useEffect(() => () => { ctx.current?.ac.close(); }, []);
  const toggle = async () => {
    if (on) { ctx.current?.gain.gain.linearRampToValueAtTime(0, (ctx.current.ac.currentTime) + 0.6); setOn(false); return; }
    if (!ctx.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      const gain = ac.createGain(); gain.gain.value = 0; gain.connect(ac.destination);
      const oscs = [110, 164.81, 220.5].map((f, i) => { const o = ac.createOscillator(); o.type = "sine"; o.frequency.value = f; const g = ac.createGain(); g.gain.value = [0.5, 0.25, 0.15][i]; o.connect(g).connect(gain); o.start(); return o; });
      ctx.current = { ac, gain, oscs };
    }
    await ctx.current.ac.resume();
    ctx.current.gain.gain.linearRampToValueAtTime(0.035, ctx.current.ac.currentTime + 1.2);
    setOn(true);
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={on} className={`inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] ${className}`} data-testid="sound-toggle">
      <span aria-hidden className="flex h-3 items-end gap-[2px]">{[0, 1, 2].map((i) => <span key={i} className={`w-[2px] bg-current ${on ? "animate-pulse" : ""}`} style={{ height: on ? `${6 + i * 3}px` : "3px", animationDelay: `${i * 120}ms` }} />)}</span>
      Sound {on ? "on" : "off"}
    </button>
  );
}
