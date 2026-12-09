import { useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  countGems,
  createEmptyBoard,
  multiplierFor,
  placeMines,
  TOTAL_TILES,
  MAX_MINES,
  MIN_MINES,
} from "@/lib/game";
import { deriveMinePositions, generateServerSeed, randomClientSeed, sha256Hex } from "@/lib/fairness";

const STARTING_BALANCE_CENTS = 100_00; // $100.00 play money
const STORAGE_KEY = "mines-balance-cents";

/**
 * All Mines state in one place. Money is integer cents; gemsFound and the
 * multiplier are derived from the board (never stored separately, so they
 * can't drift); bet/mines are locked into `active*` at start so payout
 * always uses the amount actually wagered.
 */
export function useMinesGame() {
  const { toast } = useToast();
  const [balanceCents, setBalanceCents] = useState(STARTING_BALANCE_CENTS);
  const [betCents, setBetCents] = useState(10_00);
  const [numMines, setNumMines] = useState(3);
  const [board, setBoard] = useState(() => createEmptyBoard());
  const [status, setStatus] = useState("config");
  const [activeMines, setActiveMines] = useState(3);
  const [activeBetCents, setActiveBetCents] = useState(10_00);
  const [lastWinningsCents, setLastWinningsCents] = useState(null);

  // Provably fair: a fresh server seed is generated per game. Its hash is
  // shown before the game; the seed itself is locked into `activeFairGame`
  // at start and revealed (`revealedFairGame`) on bust / cash-out. `nonce`
  // is the NEXT game's nonce; it increments on every start.
  const [clientSeed, setClientSeed] = useState(() => randomClientSeed());
  const [nonce, setNonce] = useState(1);
  const [serverSeed, setServerSeed] = useState(() => generateServerSeed()); // pending (next game)
  const [nextServerSeedHash, setNextServerSeedHash] = useState("");
  const [activeFairGame, setActiveFairGame] = useState(null); // {serverSeed, clientSeed, nonce, numMines, mines, hash}
  const [revealedFairGame, setRevealedFairGame] = useState(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let alive = true;
    sha256Hex(serverSeed).then((h) => { if (alive) setNextServerSeedHash(h); }).catch(() => {});
    return () => { alive = false; };
  }, [serverSeed]);

  // Persist balance across reloads (load once after mount, then save).
  const hydrated = useRef(false);
  useEffect(() => {
    const stored = Number(localStorage.getItem(STORAGE_KEY));
    if (Number.isSafeInteger(stored) && stored >= 0) setBalanceCents(stored);
    hydrated.current = true;
  }, []);
  useEffect(() => {
    if (hydrated.current) localStorage.setItem(STORAGE_KEY, String(balanceCents));
  }, [balanceCents]);

  const gemsFound = useMemo(() => countGems(board), [board]);
  const multiplier =
    status === "playing" || status === "cashedOut"
      ? multiplierFor(activeMines, gemsFound)
      : 1;
  const payoutCents = Math.round(activeBetCents * multiplier);

  async function start() {
    if (starting) return;
    if (numMines < MIN_MINES || numMines > MAX_MINES) {
      toast({ title: "Configuration error", description: `Mines must be between ${MIN_MINES} and ${MAX_MINES}.`, variant: "destructive" });
      return;
    }
    if (betCents <= 0) {
      toast({ title: "Betting error", description: "Bet must be greater than 0.", variant: "destructive" });
      return;
    }
    if (betCents > balanceCents) {
      toast({ title: "Insufficient balance", description: "Your bet exceeds your balance.", variant: "destructive" });
      return;
    }
    // Lock the fairness triple + derived mine tiles for THIS game, then
    // rotate in a fresh server seed for the next one.
    setStarting(true);
    try {
      const usedClientSeed = clientSeed.trim() || "player";
      const usedNonce = nonce;
      const mines = await deriveMinePositions(serverSeed, usedClientSeed, usedNonce, numMines);
      const hash = await sha256Hex(serverSeed);
      setActiveFairGame({ serverSeed, clientSeed: usedClientSeed, nonce: usedNonce, numMines, mines, hash });
      setRevealedFairGame(null);
      setNonce(usedNonce + 1);
      setServerSeed(generateServerSeed());
      setBalanceCents((b) => b - betCents);
      setActiveBetCents(betCents);
      setActiveMines(numMines);
      setLastWinningsCents(null);
      setBoard(placeMines(numMines, mines));
      setStatus("playing");
    } catch {
      toast({ title: "Fairness error", description: "Web Crypto unavailable — open the game over https or http://localhost.", variant: "destructive" });
    } finally {
      setStarting(false);
    }
  }

  function cashOut() {
    if (status !== "playing" || gemsFound === 0) return;
    setBalanceCents((b) => b + payoutCents);
    setLastWinningsCents(payoutCents);
    setRevealedFairGame(activeFairGame);
    setStatus("cashedOut");
    toast({ title: "Cashed out!", description: `You won ${(payoutCents / 100).toFixed(2)} at ${multiplier.toFixed(2)}x.` });
  }

  function reveal(x, y) {
    if (status !== "playing" || board[y][x].isRevealed) return;

    const next = board.map((row) => row.map((t) => ({ ...t })));
    next[y][x].isRevealed = true;

    if (next[y][x].isMine) {
      next.forEach((row) => row.forEach((t) => { if (t.isMine) t.isRevealed = true; }));
      setBoard(next);
      setRevealedFairGame(activeFairGame);
      setStatus("busted");
      toast({ title: "Boom! You hit a mine.", description: "Better luck next time.", variant: "destructive" });
      return;
    }

    setBoard(next);
    if (countGems(next) === TOTAL_TILES - activeMines) {
      const winnings = Math.round(activeBetCents * multiplierFor(activeMines, countGems(next)));
      setBalanceCents((b) => b + winnings);
      setLastWinningsCents(winnings);
      setRevealedFairGame(activeFairGame);
      setStatus("cashedOut");
      toast({ title: "All gems found!", description: `Cashed out at ${multiplierFor(activeMines, countGems(next)).toFixed(2)}x.` });
    }
  }

  function deposit(cents) {
    if (!Number.isSafeInteger(cents) || cents <= 0) {
      toast({ title: "Deposit error", description: "Enter a valid positive amount.", variant: "destructive" });
      return;
    }
    setBalanceCents((b) => b + cents);
    toast({ title: "Deposit successful", description: `Added ${(cents / 100).toFixed(2)} to your balance.` });
  }

  const fairness = {
    clientSeed, setClientSeed, nonce, starting,
    nextServerSeedHash, activeFairGame, revealedFairGame,
  };

  return {
    balanceCents, betCents, setBetCents, numMines, setNumMines,
    board, status, gemsFound, multiplier, payoutCents,
    lastWinningsCents, start, cashOut, reveal, deposit, fairness,
  };
}
