// Requests: build, send and save HTTP requests, in a pane. Deck's built-in HTTP client until 1.1.
//
// The sending is still Deck's (http.rs: no CORS, a size cap, a timeout, cancellation), reached
// through the bridge; everything else, the collections, environments, scripts and history, is
// the plugin's. Saved data moved with it: Deck renames the http-* config files to requests-* at
// startup, so a collection made in the old tab is here unchanged.
import { useSettings, saveSettings } from "../shim/settings.js";
import { Row } from "../shim/ui.js";
import Requests from "./Requests";
import { stopHttpSend } from "./httpsend";
import { releaseWorker } from "./httpscript";
import { startTeamSync, stopTeamSync } from "./teamlive";

// Workspaces shared with a Deck team keep in step while the tab is closed too. On the PC only: the phone's frame
// (where window.__deck.mobile is) imports this file for its Mobile view, and the PC is already the one syncing.
if (!(window as unknown as { __deck?: { mobile?: unknown } }).__deck?.mobile) void startTeamSync().catch((e) => console.warn("[requests] starting team sync failed", e));

export const PaneView = () => <Requests />;

// Its tab on Deck's phone app: the collections, each request sent from its own screen (mobile/Mobile.tsx).
export { Mobile } from "./mobile/Mobile";

// Defaults only: a rebinding in Settings > Keybindings wins. Handled in Requests.tsx.
export const keybindings = () => [
  { id: "send", title: "Send the request", defaultChord: "ctrl+enter" },
  { id: "save", title: "Save the request", defaultChord: "ctrl+s" },
  { id: "rename", title: "Rename a request or folder", defaultChord: "f2" },
];

/** Whether the MCP tools return secrets in full. A Deck setting, because the MCP server reads it. */
export function Settings() {
  const s = useSettings();
  // Deck's own settings row and switch, so this reads as part of the Settings screen around it.
  return (
    <Row
      title="Reveal secrets to MCP"
      desc={"Off: environment values and auth credentials come back masked, so tokens stay out of an "
        + "agent's transcript and its logs. On: they are returned in full. The agent can always "
        + "write them either way."}
      on={s.httpMcpRevealSecrets}
      onChange={(on) => void saveSettings({ ...s, httpMcpRevealSecrets: on })}
    />
  );
}

export function dispose() {
  stopTeamSync();
  void stopHttpSend.then((f) => { if (f) f(); });
  releaseWorker();
}
