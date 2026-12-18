// Editing a request on the phone, a screen per part as the PC's tabs are: its query and path parameters, its headers,
// its body and its auth. Each change goes through the store (store.tsx): shown at once, written a moment later. The
// scripts are the PC's: a phone keyboard is no place to write them. Every field completes {{variables}}, and a header's
// name the common headers, as on the PC (VarField.tsx).
import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Check, ChevronDown, Plus, X } from "lucide-react";
import { Button, Group, Row, Sheet, useNav } from "../../shim/mobile.js";
import { applyParamsToUrl, envVars, formatBody, METHODS, paramsFromUrl, pathParamsFromUrl, type Auth, type BodyKind, type Request, type Row as KV } from "../httpclient";
import { METHOD_DESC, METHOD_HEX } from "../methods";
import { useStore } from "./store";
import { VarField } from "./VarField";
import { COMMON_HEADERS } from "../headers";

/** A request's method as the PC's tree shows it, in its colour. */
export const MethodTag = ({ m }: { m: keyof typeof METHOD_HEX }) => (
  <span className="w-[30px] shrink-0 text-center font-mono text-[10.5px] font-bold" style={{ color: METHOD_HEX[m] }}>{m === "DELETE" ? "DEL" : m === "OPTIONS" ? "OPT" : m}</span>
);

const field = "h-10 w-full min-w-0 rounded-[8px] border border-subtle bg-app px-3 font-mono text-[13.5px] text-text-primary outline-none focus:border-[var(--accent)]";

/** The request being edited, and how to change it; null while it is read or once it is gone. */
function useReq(id: string): [Request | null, (r: Request) => void, Record<string, string>] {
  const { c, edit } = useStore();
  // The active environment's variables, for completing {{ in every field.
  return [c?.requests[id] ?? null, edit, c ? envVars(c) : {}];
}

/** One of a few choices, side by side. */
export function Seg<T extends string>({ value, options, set }: { value: T; options: [T, string][]; set: (v: T) => void }) {
  return (
    <div className="mx-4 mt-3 flex gap-1 rounded-full bg-panel p-1">
      {options.map(([v, label]) => (
        <button key={v} onClick={() => set(v)} className={"h-8 flex-1 rounded-full text-[13px] " + (value === v ? "bg-card text-text-primary" : "text-text-muted")}>{label}</button>
      ))}
    </div>
  );
}

