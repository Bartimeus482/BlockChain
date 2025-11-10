"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { mockWallets, type Wallet } from "@/lib/mock-data"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Copy, Check, QrCode } from "lucide-react"

export default function ReceivePage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [selectedWallet, setSelectedWallet] = useState<string>("")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      const userWallets = mockWallets.filter((w) => w.userId === user.id)
      setWallets(userWallets)
      if (userWallets.length > 0) {
        setSelectedWallet(userWallets[0].id)
      }
    }
  }, [user])

  const selectedWalletData = wallets.find((w) => w.id === selectedWallet)

  const copyAddress = () => {
    if (selectedWalletData) {
      navigator.clipboard.writeText(selectedWalletData.address)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Chargement...</p>
        </div>
      </div>
    )
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Recevoir des cryptos</h1>
          <p className="text-sm text-muted-foreground md:text-base">Partagez votre adresse pour recevoir des fonds</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg md:text-xl">Adresse de réception</CardTitle>
            <CardDescription className="text-sm">Sélectionnez le wallet pour recevoir des cryptos</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="wallet">Wallet</Label>
              <Select value={selectedWallet} onValueChange={setSelectedWallet}>
                <SelectTrigger id="wallet">
                  <SelectValue placeholder="Sélectionner un wallet" />
                </SelectTrigger>
                <SelectContent>
                  {wallets.map((wallet) => (
                    <SelectItem key={wallet.id} value={wallet.id}>
                      {wallet.icon} {wallet.name} ({wallet.symbol})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedWalletData && (
              <>
                <div className="flex justify-center">
                  <div className="rounded-lg bg-white p-4 sm:p-6">
                    <div className="flex h-32 w-32 sm:h-48 sm:w-48 items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/20">
                      <div className="text-center">
                        <QrCode className="mx-auto h-12 w-12 sm:h-16 sm:w-16 text-muted-foreground/40" />
                        <p className="mt-2 text-xs text-muted-foreground">QR Code</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Adresse {selectedWalletData.symbol}</Label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="flex-1 rounded-lg bg-muted p-3">
                      <code className="break-all text-xs sm:text-sm font-mono">{selectedWalletData.address}</code>
                    </div>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={copyAddress}
                      className="shrink-0 bg-transparent sm:self-start"
                    >
                      {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <div className="rounded-lg bg-muted/50 p-4">
                  <p className="text-sm text-muted-foreground">
                    <strong>Important :</strong> Envoyez uniquement des {selectedWalletData.symbol} à cette adresse.
                    L'envoi d'autres cryptomonnaies pourrait entraîner une perte permanente de fonds.
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
