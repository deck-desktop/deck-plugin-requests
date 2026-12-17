// The Requests plugin's tab on Deck's phone app (the `Mobile` export), drawn with Deck's phone kit (shim/mobile.js): the
// active workspace and its environment, then its collections, each folder a screen of its own, each request opening a
// screen to send it from (MobileRequest.tsx). It runs on the phone, in a sandboxed frame of Deck's phone app, from this
// same plugin.js: the collections are the PC's file, and a send goes out from the PC (Deck's http_send), as on the PC.
// Editing a request is the PC's for now.
import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Check, Folder as FolderIcon, Layers, Variable } from "lucide-react";
import { Group, Row, Sheet, Stack, useNav } from "../../shim/mobile.js";
import type { Collections } from "../httpclient";
import { METHOD_HEX } from "../methods";
import { MobileRequest } from "./MobileRequest";
import { StoreProvider, useStore } from "./store";

/** A request's method as the PC's tree shows it, in its colour. */
export const MethodTag = ({ m }: { m: keyof typeof METHOD_HEX }) => (
  <span className="w-[30px] shrink-0 text-center font-mono text-[10.5px] font-bold" style={{ color: METHOD_HEX[m] }}>{m === "DELETE" ? "DEL" : m === "OPTIONS" ? "OPT" : m}</span>
);

/** A folder's rows: its folders, then its requests, in the order the PC keeps; the collections when `folder` is null. */
function Items({ c, folder }: { c: Collections; folder: string | null }) {
  const nav = useNav();
  const ids = folder === null
    ? c.folders.filter((f) => f.parentId === null && f.workspaceId === c.activeWorkspaceId).map((f) => f.id)
    : c.folders.find((f) => f.id === folder)?.children ?? [];
  const rows = ids.map((id) => {
    const f = c.folders.find((x) => x.id === id);
    if (f) return <Row key={id} icon={<FolderIcon size={19} />} label={f.name} note={`${f.children.length} item${f.children.length === 1 ? "" : "s"}`}
      onClick={() => nav.push(<FolderScreen id={id} />, f.name)} />;
    const r = c.requests[id];
    return r && <Row key={id} icon={<MethodTag m={r.method} />} label={r.name} note={r.url || "No URL"} onClick={() => nav.push(<MobileRequest id={id} />, r.name)} />;
  });
  if (!rows.some(Boolean)) return <p className="px-5 py-4 text-[14px] text-text-muted">{folder === null ? "No collections in this workspace yet. Make one on the PC." : "Nothing in here yet."}</p>;
  return <Group title={folder === null ? "Collections" : undefined}>{rows}</Group>;
}

function FolderScreen({ id }: { id: string }) {
  const { c } = useStore();
  return <div className="min-h-0 flex-1 overflow-y-auto pb-6">{c && <Items c={c} folder={id} />}</div>;
}

function Home() {
  const { c, change } = useStore();
  const [picking, setPicking] = useState<"workspace" | "environment" | null>(null);
  if (!c) return <p className="px-5 py-5 text-[14px] text-text-muted">Reading the collections…</p>;
  const ws = c.workspaces.find((w) => w.id === c.activeWorkspaceId);
  const envs = c.environments.filter((e) => e.workspaceId === ws?.id);
  const env = envs.find((e) => e.id === ws?.activeEnvId);
  const pick = (f: (c: Collections) => Collections) => { setPicking(null); void change(f); };
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pb-6">
      <Group>
        {c.workspaces.length > 1 && <Row icon={<Layers size={19} />} label="Workspace" value={ws?.name ?? "None"} onClick={() => setPicking("workspace")} />}
        <Row icon={<Variable size={19} />} label="Environment" value={env?.name ?? "None"} onClick={() => setPicking("environment")} />
      </Group>
      <Items c={c} folder={null} />
      <AnimatePresence>
        {picking === "workspace" && (
          <Sheet title="Workspace" onClose={() => setPicking(null)}>
            <div className="pb-[max(16px,env(safe-area-inset-bottom))]"><Group>
              {c.workspaces.map((w) => <Row key={w.id} label={w.name} chevron={false} right={w.id === ws?.id ? <Check size={18} style={{ color: "var(--accent)" }} /> : undefined}
                onClick={() => pick((x) => ({ ...x, activeWorkspaceId: w.id }))} />)}
            </Group></div>
          </Sheet>
        )}
        {picking === "environment" && ws && (
          <Sheet title="Environment" onClose={() => setPicking(null)}>
            <div className="pb-[max(16px,env(safe-area-inset-bottom))]"><Group>
              {[{ id: null, name: "No environment" }, ...envs].map((e) => (
                <Row key={e.id ?? "none"} label={e.name} chevron={false} right={(e.id ?? null) === (ws.activeEnvId ?? null) ? <Check size={18} style={{ color: "var(--accent)" }} /> : undefined}
                  onClick={() => pick((x) => ({ ...x, workspaces: x.workspaces.map((w) => (w.id === ws.id ? { ...w, activeEnvId: e.id } : w)) }))} />
              ))}
            </Group></div>
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Mobile(_: { cwd: string; paneId?: string }) {
  return <div className="flex h-full min-h-0 flex-col bg-app text-text-primary"><StoreProvider><Stack root={<Home />} /></StoreProvider></div>;
}
