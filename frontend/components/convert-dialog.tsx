"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowDownUp } from "lucide-react"
import type { Wallet } from "@/lib/mock-data"

interface ConvertDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  wallets: Wallet[]
}

export function ConvertDialog({ open, onOpenChange, wallets }: ConvertDialogProps) {
  const [fromWallet, setFromWallet] = useState<string>("")
  const [toWallet, setToWallet] = useState<string>("")
  const [amount, setAmount] = useState<string>("")
  const [isConverting, setIsConverting] = useState(false)

  const handleConvert = async () => {
    setIsConverting(true)
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setIsConverting(false)
    onOpenChange(false)
    // Reset form
    setFromWallet("")
    setToWallet("")
    setAmount("")
  }

  const fromWalletData = wallets.find((w) => w.id === fromWallet)
  const toWalletData = wallets.find((w) => w.id === toWallet)

  // Mock conversion rate
  const getConversionRate = () => {
    if (!fromWalletData || !toWalletData) return 0

    const rates: Record<string, number> = {
      BTC: 43000,
      ETH: 2300,
      USDT: 1,
      BNB: 310,
    }

    const fromRate = rates[fromWalletData.symbol] || 1
    const toRate = rates[toWalletData.symbol] || 1

    return fromRate / toRate
  }

  const convertedAmount = amount ? (Number.parseFloat(amount) * getConversionRate()).toFixed(8) : "0"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Convertir des cryptos</DialogTitle>
          <DialogDescription>Échangez entre vos différents wallets</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="from-wallet">De</Label>
            <Select value={fromWallet} onValueChange={setFromWallet}>
              <SelectTrigger id="from-wallet">
                <SelectValue placeholder="Sélectionner un wallet" />
              </SelectTrigger>
              <SelectContent>
                {wallets.map((wallet) => (
                  <SelectItem key={wallet.id} value={wallet.id}>
                    {wallet.icon} {wallet.name} ({wallet.balance} {wallet.symbol})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Montant</Label>
            <Input
              id="amount"
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              step="0.00000001"
            />
            {fromWalletData && (
              <p className="text-xs text-muted-foreground">
                Disponible: {fromWalletData.balance} {fromWalletData.symbol}
              </p>
            )}
          </div>

          <div className="flex justify-center">
            <div className="rounded-full bg-muted p-2">
              <ArrowDownUp className="h-4 w-4 text-muted-foreground" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="to-wallet">Vers</Label>
            <Select value={toWallet} onValueChange={setToWallet}>
              <SelectTrigger id="to-wallet">
                <SelectValue placeholder="Sélectionner un wallet" />
              </SelectTrigger>
              <SelectContent>
                {wallets
                  .filter((w) => w.id !== fromWallet)
                  .map((wallet) => (
                    <SelectItem key={wallet.id} value={wallet.id}>
                      {wallet.icon} {wallet.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {fromWalletData && toWalletData && amount && (
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-sm text-muted-foreground">Vous recevrez environ</p>
              <p className="text-lg font-semibold">
                {convertedAmount} {toWalletData.symbol}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Taux: 1 {fromWalletData.symbol} = {getConversionRate().toFixed(8)} {toWalletData.symbol}
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button
            onClick={handleConvert}
            disabled={!fromWallet || !toWallet || !amount || isConverting}
            className="gap-2"
          >
            {isConverting ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                Conversion...
              </>
            ) : (
              "Convertir"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
