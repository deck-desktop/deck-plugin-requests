// The collections as the phone's screens read them: one copy for every screen in the stack (a pushed screen still sees
// it change), read again every few seconds while the app is in front, since the PC edits the same file. Choosing the
// workspace or the environment writes it, as the PC's pickers do. An edit to a request shows at once and is written a
// moment after the typing stops (or before a send), on the file as it is then; a poll does not undo one still waiting.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "../../shim/mobile.js";
import { loadCollections, saveCollections, type Collections, type Request } from "../httpclient";

const EVERY = 5000, SAVE_AFTER = 600;

interface Store {
  c: Collections | null; reload: () => Promise<void>; change: (f: (c: Collections) => Collections) => Promise<void>;
  /** A request as edited: shown now, written soon. */ edit: (r: Request) => void;
  /** Write the edits still waiting, now. */ flush: () => Promise<void>;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [c, setC] = useState<Collections | null>(null);
  const last = useRef("");
  const pending = useRef<Record<string, Request>>({}), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reload = useCallback(async () => {
    if (Object.keys(pending.current).length) return;
    const next = await loadCollections();
    const text = JSON.stringify(next);
    if (text !== last.current) { last.current = text; setC(next); }
  }, []);
  useEffect(() => {
    void reload();
    const t = setInterval(() => { if (!document.hidden) void reload(); }, EVERY);
    return () => clearInterval(t);
  }, [reload]);
  // Read fresh, changed and written at once: the PC may have written since this copy was read.
  const change = useCallback(async (f: (c: Collections) => Collections) => {
    try { await saveCollections(f(await loadCollections())); await reload(); }
    catch (e) { toast(`Could not save it: ${String((e as Error)?.message ?? e)}`, "error"); }
  }, [reload]);
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const waiting = pending.current;
    if (!Object.keys(waiting).length) return;
    pending.current = {};
    // Only the requests still there: one deleted on the PC meanwhile is not brought back, outside any folder.
    await change((x) => ({ ...x, requests: { ...x.requests, ...Object.fromEntries(Object.entries(waiting).filter(([id]) => x.requests[id])) } }));
  }, [change]);
  const edit = useCallback((r: Request) => {
    pending.current[r.id] = r;
    setC((x) => x && { ...x, requests: { ...x.requests, [r.id]: r } });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), SAVE_AFTER);
  }, [flush]);
  // Leaving the tab writes what is waiting.
  const latestFlush = useRef(flush);
  latestFlush.current = flush;
  useEffect(() => () => void latestFlush.current(), []);
  return <Ctx.Provider value={{ c, reload, change, edit, flush }}>{children}</Ctx.Provider>;
}
