import { Bomb, Gem, MousePointerClick, Trophy } from "lucide-react";
import { countGems } from "@/lib/game";
import { cn } from "@/lib/utils";
import Tile from "./Tile";

// Presentation-only status line for the board panel.
const STATUS_LINE = {
  config: { Icon: MousePointerClick, text: "Set your bet & mines, then press Start", cls: "text-muted-foreground" },
  playing: { Icon: Gem, text: "Live — every gem grows your multiplier", cls: "text-emerald-300" },
  busted: { Icon: Bomb, text: "Boom — that tile was a mine. Bet lost.", cls: "text-red-300" },
  cashedOut: { Icon: Trophy, text: "Cashed out — nice run. Press Start to go again.", cls: "text-amber-200" },
};

export default function Board({ board, onTileClick, status }) {
  const finished = status === "busted" || status === "cashedOut";
  const { Icon, text, cls } = STATUS_LINE[status];
  const gems = countGems(board);
  const mines = board.flat().filter((t) => t.isMine).length;

  return (
    <section
      className={cn(
        "w-full max-w-[34rem] rounded-3xl border border-white/10 bg-card/70 bg-dot-grid p-3 shadow-2xl shadow-black/40 backdrop-blur transition-shadow duration-300 sm:p-4",
        status === "playing" && "ring-1 ring-accent/50 shadow-[0_0_70px_-18px] shadow-accent/60",
        status === "busted" && "ring-1 ring-destructive/50",
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <p className={cn("flex items-center gap-2 text-sm font-semibold", cls)}>
          <Icon className="h-4 w-4 shrink-0" /> {text}
        </p>
        {status !== "config" && (
          <p className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
            <span className="text-emerald-300">{gems} gems</span> · <span className="text-red-300">{mines} mines</span>
          </p>
        )}
      </div>

      <div role="grid" aria-label="Minefield grid" className="grid grid-cols-5 gap-2 sm:gap-2.5">
        {board.flat().map((tile) => (
          <Tile
            key={`${tile.y}-${tile.x}`}
            tile={tile}
            onClick={() => onTileClick(tile.x, tile.y)}
            isGameActive={status === "playing"}
            isGameFinished={finished}
          />
        ))}
      </div>
    </section>
  );
}
