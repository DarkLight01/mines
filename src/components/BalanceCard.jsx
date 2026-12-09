import { useState } from "react";
import { DollarSign, Plus, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney, toCents } from "@/lib/game";

export default function BalanceCard({ balanceCents, onDeposit }) {
  const [amount, setAmount] = useState("");

  const handleDeposit = () => {
    const cents = toCents(parseFloat(amount));
    onDeposit(cents); // hook validates + toasts
    if (Number.isSafeInteger(cents) && cents > 0) setAmount("");
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-card/90 py-2.5 pl-3 pr-2.5 shadow-xl shadow-black/30 backdrop-blur">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/30 to-fuchsia-500/20 text-violet-300">
        <Wallet className="h-5 w-5" />
      </div>
      <div className="mr-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Balance</p>
        <p className="font-headline text-xl leading-tight tabular-nums text-foreground">
          <DollarSign className="mr-0.5 inline-block h-4 w-4 align-[-2px] text-accent" />
          {formatMoney(balanceCents)}
        </p>
      </div>
      <div className="relative w-28 sm:w-32">
        <DollarSign className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="number"
          min="0.01"
          step="0.01"
          placeholder="Amount"
          aria-label="Deposit amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleDeposit()}
          className="h-11 pl-8"
        />
      </div>
      <Button
        onClick={handleDeposit}
        className="h-11 bg-gradient-to-r from-emerald-400 to-emerald-600 font-bold text-emerald-950 shadow-lg shadow-emerald-500/25 hover:from-emerald-300 hover:to-emerald-500"
      >
        <Plus className="h-4 w-4" /> Add
      </Button>
    </div>
  );
}
