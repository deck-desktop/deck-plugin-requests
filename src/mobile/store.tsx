// The collections as the phone's screens read them: one copy for every screen in the stack (a pushed screen still sees
// it change), read again every few seconds while the app is in front, since the PC edits the same file. Choosing the
// workspace or the environment writes it, as the PC's pickers do.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "../../shim/mobile.js";
import { loadCollections, saveCollections, type Collections } from "../httpclient";

const EVERY = 5000;

interface Store { c: Collections | null; reload: () => Promise<void>; change: (f: (c: Collections) => Collections) => Promise<void> }
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [c, setC] = useState<Collections | null>(null);
  const last = useRef("");
  const reload = useCallback(async () => {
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
  return <Ctx.Provider value={{ c, reload, change }}>{children}</Ctx.Provider>;
}
