// Provably-fair helpers (Stake-style), used identically by the game and the
// checker panel — one implementation, so a "match" means the same thing
// on both sides.
//
// Algorithm:
//   serverSeed   32 random bytes, hex (64 chars). Secret until the game ends.
//   hash         SHA-256(serverSeed-as-UTF8-hex-text), shown BEFORE the game.
//   mines        HMAC-SHA256(key = serverSeed text,
//                            msg = `${clientSeed}:${nonce}:${counter}`)
//                digests -> uint32 chunks -> floats in [0,1) -> Fisher-Yates
//                shuffle of tiles 0..24 -> first `numMines` tiles are mines.
//                (Tile numbers shown to users are index + 1, row-major.)
//
// Requires a secure context (https or http://localhost) for crypto.subtle.
import { TOTAL_TILES } from "./game.js";

const enc = new TextEncoder();

function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function generateServerSeed() {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
}

export function randomClientSeed() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return [...bytes].map((b) => chars[b % chars.length]).join("");
}

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return bytesToHex(new Uint8Array(digest));
}

/** Deterministic mine tile indices (0-based, sorted) for a seed triple. */
export async function deriveMinePositions(serverSeed, clientSeed, nonce, numMines) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(serverSeed),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  // Fisher-Yates needs TOTAL_TILES - 1 floats; each HMAC digest gives 8.
  const floats = [];
  for (let counter = 0; floats.length < TOTAL_TILES - 1; counter++) {
    const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`${clientSeed}:${nonce}:${counter}`));
    const view = new DataView(sig);
    for (let i = 0; i < 8 && floats.length < TOTAL_TILES - 1; i++) {
      floats.push(view.getUint32(i * 4) / 2 ** 32);
    }
  }

  const tiles = Array.from({ length: TOTAL_TILES }, (_, i) => i);
  for (let i = TOTAL_TILES - 1, f = 0; i > 0; i--, f++) {
    const j = Math.floor(floats[f] * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles.slice(0, numMines).sort((a, b) => a - b);
}
