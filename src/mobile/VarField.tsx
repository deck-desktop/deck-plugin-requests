// A text field on the phone that completes as the PC's does (VarInput.tsx, the same varcomplete.ts): inside an open {{,
// the environment's variables (their values beside them) and the built-in {{$…}} ones; elsewhere, for a header's name,
// the common headers. They show as chips under the field while it is being typed in, so nothing covers it, and a press
// on one keeps the keyboard up. A {{ }} chip starts a variable, braces being a long way off on a phone's keyboard.
import { useRef, useState } from "react";
import { acceptVar, matchVars, matchWhole, openToken, varEntries } from "../varcomplete";

export interface Whole { name: string; description?: string }

export function VarField({ value, onChange, vars, suggestions, onPick, multiline, placeholder, className = "", type, label }: {
  value: string; onChange: (v: string) => void; vars: Record<string, string>;
  /** Whole-field completions, as a header name's. */ suggestions?: Whole[];
  /** Instead of just putting a whole-field completion in (a header's name also filling its value). */ onPick?: (w: Whole) => void;
  multiline?: boolean; placeholder?: string; className?: string; type?: "password"; label?: string;
}) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [caret, setCaret] = useState<number | null>(null);
  const token = caret === null ? null : openToken(value, caret);
  const vs = token ? matchVars(varEntries(vars), token.filter).slice(0, 30) : [];
  const ws = !token && caret !== null && suggestions ? matchWhole(suggestions, value) : [];
  const put = (text: string, at: number) => {
    onChange(text);
    requestAnimationFrame(() => { ref.current?.setSelectionRange(at, at); setCaret(at); });
  };
  const track = () => setCaret(ref.current?.selectionStart ?? null);
  const startVar = () => { const at = caret ?? value.length; put(value.slice(0, at) + "{{" + value.slice(at), at + 2); };
  const chip = "flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-card px-3 text-[12.5px] active:bg-white/10";
  const keep = (e: React.MouseEvent) => e.preventDefault();
  const props = {
    ref, value, placeholder, "aria-label": label ?? placeholder, autoCapitalize: "off", autoCorrect: "off", spellCheck: false,
    onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => { onChange(multiline ? e.target.value : e.target.value.replace(/\n/g, "")); setCaret(e.target.selectionStart); },
    onSelect: track, onFocus: track, onBlur: () => setCaret(null), className,
  } as const;
  return (
    <>
      {multiline ? <textarea {...props} /> : <input {...props} type={type} />}
      {caret !== null && type !== "password" && (
        <div className="scroll-none mt-1.5 flex gap-1.5 overflow-x-auto" onMouseDown={keep}>
          {vs.map((v) => (
            <button key={v.name} onMouseDown={keep} onClick={() => { const n = acceptVar(value, caret, token!.at, v.name); put(n.text, n.caret); }} className={chip}>
              <span className="font-mono" style={{ color: v.dynamic ? "rgb(var(--tone-cyan-400))" : "var(--accent)" }}>{v.name}</span>
              <span className="max-w-[140px] truncate text-text-muted">{v.hint}</span>
            </button>
          ))}
          {token && !vs.length && <span className="px-1 py-1.5 text-[12.5px] text-text-muted">No variable starts with “{token.filter}”.</span>}
          {!token && <button onMouseDown={keep} onClick={startVar} className={chip + " font-mono text-text-secondary"}>{"{{ }}"}</button>}
          {ws.map((w) => (
            <button key={w.name} onMouseDown={keep} onClick={() => (onPick ? onPick(w) : put(w.name, w.name.length))} className={chip}>
              <span className="font-mono text-text-primary">{w.name}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
