// Checks the published Simpelfy catalog the way Simpelfy Hub does, from the outside:
//  - catalog.json and catalog.json.sig as served at the release "catalog" (what the Hub downloads)
//    are byte-identical to the copies in this repository (catalog/);
//  - the Ed25519 signature is valid for the PUBLIC key built into Simpelfy Hub;
//  - schema, versions (stable is never a pre-release), SHA-256 and sizes are well-formed;
//  - every installer URL is https on github.com, downloads, and has exactly the size and SHA-256 in the
//    catalog.
// No secrets needed. Runs in GitHub Actions (.github/workflows/verify.yml) and locally:
//   node tools/verify-catalog.mjs
import crypto from "node:crypto";
import fs from "node:fs";

const PUBKEY = "kJZQZzz/d0FcxCel27KpT0K6e1VoZogNKV7fEe2WteE=";
const SERVED = "https://github.com/jappersleffers4/Simpelfy-Releases/releases/download/catalog/catalog.json";
if (!fs.existsSync(new URL("../catalog/catalog.json", import.meta.url))) {
  console.log("Nog geen catalogus gepubliceerd.");
  process.exit(0);
}
const local = fs.readFileSync(new URL("../catalog/catalog.json", import.meta.url));
const localSig = fs.readFileSync(new URL("../catalog/catalog.json.sig", import.meta.url), "utf8").trim();
let failures = 0;
const fail = (m) => {
  failures++;
  console.log("FOUT  " + m);
};
const ok = (m) => console.log("OK    " + m);

const get = async (url) => {
  const r = await fetch(url, { redirect: "follow", headers: { "User-Agent": "Simpelfy-Releases-verify" } });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
};

// GitHub serves a replaced release asset after a short delay (about 1-2 minutes): wait up to 5 minutes
// until the served catalog is the committed one.
let served, servedSig;
for (let i = 0; i < 30; i++) {
  served = await get(SERVED);
  servedSig = (await get(SERVED + ".sig")).toString("utf8").trim();
  if (served.equals(local) && servedSig === localSig) break;
  await new Promise((r) => setTimeout(r, 10000));
}
served.equals(local) ? ok("gepubliceerde catalog.json = catalog/catalog.json") : fail("gepubliceerde catalog.json wijkt af van catalog/catalog.json");
servedSig === localSig ? ok("gepubliceerde handtekening = catalog/catalog.json.sig") : fail("gepubliceerde handtekening wijkt af");

const key = crypto.createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x: Buffer.from(PUBKEY, "base64").toString("base64url") }, format: "jwk" });
crypto.verify(null, served, key, Buffer.from(servedSig, "base64")) ? ok("Ed25519-handtekening geldig") : fail("Ed25519-handtekening ONGELDIG");

const cat = JSON.parse(served.toString("utf8"));
cat.schema === 1 ? ok(`schema 1, volgnummer ${cat.sequence}`) : fail(`schema ${cat.schema}`);
const semver = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
for (const p of [cat.hub, ...(cat.products ?? [])].filter(Boolean)) {
  for (const ch of ["stable", "beta"]) {
    const r = p.releases?.[ch];
    if (!r) continue;
    const tag = `${p.id} ${ch} ${r.version}`;
    if (!semver.test(r.version)) fail(`${tag}: versie`);
    if (ch === "stable" && r.version.includes("-")) fail(`${tag}: stable mag geen pre-release zijn`);
    if (!/^[0-9a-f]{64}$/.test(r.sha256)) fail(`${tag}: sha256`);
    const u = new URL(r.url);
    if (u.protocol !== "https:" || u.hostname !== "github.com") fail(`${tag}: url ${r.url}`);
    try {
      const bytes = await get(r.url);
      const sha = crypto.createHash("sha256").update(bytes).digest("hex");
      if (bytes.length !== r.size) fail(`${tag}: grootte ${bytes.length}, catalogus ${r.size}`);
      else if (sha !== r.sha256) fail(`${tag}: SHA-256 wijkt af`);
      else ok(`${tag}: ${r.size} bytes, SHA-256 klopt`);
    } catch (e) {
      fail(`${tag}: ${e.message}`);
    }
  }
}
console.log(failures ? `\n${failures} fout(en)` : "\nAlles in orde");
process.exit(failures ? 1 : 0);
