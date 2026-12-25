import { useEffect, useRef, useState } from "react";
import { MenuIcon } from "@/components/kobra/menu-icon";
import { file, PORTFOLIO, REPO } from "./ui/kit";
import { Swap } from "./ui/swap";

const MAIN = [["Futures", "top"], ["Beat the market", "play"], ["Try a model", "models"], ["Why it fails", "why"], ["Lucky rules", "luck"], ["How it works", "method"]];
const MORE = [["All my projects", PORTFOLIO], ["Code on GitHub", REPO], ["Saved results", file("evidence/lab.json")], ["LinkedIn", "https://linkedin.com/in/kartikeyarana2004"], ["Email", "mailto:kartikeyarana2004@gmail.com"]];

/** A cream bar. The menu drops from it as four curtains, one colour after another. */
export function Header() {
  const [open, setOpen] = useState(false), box = useRef<HTMLElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", key); addEventListener("pointerdown", out); addEventListener("focusin", out);
    return () => { removeEventListener("keydown", key); removeEventListener("pointerdown", out); removeEventListener("focusin", out); };
  }, [open]);
  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault(); setOpen(false);
    const el = document.getElementById(id)!;
    el.scrollIntoView();
    el.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true });
  };
  const list = (items: string[][], from: number, cls: string, inside: boolean) => (
    <ul className={cls}>{items.map(([name, to], i) => <li key={name} style={{ "--i": i + from } as React.CSSProperties}><a href={inside ? `#${to}` : to} onClick={inside ? go(to) : undefined}>{name}</a></li>)}</ul>
  );
  return (
    <>
      <a className="skip" href="#models">Skip to the models</a>
      <div className="veil" data-open={open || undefined} aria-hidden />
      <header ref={box} className="top" data-open={open || undefined}>
        <div className="curtains" id="menu" inert={!open}>
          <i /><i /><i /><i />
          <nav aria-label="Menu">{list(MAIN, 0, "nav-main", true)}{list(MORE, 3, "nav-more", false)}</nav>
        </div>
        <div className="bar">
          <button ref={button} type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><MenuIcon open={open} size={20} strokeWidth={1.8} /><Swap>{open ? "Close" : "Menu"}</Swap></button>
          <a href="#top" onClick={go("top")} className="bar-name"><svg viewBox="0 0 34 18" width="34" height="18" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12l5-5 4 4 5-6 M16 5c6 0 9-1 16-3 M16 5c6 2 9 5 16 10" /></svg><span>Random walk</span></a>
          <a href={REPO} className="bar-code">Code</a>
        </div>
      </header>
    </>
  );
}
