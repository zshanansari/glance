/**
 * Builds a debug Glance.app for testing, and opens it (`pnpm app`).
 *
 * macOS keeps one Calendar grant per app identifier and checks it against the
 * signature. A test build signed ad hoc carries Glance's identifier with a
 * signature that matches nothing else, so running it can take Calendar access
 * from an installed Glance. So this signs with APPLE_SIGNING_IDENTITY, or else
 * with the release certificate when the keychain has it, and falls back to an
 * ad-hoc signature, with a warning, only when there is neither.
 *
 *   pnpm app             build and open
 *   pnpm app --no-open   build only
 */
import { spawnSync } from "node:child_process";
import { DEFAULT_IDENTITY, keychainHasIdentity, signedWithCertificate } from "./signing.mjs";

const APP = "src-tauri/target/debug/bundle/macos/Glance.app";

function chooseIdentity() {
  const asked = (process.env.APPLE_SIGNING_IDENTITY ?? "").trim();
  if (asked) return asked;
  return keychainHasIdentity(DEFAULT_IDENTITY) ? DEFAULT_IDENTITY : null;
}

const identity = chooseIdentity();
const env = { ...process.env };
if (identity && identity !== "-") {
  env.APPLE_SIGNING_IDENTITY = identity;
  console.log(`Signing the test build with "${identity}".`);
} else {
  delete env.APPLE_SIGNING_IDENTITY;
  console.warn(
    `No "${DEFAULT_IDENTITY}" certificate in the keychain, so this build is signed ad hoc.\n` +
      "Running it can take Calendar access from an installed Glance, which then asks\n" +
      "again. Set APPLE_SIGNING_IDENTITY to a code-signing certificate to avoid that.\n",
  );
}

const build = spawnSync(
  "pnpm",
  ["tauri", "build", "--debug", "--bundles", "app", "--config", "src-tauri/tauri.dev.conf.json"],
  { stdio: "inherit", env },
);
if (build.status !== 0) process.exit(build.status ?? 1);

if (identity && identity !== "-" && !signedWithCertificate(APP)) {
  console.error(`${APP} did not come out signed with "${identity}".`);
  process.exit(1);
}

if (!process.argv.includes("--no-open")) {
  spawnSync("open", [APP], { stdio: "inherit" });
}
