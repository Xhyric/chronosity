# Chronosity Sync Protocol (v1)

This is the single source of truth for how two Chronosity devices reconcile a
shared folder. It is intentionally simple, deterministic, and non-blocking.

## Transport

- Peers discover each other via mDNS (`_chronosity._tcp.local.`) and connect
  over TCP secured with **mutual TLS**, pinning each peer's self-signed
  certificate by its BLAKE3 fingerprint (see `network/session.rs`).
- All application messages are exchanged as **length-prefixed frames**
  (4-byte big-endian length + payload).
- Control messages are JSON (`sync/protocol.rs::Msg`). Bulk file content is
  sent as raw binary frames immediately following the relevant control
  message.

## Single initiator per pair

To avoid interleaving two independent request/response streams, exactly one
side drives a connection: the device with the **lexicographically smaller
device id dials** and acts as the initiator. The other device only accepts and
responds. The initiator performs both pull (remote -> local) and push
(local -> remote) so a single connection fully reconciles the folder.

## Folder matching

Each sync root has a `folder_key` (defaults to the folder label). Two devices
sync the roots whose `folder_key` values match.

## Manifests

A manifest is the list of indexed entries for a folder:

```
ManifestEntry {
  rel_path: string,         // forward-slash relative path
  hash: string | null,      // BLAKE3 hex; null for tombstones
  size: i64,
  mtime_ns: i64,            // modification time, nanoseconds since epoch
  version_vector: string,   // JSON object { device_id: counter }
  is_tombstone: bool
}
```

## Version vectors and causality

Every file carries a version vector. On each local modification the editing
device increments its own counter. Comparing two vectors yields:

- `Equal` - identical history, nothing to do.
- `Descendant` - local strictly dominates remote (local is newer).
- `Ancestor` - remote strictly dominates local (remote is newer).
- `Concurrent` - neither dominates: a genuine conflict.

## Reconciliation (initiator)

For each `rel_path` in the union of the local and remote manifests:

| Local | Remote | Decision |
|-------|--------|----------|
| missing | present (file) | Pull |
| missing | present (tombstone) | record tombstone locally |
| present (file) | missing | Push |
| present (tombstone) | missing | nothing |
| present | present, `Equal` | nothing |
| present | present, `Descendant` (local newer) | Push (or PushDelete) |
| present | present, `Ancestor` (remote newer) | Pull (or PullDelete) |
| present | present, `Concurrent` | **conflict resolution** |

## Conflict resolution (non-blocking, last-writer-wins)

When two versions are concurrent, the winner is the one with the **most recent
`mtime_ns`**. Ties break on the **larger device id** (deterministic so both
sides agree). Resolution never prompts the user:

- The winning content becomes the canonical file at `rel_path`.
- The losing content is preserved next to it as `rel_path + ".conflict"`.
- The file's version vector is set to the element-wise **merge (max)** of both
  vectors, so the next round converges to `Equal`.
- A row is written to the `conflicts` table and surfaced in the Activity feed.

Because the winner content plus the merged vector are identical on both
devices after a round, the folder converges. The `.conflict` sidecar, being a
new file, is itself synced so both devices retain the conflicting copy.

## File transfer

`GetFile { key, rel }` ->
`FileStart { found, size }` followed by `ceil(size / CHUNK)` raw binary frames
(`CHUNK = 4 MiB`). The receiver verifies the assembled bytes hash to the
expected BLAKE3 before committing the file. `transfer_queue` tracks in-flight
transfers for progress and retry.

## Echo suppression

When the syncer writes a pulled file it also updates the index row to
`status = synced` with the new hash. When the filesystem watcher later observes
that write, the recomputed hash already matches the stored hash, so the change
is treated as a no-op. This prevents a write -> watch -> resync echo loop.

## Auto-reconnect

The mesh connector retries trusted, discovered peers on a fixed interval, so a
dropped connection (sleep, Wi-Fi loss) re-establishes automatically once the
peer is reachable again. Offline edits accumulate in the local index and event
log and reconcile on the next successful connection.
