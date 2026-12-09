import { useState } from "react";
import { AlertTriangle, Bomb, DollarSign, Gem, Play, RotateCcw, TrendingUp, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_MINES, MIN_MINES, TOTAL_TILES, formatMoney, multiplierFor, toCents } from "@/lib/game";
import { cn } from "@/lib/utils";

const labelCls = "text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground";

/** Bet/mines inputs keep local text state so typing "0.5" or clearing a
 *  field isn't fought by a numeric controlled value; valid text is
 *  committed to the game as cents / a clamped mine count. */
export default function Controls({
  status, betCents, onBetChange, numMines, onNumMinesChange,
  balanceCents, gemsFound, multiplier, payoutCents, lastWinningsCents,
  onStart, onCashOut, starting = false,
}) {
  const [betText, setBetText] = useState(() => (betCents / 100).toFixed(2));
  const [minesText, setMinesText] = useState(() => String(numMines));

  const configurable = status !== "playing";
  const betExceedsBalance = betCents > balanceCents && betCents > 0;

  // Presentation-only derivations for the live stats panel.
  const totalGems = TOTAL_TILES - numMines;
  const progress = totalGems > 0 ? Math.round((gemsFound / totalGems) * 100) : 0;
  const nextMultiplier = multiplierFor(numMines, gemsFound + 1);
  const nextPayoutCents = Math.round(betCents * nextMultiplier);

  const commitBet = (text) => {
    setBetText(text);
    const cents = toCents(parseFloat(text));
    if (Number.isSafeInteger(cents) && cents >= 0) onBetChange(cents);
  };
  const setBet = (cents) => {
    onBetChange(cents);
    setBetText((cents / 100).toFixed(2));
  };
  const commitMines = (text) => {
    setMinesText(text);
    const n = parseInt(text, 10);
    if (!Number.isNaN(n)) onNumMinesChange(Math.min(MAX_MINES, Math.max(MIN_MINES, n)));
  };

  const stats = [
    { Icon: Gem, label: "Gems", value: String(gemsFound), cls: "text-emerald-300" },
    { Icon: TrendingUp, label: "Multiplier", value: `${multiplier.toFixed(2)}x`, cls: "text-violet-300" },
    { Icon: DollarSign, label: "Cash out", value: formatMoney(payoutCents), cls: "text-amber-200" },
  ];

  return (
    <Card className="w-full shadow-2xl">
      <CardHeader className="pb-4">
        <CardTitle className="font-headline text-lg uppercase tracking-wide">Bet Controls</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div>
          <Label htmlFor="betAmount" className={labelCls}>Bet Amount</Label>
          <div className="relative mt-2 flex h-12 items-center rounded-xl border border-input bg-white/[0.04] transition-colors focus-within:border-ring/60 focus-within:ring-2 focus-within:ring-ring/40">
            <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="betAmount"
              type="number"
              min="0.01"
              step="0.01"
              value={betText}
              onChange={(e) => commitBet(e.target.value)}
              disabled={!configurable}
              aria-label="Bet amount"
              className={cn(
                "h-full flex-grow border-0 bg-transparent pl-9 pr-24 text-base font-semibold shadow-none focus-visible:ring-0",
                betExceedsBalance && "text-destructive",
              )}
            />
            <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-1">
              <Button variant="ghost" size="sm" className="h-11 min-w-11 rounded-lg px-2 text-sm font-bold"
                disabled={!configurable || betCents <= 100}
                onClick={() => setBet(Math.max(1, Math.round(betCents / 2)))} aria-label="Halve bet">½</Button>
              <Button variant="ghost" size="sm" className="h-11 min-w-11 rounded-lg px-2 text-sm font-bold"
                disabled={!configurable || betCents === 0}
                onClick={() => setBet(betCents * 2)} aria-label="Double bet">2x</Button>
            </div>
          </div>
          {betExceedsBalance && (
            <p className="mt-2 flex items-center text-xs font-medium text-destructive">
              <AlertTriangle className="mr-1 h-3 w-3" /> Bet exceeds current balance.
            </p>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <Label htmlFor="numMines" className={labelCls}>Mines</Label>
            <span className="text-xs font-medium tabular-nums text-muted-foreground">{MIN_MINES} – {MAX_MINES}</span>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <Input
              id="numMines"
              type="number"
              min={MIN_MINES}
              max={MAX_MINES}
              value={minesText}
              onChange={(e) => commitMines(e.target.value)}
              onBlur={() => setMinesText(String(numMines))}
              disabled={!configurable}
              aria-label="Number of mines"
              className="h-11 w-24 shrink-0 text-center font-headline text-base"
            />
            <input
              type="range"
              min={MIN_MINES}
              max={MAX_MINES}
              step="1"
              value={numMines}
              disabled={!configurable}
              onChange={(e) => commitMines(e.target.value)}
              aria-label="Number of mines slider"
              className="h-11 min-w-0 flex-1 cursor-pointer accent-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
            />
          </div>
        </div>

        {status === "playing" && (
          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="grid grid-cols-3 gap-2">
              {stats.map(({ Icon, label, value, cls }) => (
                <div key={label} className="rounded-xl bg-black/25 px-2 py-2.5 text-center">
                  <p className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    <Icon className="h-3 w-3" /> {label}
                  </p>
                  <p className={cn("mt-1 font-headline text-base tabular-nums sm:text-lg", cls)}>{value}</p>
                </div>
              ))}
            </div>
            <div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100" aria-label="Gems found progress">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-[width] duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2 text-center text-xs tabular-nums text-muted-foreground">
                Next gem pays <span className="font-semibold text-emerald-300">{nextMultiplier.toFixed(2)}x</span>
                {" "}· cash out <span className="font-semibold text-foreground">{formatMoney(nextPayoutCents)}</span>
              </p>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button onClick={onStart} className="h-12 flex-[1.15] text-base"
            disabled={status === "playing" || starting || betExceedsBalance || betCents <= 0}>
            {configurable ? <Play className="h-5 w-5" /> : <RotateCcw className="h-5 w-5" />}
            {starting ? "Starting…" : configurable ? "Start Game" : "Play Again"}
          </Button>
          <Button onClick={onCashOut}
            className="h-12 flex-1 bg-gradient-to-r from-emerald-400 to-emerald-600 text-base font-bold text-emerald-950 shadow-lg shadow-emerald-500/25 hover:from-emerald-300 hover:to-emerald-500"
            disabled={status !== "playing" || gemsFound === 0}>
            <DollarSign className="h-5 w-5" /> Cash Out
          </Button>
        </div>

        {status === "busted" && (
          <p className="flex items-center justify-center gap-2 rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-center font-headline text-base text-red-200">
            <Bomb className="h-5 w-5 shrink-0 text-red-300" /> BOOM — Game Over
          </p>
        )}
        {status === "cashedOut" && lastWinningsCents !== null && (
          <p className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-center font-headline text-base tabular-nums text-emerald-200">
            <Trophy className="h-5 w-5 shrink-0 text-amber-300" /> Cashed Out {formatMoney(lastWinningsCents)}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
