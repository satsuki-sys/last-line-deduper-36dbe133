# Last-Line Deduper

[![make.fun competition](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/c/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/satsuki-sys/last-line-deduper-36dbe133/rank.svg)](https://make.fun/c/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/satsuki-sys/last-line-deduper-36dbe133/reward.svg)](https://make.fun/c/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

Entry for the make.fun bounty
[Last-Line Deduper: fastest Node 22 dedup](https://make.fun/c/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133):
keep exactly the last occurrence of each distinct line of a text file,
in order of last occurrences, byte-exact, as fast as possible.

`main.ts` (Node 22, built-in modules only) reads the single
`/input/<id>.in` file (or `$MAKEFUN_INPUT_DIR`) and writes
`/output/<id>.out` (or `$MAKEFUN_OUTPUT_DIR`). It walks the input
bytes backwards, hashing each byte as the scan passes it, and uses an
open-addressing hash table of the distinct lines met so far — meeting
a line first from the end means that copy is its last occurrence.
Hash hits are always confirmed by comparing the full bytes, so hash
collisions never merge different lines. Lines are handled purely as
byte ranges (no decoding), so byte-order marks and other special
characters pass through unchanged, and LF is the only terminator.

Referral: join make.fun with code `27qytqes`
(https://make.fun/r/27qytqes).
