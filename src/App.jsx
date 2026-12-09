import { Bomb } from "lucide-react";
import { cn } from "@/lib/utils";
import BalanceCard from "@/components/BalanceCard";
import Board from "@/components/Board";
import Controls from "@/components/Controls";
import FairnessPanel from "@/components/FairnessPanel";
import { useMinesGame } from "@/hooks/use-mines-game";

// Presentation-only status pill (derived from the existing game status).
const STATUS_PILL = {
  config: { label: "Ready", dot: "bg-slate-400", text: "text-slate-300" },
  playing: { label: "Live", dot: "bg-emerald-400 animate-pulse", text: "text-emerald-300" },
  busted: { label: "Busted", dot: "bg-red-400", text: "text-red-300" },
  cashedOut: { label: "Cashed out", dot: "bg-amber-300", text: "text-amber-200" },
};

export default function App() {
  const game = useMinesGame();
  const pill = STATUS_PILL[game.status];

  return (
    <div className="relative min-h-screen w-full overflow-x-clip font-body">
      {/* Ambient neon glows (decorative) */}
      <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-primary/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -right-32 h-[26rem] w-[26rem] rounded-full bg-accent/15 blur-3xl" />

      <div className="relative mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-7">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 shadow-lg shadow-primary/40">
              <Bomb className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="font-headline text-xl uppercase leading-none tracking-wide text-foreground sm:text-2xl">
                Minefield <span className="bg-gradient-to-r from-violet-300 to-fuchsia-300 bg-clip-text text-transparent">Dare</span>
              </h1>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                <span className={cn("inline-block h-2 w-2 rounded-full", pill.dot)} />
                <span className={pill.text}>{pill.label}</span>
                <span aria-hidden>·</span> 5×5 Mines
              </p>
            </div>
          </div>

          <BalanceCard balanceCents={game.balanceCents} onDeposit={game.deposit} />
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-6">
          {/* Board first on mobile (game-first), controls first on desktop */}
          <main className="order-1 flex justify-center lg:order-2">
            <Board board={game.board} onTileClick={game.reveal} status={game.status} />
          </main>

          <aside className="order-2 mx-auto w-full max-w-md lg:order-1 lg:mx-0 lg:max-w-none lg:sticky lg:top-6">
            <Controls
              status={game.status}
              betCents={game.betCents}
              onBetChange={game.setBetCents}
              numMines={game.numMines}
              onNumMinesChange={game.setNumMines}
              balanceCents={game.balanceCents}
              gemsFound={game.gemsFound}
              multiplier={game.multiplier}
              payoutCents={game.payoutCents}
              lastWinningsCents={game.lastWinningsCents}
              onStart={game.start}
              onCashOut={game.cashOut}
              starting={game.fairness.starting}
            />
            <div className="mt-4">
              <FairnessPanel status={game.status} fairness={game.fairness} />
            </div>
          </aside>
        </div>

        <footer className="mt-8 text-center text-xs text-muted-foreground">
          Play-money only · Find gems to grow your multiplier · Cash out before you hit a mine
        </footer>
      </div>
    </div>
  );
}
