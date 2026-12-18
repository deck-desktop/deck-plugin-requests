// The collections as the open tab holds them: read when it opens, and again whenever the file changes on disk. Something
// else writes it too (the phone's Requests view, the MCP's requests_send setting variables, a teammate's change via
// team sync), and a tab holding an old copy would write that copy back over theirs on its next save. `saving` says a
// save of the tab's own is waiting: that copy is newer than the file, so the read is skipped.
import { useEffect, useRef } from "react";
import { listen } from "@tauri-apps/api/event";
import { loadCollections, type Collections } from "./httpclient";

export function useCollectionsFile(apply: (c: Collections) => void, saving: () => boolean) {
  const latest = useRef({ apply, saving });
  latest.current = { apply, saving };
  useEffect(() => {
    let live = true;
    const read = () => void loadCollections().then((c) => { if (live) latest.current.apply(c); });
    read();
    const un = listen<string[]>("config-changed", (e) => { if (e.payload.includes("requests-collections") && !latest.current.saving()) read(); });
    return () => { live = false; void un.then((f) => f()); };
  }, []);
}
