import { useState } from "react";
import {
  BadgeCheck, CheckCircle2, KeyRound, Loader2, ShieldCheck, XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_MINES, MIN_MINES } from "@/lib/game";
import { deriveMinePositions, sha256Hex } from "@/lib/fairness";
import { cn } from "@/lib/utils";

const labelCls = "text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground";
const monoCls = "font-mono text-[11px] leading-relaxed break-all";

const tilesOf = (game) => game.mines.map((i) => i + 1);

function Field({ label, children }) {
  return (
    <div>
      <p className={labelCls}>{label}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export default function FairnessPanel({ status, fairness }) {
  const { clientSeed, setClientSeed, nonce, nextServerSeedHash, activeFairGame, revealedFairGame } = fairness;
  const revealed = status === "busted" || status === "cashedOut" ? revealedFairGame : null;
  const locked = status === "playing" ? activeFairGame : null;

  const shownHash = revealed?.hash ?? locked?.hash ?? nextServerSeedHash;
  const shownClientSeed = revealed?.clientSeed ?? locked?.clientSeed ?? clientSeed;
  const shownNonce = revealed?.nonce ?? locked?.nonce ?? nonce;

  // --- Checker state (independent of the live game) ---
  const [cServer, setCServer] = useState("");
  const [cClient, setCClient] = useState("");
  const [cNonce, setCNonce] = useState("");
  const [cMines, setCMines] = useState("3");
  const [cHash, setCHash] = useState("");
  const [cTiles, setCTiles] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null);

  const useLastGame = () => {
    if (!revealedFairGame) return;
    setCServer(revealedFairGame.serverSeed);
    setCClient(revealedFairGame.clientSeed);
    setCNonce(String(revealedFairGame.nonce));
    setCMines(String(revealedFairGame.numMines));
    setCHash(revealedFairGame.hash);
    setCTiles(tilesOf(revealedFairGame).join(", "));
    setResult(null);
  };

  const verify = async () => {
    setVerifying(true);
    setResult(null);
    try {
      const n = Number(cNonce);
      const mineCount = Number(cMines);
      if (!cServer.trim()) throw new Error("Enter a server seed.");
      if (!Number.isInteger(n) || n < 0) throw new Error("Nonce must be a whole number ≥ 0.");
      if (!Number.isInteger(mineCount) || mineCount < MIN_MINES || mineCount > MAX_MINES)
        throw new Error(`Mines must be between ${MIN_MINES} and ${MAX_MINES}.`);

      const expectedTiles = cTiles.trim()
        ? [...new Set(cTiles.split(/[,\s]+/).filter(Boolean).map(Number))].sort((a, b) => a - b)
        : null;
      if (expectedTiles && expectedTiles.some((t) => !Number.isInteger(t) || t < 1 || t > 25))
        throw new Error("Mine tiles must be numbers 1–25, comma-separated.");

      const computedHash = await sha256Hex(cServer.trim());
      const computedTiles = (await deriveMinePositions(cServer.trim(), cClient.trim(), n, mineCount)).map((i) => i + 1);
      setResult({
        computedHash,
        hashOk: cHash.trim() ? computedHash.toLowerCase() === cHash.trim().toLowerCase() : null,
        computedTiles,
        tilesOk: expectedTiles
          ? JSON.stringify(expectedTiles) === JSON.stringify([...computedTiles].sort((a, b) => a - b))
          : null,
      });
    } catch (e) {
      setResult({ error: e.message });
    } finally {
      setVerifying(false);
    }
  };

  const CheckRow = ({ ok, label, detail }) => (
    <div className="flex items-start gap-2 text-sm">
      {ok === null ? (
        <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      ) : ok ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
      ) : (
        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
      )}
      <div>
        <span className={cn("font-semibold", ok === false ? "text-red-200" : ok ? "text-emerald-200" : "text-foreground")}>
          {label}
        </span>
        {detail && <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>}
      </div>
    </div>
  );

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between font-headline text-base uppercase tracking-wide">
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-300" /> Provably Fair
          </span>
          <span className={cn(
            "rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em]",
            revealed ? "bg-emerald-400/15 text-emerald-300" : "bg-white/10 text-muted-foreground",
          )}>
            {revealed ? "Seed revealed" : locked ? "Seed locked" : "Next game"}
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <Field label={revealed ? "Server seed hash (published before the game)" : "Server seed hash — this game's mines are locked to this"}>
          <p className={cn(monoCls, "rounded-lg bg-black/25 px-2.5 py-2 text-violet-200")}>{shownHash || "…"}</p>
        </Field>

        {revealed ? (
          <div className="space-y-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.06] p-3.5">
            <Field label="Revealed server seed">
              <p className={cn(monoCls, "rounded-lg bg-black/25 px-2.5 py-2 text-emerald-100")}>{revealed.serverSeed}</p>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Client seed"><p className="font-mono text-sm">{revealed.clientSeed}</p></Field>
              <Field label="Nonce"><p className="text-sm tabular-nums">{revealed.nonce}</p></Field>
            </div>
            <Field label={`Mine tiles (${revealed.numMines})`}>
              <div className="flex flex-wrap gap-1.5">
                {tilesOf(revealed).map((t) => (
                  <span key={t} className="rounded-md bg-red-500/20 px-2 py-0.5 text-xs font-bold tabular-nums text-red-200">{t}</span>
                ))}
              </div>
            </Field>
          </div>
        ) : (
          <div className="grid grid-cols-[1fr_5.5rem] gap-3">
            <div>
              <Label htmlFor="clientSeed" className={labelCls}>Client Seed</Label>
              <div className="relative mt-1">
                <KeyRound className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="clientSeed"
                  value={shownClientSeed}
                  disabled={!!locked}
                  onChange={(e) => setClientSeed(e.target.value.toUpperCase())}
                  className="h-10 pl-8 font-mono text-xs"
                />
              </div>
            </div>
            <Field label="Nonce">
              <p className="pt-2 text-base font-semibold tabular-nums">{shownNonce}</p>
            </Field>
          </div>
        )}

        <div className="space-y-3 border-t border-white/10 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-sm uppercase tracking-wide">Verify a game</h3>
            <Button variant="ghost" size="sm" onClick={useLastGame} disabled={!revealedFairGame}
              className="h-9 rounded-lg text-xs text-violet-300 hover:bg-violet-400/10 hover:text-violet-200">
              Use last game
            </Button>
          </div>

          <div className="space-y-2.5">
            <div>
              <Label htmlFor="ckServer" className={labelCls}>Server Seed</Label>
              <Input id="ckServer" value={cServer} onChange={(e) => setCServer(e.target.value)}
                placeholder="Hex seed revealed after the game" className="mt-1 h-10 font-mono text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label htmlFor="ckClient" className={labelCls}>Client Seed</Label>
                <Input id="ckClient" value={cClient} onChange={(e) => setCClient(e.target.value)}
                  className="mt-1 h-10 font-mono text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label htmlFor="ckNonce" className={labelCls}>Nonce</Label>
                  <Input id="ckNonce" type="number" min="0" value={cNonce} onChange={(e) => setCNonce(e.target.value)}
                    className="mt-1 h-10 font-mono text-xs" />
                </div>
                <div>
                  <Label htmlFor="ckMines" className={labelCls}>Mines</Label>
                  <Input id="ckMines" type="number" min={MIN_MINES} max={MAX_MINES} value={cMines} onChange={(e) => setCMines(e.target.value)}
                    className="mt-1 h-10 font-mono text-xs" />
                </div>
              </div>
            </div>
            <div>
              <Label htmlFor="ckHash" className={labelCls}>Expected Hash <span className="normal-case tracking-normal text-muted-foreground">(optional)</span></Label>
              <Input id="ckHash" value={cHash} onChange={(e) => setCHash(e.target.value)}
                placeholder="SHA-256 shown before the game" className="mt-1 h-10 font-mono text-xs" />
            </div>
            <div>
              <Label htmlFor="ckTiles" className={labelCls}>Mine Tiles <span className="normal-case tracking-normal text-muted-foreground">(optional, 1–25)</span></Label>
              <Input id="ckTiles" value={cTiles} onChange={(e) => setCTiles(e.target.value)}
                placeholder="e.g. 3, 7, 19" className="mt-1 h-10 font-mono text-xs" />
            </div>
          </div>

          <Button onClick={verify} disabled={verifying} className="h-11 w-full">
            {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {verifying ? "Verifying…" : "Verify"}
          </Button>

          {result && (
            <div className={cn(
              "space-y-2.5 rounded-2xl border p-3.5",
              result.error ? "border-red-400/30 bg-red-500/10" : "border-white/10 bg-white/[0.03]",
            )}>
              {result.error ? (
                <p className="text-sm font-medium text-red-200">{result.error}</p>
              ) : (
                <>
                  <CheckRow ok={result.hashOk} label="Server seed hash"
                    detail={<span className={monoCls}>{result.computedHash}</span>} />
                  <CheckRow ok={result.tilesOk} label="Mine positions"
                    detail={<span>Computed tiles: {result.computedTiles.join(", ")}</span>} />
                  <p className="text-xs text-muted-foreground">
                    {result.hashOk === false || result.tilesOk === false
                      ? "Mismatch — these values do not reproduce that game."
                      : "Recomputed from the seeds above with the same algorithm the game uses."}
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          How it works: the SHA-256 hash of the secret server seed is shown before you bet.
          Mine tiles are picked by HMAC-SHA256(serverSeed, clientSeed:nonce) — after the game
          ends the seed is revealed above so anyone can recompute the hash and the mines.
          Local demo note: the seed is generated in your browser, so treat this as play-money verification, not casino-grade fairness.
        </p>
      </CardContent>
    </Card>
  );
}
