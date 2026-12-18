// Completing {{variables}} and header names as they are typed: what the PC's field (VarInput.tsx) and the phone's
// (mobile/VarField.tsx) both offer. Pure: the text, the caret, what is known; varcomplete.check.ts.
import { DYNAMIC_VARS } from "./httpdynamic";

export interface VarEntry { name: string; hint: string; dynamic: boolean }

/** The environment's variables (their values as the hint), then the built-in generators (a description). */
export const varEntries = (vars: Record<string, string>): VarEntry[] => [
  ...Object.keys(vars).sort().map((n) => ({ name: n, hint: vars[n], dynamic: false })),
  ...Object.entries(DYNAMIC_VARS).map(([n, d]) => ({ name: n, hint: d.description, dynamic: true })),
];

/** The {{ the caret is inside, not yet closed: where it starts and what is typed after it; null outside one. */
export function openToken(text: string, caret: number): { at: number; filter: string } | null {
  const before = text.slice(0, caret);
  const open = before.lastIndexOf("{{");
  return open >= 0 && !before.slice(open).includes("}}") ? { at: open, filter: before.slice(open + 2).trim() } : null;
}

/** The variables whose names start with what is typed ("$" alone lists every generator). */
export const matchVars = (entries: VarEntry[], filter: string) => entries.filter((e) => e.name.toLowerCase().startsWith(filter.toLowerCase()));

/** `name` put in for the open token at `at`: the text after, and where the caret goes. A "}}" already after the caret
 *  (typed, or the browser's bracket matching) is swallowed, so it never ends "{{name}}}}". */
export function acceptVar(text: string, caret: number, at: number, name: string): { text: string; caret: number } {
  const tail = text.slice(caret).replace(/^\s*\}\}/, "");
  return { text: `${text.slice(0, at)}{{${name}}}${tail}`, caret: at + name.length + 4 };
}

/** Whole-field completions (header names) for what is typed: the first dozen that start with it, or a dozen to start. */
export function matchWhole<T extends { name: string }>(suggestions: T[], value: string): T[] {
  const v = value.trim().toLowerCase();
  if (!v) return suggestions.slice(0, 12);
  return suggestions.filter((s) => s.name.toLowerCase().startsWith(v) && s.name.toLowerCase() !== v).slice(0, 12);
}
