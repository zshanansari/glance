// What the build scripts share about code signing.
import { spawnSync } from "node:child_process";

/// The self-signed certificate releases are signed with (see docs/release.md).
export const DEFAULT_IDENTITY = "Glance Development";

/** Whether the keychain holds a code-signing certificate with this name. */
export function keychainHasIdentity(identity) {
  const found = spawnSync("security", ["find-identity", "-p", "codesigning"], {
    encoding: "utf8",
  });
  return Boolean(found.stdout?.includes(`"${identity}"`));
}

/**
 * Whether an app is tied to a certificate rather than to this one build.
 * Only then does macOS carry a Calendar grant over to the next build.
 */
export function signedWithCertificate(app) {
  const result = spawnSync("codesign", ["-d", "-r-", app], { encoding: "utf8" });
  const requirement = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  return /designated => .*certificate/.test(requirement);
}
