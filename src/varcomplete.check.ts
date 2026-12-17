// node: npx tsx src/varcomplete.check.ts — the {{variable}} and header-name completion both fields share.
import assert from "node:assert/strict";
import { acceptVar, matchVars, matchWhole, openToken, varEntries } from "./varcomplete";

assert.deepEqual(openToken("{{ba", 4), { at: 0, filter: "ba" });
assert.equal(openToken("{{base}}/x", 10), null, "a closed token is not open");
assert.deepEqual(openToken("a {{x}} {{", 10), { at: 8, filter: "" }, "the last {{ counts");
assert.equal(openToken("no braces", 3), null);

const e = varEntries({ token: "abc", base: "http://h" });
assert.deepEqual(e.slice(0, 2).map((x) => x.name), ["base", "token"], "environment first, sorted");
assert.ok(e.some((x) => x.name === "$guid" && x.dynamic), "then the generators");
assert.deepEqual(matchVars(e, "ba").map((x) => x.name), ["base"]);
assert.ok(matchVars(e, "$").every((x) => x.dynamic), "$ lists the generators");

assert.deepEqual(acceptVar("{{ba/x", 4, 0, "base"), { text: "{{base}}/x", caret: 8 });
assert.deepEqual(acceptVar("{{ba}}/x", 4, 0, "base"), { text: "{{base}}/x", caret: 8 }, "an existing }} is swallowed");

const h = [{ name: "Accept" }, { name: "Accept-Language" }, { name: "Content-Type" }];
assert.deepEqual(matchWhole(h, "acc").map((x) => x.name), ["Accept", "Accept-Language"]);
assert.deepEqual(matchWhole(h, "accept").map((x) => x.name), ["Accept-Language"], "the exact name is not offered again");
assert.equal(matchWhole(h, "").length, 3);
console.log("varcomplete: all checks pass");
