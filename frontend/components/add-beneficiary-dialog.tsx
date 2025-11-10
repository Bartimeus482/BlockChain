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
import type { Wallet, Beneficiary } from "@/lib/mock-data"

interface AddBeneficiaryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (beneficiary: Omit<Beneficiary, "id" | "userId" | "addedAt">) => void
  wallets: Wallet[]
}

export function AddBeneficiaryDialog({ open, onOpenChange, onAdd, wallets }: AddBeneficiaryDialogProps) {
  const [name, setName] = useState("")
  const [walletAddress, setWalletAddress] = useState("")
  const [currency, setCurrency] = useState("")

  const handleSubmit = () => {
    if (name && walletAddress && currency) {
      onAdd({ name, walletAddress, currency })
      // Reset form
      setName("")
      setWalletAddress("")
      setCurrency("")
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajouter un bénéficiaire</DialogTitle>
          <DialogDescription>Enregistrez un contact pour des envois rapides</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nom du bénéficiaire</Label>
            <Input id="name" placeholder="Ex: Marie Kamga" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="currency">Cryptomonnaie</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger id="currency">
                <SelectValue placeholder="Sélectionner une crypto" />
              </SelectTrigger>
              <SelectContent>
                {wallets.map((wallet) => (
                  <SelectItem key={wallet.id} value={wallet.symbol}>
                    {wallet.icon} {wallet.name} ({wallet.symbol})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Adresse du wallet</Label>
            <Input
              id="address"
              placeholder="0x... ou 1..."
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">Vérifiez bien l'adresse avant de l'enregistrer</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={!name || !walletAddress || !currency}>
            Ajouter
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
