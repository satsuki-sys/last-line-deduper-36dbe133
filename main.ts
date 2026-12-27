// Last-Line Deduper: keep the last occurrence of each distinct line,
// in order of last occurrences, byte-exact.
//
// Strategy: read the whole input as bytes and walk it backwards line by
// line, hashing each byte as the scan passes it, so scanning and
// hashing are a single pass. Walking backwards means the first time a
// line is met is its last occurrence: an open-addressing table (linear
// probing) of the distinct lines met so far decides keep vs. drop.
// A hash hit is always confirmed by comparing the full bytes, so
// different lines that collide under the hash are still told apart.
// Kept line ranges are collected in reverse order, then copied forward
// into one output buffer. No string decoding anywhere: lines are byte
// ranges, so a byte-order mark or any other bytes pass through as-is,
// and LF is the only line terminator.
//
// Tuning (measured on the practice file against variants): a plain
// Uint8Array view indexes faster than the Buffer; the scan loop is
// unrolled by four; the table is sized to a power of two above n/4
// slots (load factor stays under ~0.45 on the stated test sizes,
// while a bigger table only costs zeroing time); the kept-ranges
// array starts at n/8 pairs and doubles if a file is mostly distinct
// lines; copying kept bytes with a plain loop beats Buffer.copy for
// the many short lines these files hold.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const names = readdirSync(inDir);
let id = "";
for (let i = 0; i < names.length; i++) {
  const name = names[i];
  if (name.endsWith(".in")) {
    id = name.slice(0, -3);
    break;
  }
}
if (id === "" && names.length > 0) id = names[0].replace(/\.[^.]*$/, "");

const buf = readFileSync(inDir + "/" + id + ".in");
const n = buf.length;
const u = new Uint8Array(buf.buffer, buf.byteOffset, n);

// Hash table: parallel arrays of (start offset + 1; 0 = empty) and
// the line's hash. Grows (rehashing) if it ever gets too full, which
// the initial sizing should prevent on the stated test sizes.
let cap = 1024;
while (cap < n / 4) cap <<= 1;
let mask = cap - 1;
let tableStart = new Int32Array(cap);
let tableHash = new Uint32Array(cap);
let distinct = 0;
let growAt = ((cap * 7) / 10) | 0;

function growTable(): void {
  const oldStart = tableStart;
  const oldHash = tableHash;
  cap <<= 1;
  mask = cap - 1;
  growAt = ((cap * 7) / 10) | 0;
  tableStart = new Int32Array(cap);
  tableHash = new Uint32Array(cap);
  for (let i = 0; i < oldStart.length; i++) {
    const s = oldStart[i];
    if (s !== 0) {
      const hash = oldHash[i];
      let slot = hash & mask;
      while (tableStart[slot] !== 0) slot = (slot + 1) & mask;
      tableStart[slot] = s;
      tableHash[slot] = hash;
    }
  }
}

// Kept lines in reverse order of last occurrence: interleaved
// [start, length] pairs, doubling when full.
let keptCap = Math.max(16, (n / 8) | 0);
let kept = new Int32Array(keptCap * 2);
let keptCount = 0;
let outLen = 0;

// Walk backwards. `lineEnd` is the exclusive end of the current line
// (the index of its LF); the file ends with one LF, so the last line
// ends at n - 1. The scan hashes bytes from the line's end to its
// start (FNV-1a style); i = -1 is the sentinel that flushes the
// first line.
let lineEnd = n - 1;
let h = 0;

for (let i = n - 2; i >= -1; i--) {
  for (;;) {
    if (i < 0 || u[i] === 10) break;
    h = Math.imul(h ^ u[i], 0x01000193);
    i--;
    if (i < 0 || u[i] === 10) break;
    h = Math.imul(h ^ u[i], 0x01000193);
    i--;
    if (i < 0 || u[i] === 10) break;
    h = Math.imul(h ^ u[i], 0x01000193);
    i--;
    if (i < 0 || u[i] === 10) break;
    h = Math.imul(h ^ u[i], 0x01000193);
    i--;
  }

  // The line is u[start .. lineEnd).
  const start = i + 1;
  const len = lineEnd - start;

  // Fold in the length and mix once for slot spread.
  let hh = Math.imul(h ^ len, 0x9e3779b1);
  hh ^= hh >>> 13;
  const hash = hh >>> 0;

  let slot = hash & mask;
  for (;;) {
    const s1 = tableStart[slot];
    if (s1 === 0) {
      // First meeting from the end = last occurrence: keep it.
      tableStart[slot] = start + 1;
      tableHash[slot] = hash;
      distinct++;
      if (distinct === growAt) growTable();
      if (keptCount === keptCap) {
        const bigger = new Int32Array(keptCap * 4);
        bigger.set(kept);
        kept = bigger;
        keptCap <<= 1;
      }
      kept[keptCount * 2] = start;
      kept[keptCount * 2 + 1] = len;
      keptCount++;
      outLen += len + 1;
      break;
    }
    if (tableHash[slot] === hash) {
      // Possible duplicate: compare the full bytes. The stored line
      // has the same length exactly when the byte after the compared
      // range is its terminating LF (a line contains no LF).
      const s = s1 - 1;
      let j = 0;
      while (j < len && u[s + j] === u[start + j]) j++;
      if (j === len && u[s + len] === 10) break; // duplicate: drop
    }
    slot = (slot + 1) & mask;
  }

  lineEnd = i;
  h = 0;
}

// Copy the kept lines in forward order (reverse of collection order),
// each with its terminating LF.
const out = Buffer.allocUnsafe(outLen);
let pos = 0;
for (let k = keptCount - 1; k >= 0; k--) {
  const start = kept[k * 2];
  const len = kept[k * 2 + 1];
  for (let j = 0; j < len; j++) out[pos++] = u[start + j];
  out[pos++] = 10;
}

writeFileSync(outDir + "/" + id + ".out", out);
