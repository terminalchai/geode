import type { Trigger } from "../schedule/schedule.ts";
import type { StorageClient } from "../storage/storage.ts";
import { MANIFEST_KEY } from "./plan.ts";

// manifestUnchanged reports whether the remote manifest still has the ETag recorded after the last
// completed pass. A failed or incomplete HEAD falls through to a full pass.
export async function manifestUnchanged(
  storage: StorageClient,
  previousEtag: string,
): Promise<boolean> {
  const head = await storage.headObject(MANIFEST_KEY);
  if (!head.ok || head.etag === null) {
    return false;
  }

  return head.etag === previousEtag;
}

// shouldProbe reports whether a trigger may use the manifest shortcut. Pending local work and
// passes that promise a complete reconcile always take the full path.
export function shouldProbe(trigger: Trigger, pendingVaultChange: boolean): boolean {
  if (pendingVaultChange) {
    return false;
  }

  return trigger === "focus" || trigger === "poll";
}