/** Rows of a name and a value, each on or off (an off row is kept but not sent), as the PC's grid. */
function Rows({ rows, set, fixed, what, vars, names }: { rows: KV[]; set: (rows: KV[]) => void; fixed?: boolean; what: string; vars: Record<string, string>;
  /** Completions for a row's name (the common headers); picking one with a usual value fills an empty value with it, as the PC's menu does. */ names?: typeof COMMON_HEADERS }) {
  const put = (i: number, r: Partial<KV>) => set(rows.map((x, j) => (j === i ? { ...x, ...r } : x)));
  return (
    <>
      {rows.map((r, i) => (
        <div key={i} className={"mx-4 mt-2 rounded-[12px] bg-panel p-2.5 " + (r.on ? "" : "opacity-50")}>
          <div className="flex items-center gap-2">
            <button role="switch" aria-checked={r.on} aria-label={r.on ? "Sent: tap to skip it" : "Skipped: tap to send it"} onClick={() => put(i, { on: !r.on })}
              className={"grid h-6 w-6 shrink-0 place-items-center rounded-[6px] border " + (r.on ? "border-transparent text-white" : "border-strong")} style={r.on ? { background: "var(--accent)" } : undefined}>
              {r.on && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6 9 17l-5-5" /></svg>}
            </button>
            {fixed ? <input value={r.key} readOnly placeholder="Name" className={field + " opacity-70"} /> : (
              <div className="min-w-0 flex-1">
                <VarField value={r.key} onChange={(key) => put(i, { key })} vars={vars} suggestions={names} placeholder="Name" className={field}
                  onPick={names && ((w) => put(i, { key: w.name, ...(r.value ? {} : { value: names.find((h) => h.name === w.name)?.common ?? "" }) }))} />
              </div>
            )}
            {!fixed && <button aria-label={`Remove this ${what}`} onClick={() => set(rows.filter((_, j) => j !== i))} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-text-muted active:bg-white/10"><X size={17} /></button>}
          </div>
          <div className="mt-2"><VarField value={r.value} onChange={(value) => put(i, { value })} vars={vars} placeholder={r.kind === "file" ? "A file's path on the PC" : "Value"} className={field} /></div>
        </div>
      ))}
      {!fixed && <div className="mx-4 mt-3"><Button icon={<Plus size={17} />} onClick={() => set([...rows, { on: true, key: "", value: "" }])} className="w-full">Add a {what}</Button></div>}
    </>
  );
}

const Screen = ({ children }: { children: React.ReactNode }) => <div className="min-h-0 flex-1 overflow-y-auto pb-8">{children}</div>;
const Note = ({ children }: { children: React.ReactNode }) => <p className="mx-5 mt-3 text-[13px] leading-snug text-text-muted">{children}</p>;

/** The top of a request's screen: its method (a tap picks another), its URL to edit (the query rows follow it, as on the
 *  PC) with where it goes under it when it has variables, and a row for each part, opening its editor. */
export function RequestHead({ id, resolved }: { id: string; resolved: string }) {
  const [req, edit, vars] = useReq(id);
  const nav = useNav();
  const [picking, setPicking] = useState(false);
  if (!req) return null;
  const setUrl = (url: string) => edit({ ...req, url, params: paramsFromUrl(url, req.params), pathParams: pathParamsFromUrl(url, req.pathParams) });
  const sent = (rows: KV[]) => rows.filter((r) => r.on && r.key.trim()).length || undefined;
  return (
    <>
      <div className="mx-4 mt-3 flex items-start gap-2 rounded-[14px] bg-panel px-2 py-2">
        <button onClick={() => setPicking(true)} aria-label="The method" className="flex h-9 shrink-0 items-center rounded-[8px] bg-card pr-1 active:bg-white/10">
          <MethodTag m={req.method} /><ChevronDown size={13} className="text-text-muted" />
        </button>
        <div className="min-w-0 flex-1 py-1.5">
          <VarField multiline value={req.url} onChange={setUrl} vars={vars} placeholder="https://… or {{base}}/…" label="The URL"
            className="block w-full resize-none break-all bg-transparent font-mono text-[13px] leading-[1.45] text-text-primary outline-none [field-sizing:content]" />
          {resolved !== req.url && <span className="mt-1 block select-text break-all font-mono text-[12px] text-text-muted">{resolved}</span>}
        </div>
      </div>
      <Group>
        <Row label="Params" value={sent(req.params) ?? ""} onClick={() => nav.push(<ParamsScreen id={id} />, "Params")} />
        <Row label="Headers" value={sent(req.headers) ?? ""} onClick={() => nav.push(<HeadersScreen id={id} />, "Headers")} />
        <Row label="Body" value={req.bodyKind === "none" ? "" : req.bodyKind === "json" ? "JSON" : req.bodyKind === "text" ? "Text" : "Form"} onClick={() => nav.push(<BodyScreen id={id} />, "Body")} />
        <Row label="Auth" value={req.auth.kind === "none" ? "" : req.auth.kind === "bearer" ? "Bearer" : "Basic"} onClick={() => nav.push(<AuthScreen id={id} />, "Auth")} />
      </Group>
      <AnimatePresence>
        {picking && (
          <Sheet title="Method" onClose={() => setPicking(false)}>
            <div className="pb-[max(16px,env(safe-area-inset-bottom))]"><Group>
              {METHODS.map((m) => <Row key={m} icon={<MethodTag m={m} />} label={METHOD_DESC[m]} chevron={false}
                right={m === req.method ? <Check size={18} style={{ color: "var(--accent)" }} /> : undefined} onClick={() => { setPicking(false); edit({ ...req, method: m }); }} />)}
            </Group></div>
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}

export function ParamsScreen({ id }: { id: string }) {
  const [req, edit, vars] = useReq(id);
  if (!req) return null;
  return (
    <Screen>
      <Group title="Query"><div /></Group>
      {/* The URL is where the query lives: editing a row writes it there, as on the PC. */}
      <Rows rows={req.params} vars={vars} what="parameter" set={(params) => edit({ ...req, params, url: applyParamsToUrl(req.url, params) })} />
      {req.pathParams.length > 0 && <>
        <Group title="Path"><div /></Group>
        <Note>From the URL's /:name parts; their names change there.</Note>
        <Rows rows={req.pathParams} vars={vars} fixed what="path value" set={(pathParams) => edit({ ...req, pathParams })} />
      </>}
    </Screen>
  );
}

export function HeadersScreen({ id }: { id: string }) {
  const [req, edit, vars] = useReq(id);
  if (!req) return null;
  return <Screen><Rows rows={req.headers} vars={vars} names={COMMON_HEADERS} what="header" set={(headers) => edit({ ...req, headers })} /></Screen>;
}

export function BodyScreen({ id }: { id: string }) {
  const [req, edit, vars] = useReq(id);
  if (!req) return null;
  return (
    <Screen>
      <Seg<BodyKind> value={req.bodyKind} options={[["none", "None"], ["json", "JSON"], ["text", "Text"], ["form", "Form"]]} set={(bodyKind) => edit({ ...req, bodyKind })} />
      {(req.bodyKind === "json" || req.bodyKind === "text") && <>
        <div className="mx-4 mt-3"><VarField multiline value={req.body} onChange={(body) => edit({ ...req, body })} vars={vars} placeholder={req.bodyKind === "json" ? "{ }" : "The body"}
          className="block min-h-[40vh] w-full resize-none rounded-[10px] border border-subtle bg-app p-3 font-mono text-[13px] leading-[1.5] text-text-primary outline-none [field-sizing:content] focus:border-[var(--accent)]" /></div>
        {req.bodyKind === "json" && <div className="mx-4 mt-2"><Button onClick={() => edit({ ...req, body: formatBody(req.body, "json") })} className="w-full">Format the JSON</Button></div>}
      </>}
      {req.bodyKind === "form" && <Rows rows={req.formRows} vars={vars} what="field" set={(formRows) => edit({ ...req, formRows })} />}
      {req.bodyKind === "none" && <Note>No body is sent.</Note>}
    </Screen>
  );
}

export function AuthScreen({ id }: { id: string }) {
  const [req, edit, vars] = useReq(id);
  if (!req) return null;
  const a = req.auth;
  const set = (auth: Auth) => edit({ ...req, auth });
  return (
    <Screen>
      <Seg<Auth["kind"]> value={a.kind} options={[["none", "None"], ["bearer", "Bearer"], ["basic", "Basic"]]}
        set={(k) => set(k === "bearer" ? { kind: "bearer", token: "" } : k === "basic" ? { kind: "basic", user: "", pass: "" } : { kind: "none" })} />
      <div className="mx-4 mt-3 space-y-2">
        {a.kind === "bearer" && <VarField value={a.token} onChange={(token) => set({ ...a, token })} vars={vars} placeholder="Token, or {{token}}" className={field} />}
        {a.kind === "basic" && <>
          <VarField value={a.user} onChange={(user) => set({ ...a, user })} vars={vars} placeholder="User" className={field} />
          <VarField value={a.pass} type="password" onChange={(pass) => set({ ...a, pass })} vars={vars} placeholder="Password" className={field} />
        </>}
      </div>
      {a.kind === "none" && <Note>Nothing is added; a header of your own still goes.</Note>}
    </Screen>
  );
}
