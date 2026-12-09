import { Bomb, Gem } from "lucide-react";
import { cn } from "@/lib/utils";

// isGameFinished: game over — dimly show where the remaining mines were.
export default function Tile({ tile, onClick, isGameActive, isGameFinished }) {
  const showDimMine = !tile.isRevealed && isGameFinished && tile.isMine;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={tile.isRevealed || !isGameActive}
      aria-label={
        tile.isRevealed
          ? tile.isMine ? "Mine" : "Gem"
          : `Tile ${tile.x + 1}, ${tile.y + 1}, hidden`
      }
      className={cn(
        "flex aspect-square w-full cursor-pointer items-center justify-center rounded-xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.14),inset_0_-4px_0_rgba(0,0,0,0.4),0_6px_14px_rgba(0,0,0,0.35)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:rounded-2xl",
        // Hidden tile: chunky raised slab that lifts on hover, presses down when clicked
        !tile.isRevealed && !showDimMine &&
          "border-white/10 bg-gradient-to-b from-white/[0.13] to-white/[0.04] hover:-translate-y-0.5 hover:from-white/[0.2] hover:to-white/[0.08] active:translate-y-0 active:scale-[0.97]",
        // Gem: emerald glow
        tile.isRevealed && !tile.isMine &&
          "animate-tile-reveal border-emerald-400/40 bg-gradient-to-br from-emerald-400/30 to-emerald-700/15",
        // Mine: red glow
        tile.isRevealed && tile.isMine &&
          "animate-mine-explosion border-red-400/50 bg-gradient-to-br from-red-500/35 to-red-900/25",
        showDimMine && "border-white/5 bg-white/[0.03] opacity-60 shadow-none",
        !isGameActive && !tile.isRevealed && "cursor-default",
      )}
    >
      {tile.isRevealed && tile.isMine && (
        <Bomb className="h-7 w-7 text-red-400 drop-shadow-[0_0_10px_rgba(248,113,113,0.9)] sm:h-9 sm:w-9" />
      )}
      {tile.isRevealed && !tile.isMine && (
        <Gem className="h-7 w-7 text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.9)] sm:h-9 sm:w-9" />
      )}
      {showDimMine && <Bomb className="h-5 w-5 text-red-400/80 sm:h-6 sm:w-6" />}
    </button>
  );
}
