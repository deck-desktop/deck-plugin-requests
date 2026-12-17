// One request on the phone: where it goes (its method and URL, variables left as written), Send where the thumb is, and
// what came back: the status, how long it took and how big it was, then its body (pretty when JSON, the picture when an
// image), its headers and its tests. A send is the plugin's own (runSavedRequest, as the MCP's requests_send): the
// request as saved, the active environment, its scripts, and what they set written back.
import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "../../shim/mobile.js";
import { bodyLanguage, envVars, formatBody, formatSize, mediaDataUri, responseMedia, substitute } from "../httpclient";
import { runSavedRequest, type RunOutcome } from "../httprun";
import { MethodTag } from "./Mobile";
import { useStore } from "./store";

/** What is drawn of a body: past this a phone only scrolls, so the rest is left to the PC. */
const SHOWN = 200_000;
const tone = (s: number) => (s >= 500 ? "#f87171" : s >= 400 ? "#fbbf24" : s >= 300 ? "#60a5fa" : "#4ade80");
type Tab = "body" | "headers" | "tests";

export function MobileRequest({ id }: { id: string }) {
  const { c, reload } = useStore();
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<RunOutcome | null>(null);
  const [tab, setTab] = useState<Tab>("body");
  const req = c?.requests[id];
  if (!req) return <p className="px-5 py-5 text-[14px] text-text-muted">{c ? "This request is gone." : "Reading…"}</p>;
  const send = async () => {
    setBusy(true);
    try { setOut(await runSavedRequest(id)); } catch (e) { setOut({ result: null, pre: null, post: null, error: String((e as Error)?.message ?? e), envChanges: {}, envSaved: true }); }
    finally { setBusy(false); void reload(); }
  };
  const url = substitute(req.url, envVars(c!));
  const r = out?.result, tests = [...(out?.pre?.tests ?? []), ...(out?.post?.tests ?? [])];
  const media = r ? responseMedia(r.headers) : null;
  const text = r && !media ? formatBody(r.body, bodyLanguage(r.headers)) : "";
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto pb-4">
        <div className="mx-4 mt-3 flex items-start gap-2 rounded-[14px] bg-panel px-3 py-3">
          <MethodTag m={req.method} />
          <span className="min-w-0 flex-1 select-text break-all font-mono text-[13px] text-text-primary">
            {req.url || "No URL"}
            {/* Where it goes with this environment, when the URL has variables in it. */}
            {url !== req.url && <span className="mt-1 block text-[12px] text-text-muted">{url}</span>}
          </span>
        </div>
        {out?.error && <p className="mx-5 mt-3 select-text text-[13.5px] text-red-400">{out.error.replace(/^Error:\s*/, "")}</p>}
        {r && <>
          <div className="mx-5 mt-4 flex items-baseline gap-2 text-[13px] text-text-muted">
            <span className="text-[17px] font-semibold" style={{ color: tone(r.status) }}>{r.status}</span>
            <span className="min-w-0 flex-1 truncate">{r.status_text}</span>
            <span className="shrink-0 tabular-nums">{r.elapsed_ms} ms · {formatSize(r.size)}</span>
          </div>
          <div className="mx-4 mt-3 flex gap-1 rounded-full bg-panel p-1">
            {(["body", "headers", ...(tests.length ? ["tests"] : [])] as Tab[]).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={"h-8 flex-1 rounded-full text-[13px] capitalize " + (tab === t ? "bg-card text-text-primary" : "text-text-muted")}>
                {t === "headers" ? `Headers ${r.headers.length}` : t === "tests" ? `Tests ${tests.filter((x) => x.passed).length}/${tests.length}` : "Body"}
              </button>
            ))}
          </div>
          {tab === "body" && (media === "image"
            ? <img src={mediaDataUri(r)} alt="The response" className="mx-4 mt-3 max-w-[calc(100%-32px)] rounded-[10px]" />
            : media ? <p className="mx-5 mt-3 text-[13.5px] text-text-muted">A {media} response: open it on the PC.</p>
            : <pre className="mx-4 mt-3 select-text whitespace-pre-wrap break-all rounded-[10px] bg-panel p-3 font-mono text-[12px] leading-[1.5] text-text-secondary">
                {text.length > SHOWN ? text.slice(0, SHOWN) : text || "(empty)"}
                {(text.length > SHOWN || r.truncated) && <span className="mt-2 block text-text-muted">{r.truncated ? "Deck cut this response short." : "The rest is on the PC."}</span>}
              </pre>)}
          {tab === "headers" && (
            <div className="mx-4 mt-3 overflow-hidden rounded-[10px] bg-panel">
              {r.headers.map(([k, v], i) => (
                <div key={i} className="select-text border-t border-subtle px-3 py-2 first:border-t-0">
                  <div className="font-mono text-[12px] text-text-muted">{k}</div>
                  <div className="break-all font-mono text-[12.5px] text-text-primary">{v}</div>
                </div>
              ))}
            </div>
          )}
          {tab === "tests" && (
            <div className="mx-4 mt-3 overflow-hidden rounded-[10px] bg-panel">
              {tests.map((t, i) => (
                <div key={i} className="border-t border-subtle px-3 py-2 text-[13.5px] first:border-t-0">
                  <span style={{ color: t.passed ? "#4ade80" : "#f87171" }}>{t.passed ? "Passed" : "Failed"}</span> <span className="text-text-primary">{t.name}</span>
                  {t.error && <div className="select-text text-[12.5px] text-text-muted">{t.error}</div>}
                </div>
              ))}
            </div>
          )}
        </>}
      </div>
      <div className="shrink-0 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
        <Button kind="primary" icon={<Send size={17} />} disabled={busy || !req.url} onClick={() => void send()} className="w-full">{busy ? "Sending…" : "Send"}</Button>
      </div>
    </div>
  );
}
