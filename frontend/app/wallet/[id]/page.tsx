"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ArrowLeft, Copy, Check, TrendingUp, TrendingDown } from "lucide-react"
import { WalletService } from "@/lib/wallet.service"
import { AddCurrencyModal } from "@/components/AddCurrencyModal"

export default function WalletDetailsPage() {
  const router = useRouter()
  const params = useParams()
  const { user, isLoading } = useAuth()
  const [wallet, setWallet] = useState<any | null>(null)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showAddCurrency, setShowAddCurrency] = useState(false)


  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
      return
    }

    if (user && params.id) {
      const paramId = Array.isArray(params.id) ? params.id[0] : params.id
      if (typeof paramId === "string") {
        (async () => {
          try {
            const response = await WalletService.getById(parseInt(paramId, 10))
            if (response.status === 200) {
              await WalletService.getCurrencies(response.data.data.address)
              setWallet(response.data.data)
              setLoading(false)
              return
            }
            console.error("Wallet not found or error in response:", response)
            return void response
          } catch (error) {
            console.error("Failed to fetch wallet:", error)
          }
          setLoading(false)
        })()
      }
    }
  }, [user, isLoading, router, params.id])

  const copyAddress = () => {
    if (wallet) {
      navigator.clipboard.writeText(wallet.address)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const conversionRates: Record<string, number> = {
    EUR: 1.09,
    USD: 1,
    XOF: 655,
    USDT: 1,
    ETH: 2300,
    BTC: 43000,
  }

  const getCurrencyIcon = (currency: string) => {
    const icons: Record<string, string> = {
      EUR: "€",
      USD: "$",
      XOF: "CFA",
      USDT: "₮",
      ETH: "Ξ",
      BTC: "₿",
    }
    return icons[currency] || currency
  }

  if (isLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Chargement...</p>
        </div>
      </div>
    )
  }

  if (!wallet) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Button variant="ghost" onClick={() => router.push("/dashboard")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour
          </Button>
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-10">
              <p className="text-muted-foreground">Wallet non trouvé</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  const totalUsdValue = wallet.balances.reduce((acc: any, balance: any) => {
    console.log("currency:", balance.currency, "balance:", balance.balance, "conversionRate:", conversionRates[balance.currency])
    return acc + Number.parseFloat(balance.balance) / (conversionRates[balance.currency] || 0)
  }, 0)

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{wallet.name}</h1>
              {wallet.isDefault && (
                <Badge variant="secondary" className="text-xs">
                  Par défaut
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{wallet.type}</p>
          </div>
        </div>

        {/* Wallet Address Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Adresse du wallet</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <code className="flex-1 rounded bg-muted px-3 py-2 text-sm font-mono break-all">{wallet.address}</code>
              <Button size="sm" variant="outline" onClick={copyAddress} className="w-full sm:w-auto bg-transparent">
                {copied ? (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Copié
                  </>
                ) : (
                  <>
                    <Copy className="mr-2 h-4 w-4" />
                    Copier
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Total Balance Card */}
        <Card className="border-primary/20 bg-gradient-to-br from-card to-card/50">
          <CardHeader>
            <CardDescription>Valeur totale</CardDescription>
            <CardTitle className="text-3xl font-bold tracking-tight md:text-4xl">
              ${totalUsdValue.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>{wallet.balances.length} devises disponibles</span>
            </div>
          </CardContent>
        </Card>

        {/* Balances Grid */}
        <div>
          <h2 className="mb-4 text-lg font-semibold md:text-xl">Soldes par devise</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wallet.balances.map((balance: any) => {
              const usdValue = Number.parseFloat(balance.balance) * (conversionRates[balance.currency] || 0)
              const balanceNum = Number.parseFloat(balance.balance)
              const isPositive = balanceNum > 0

              return (
                <Card key={balance.id} className={isPositive ? "border-primary/20" : ""}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">{balance.currency}</CardTitle>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                      {getCurrencyIcon(balance.currency)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div>
                        <div className="text-2xl font-bold">
                          {balanceNum.toLocaleString("fr-FR", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 4,
                          })}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          ≈ ${usdValue.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        {isPositive ? (
                          <TrendingUp className="h-3 w-3 text-primary" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        <span>Mis à jour le {new Date(balance.lastUpdated).toLocaleDateString("fr-FR")}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Button onClick={() => router.push(`${params.id}/send`)} className="w-full">
                Envoyer
              </Button>
              <Button onClick={() => router.push(`${params.id}/convert`)} variant="outline" className="w-full">
                Convertir
              </Button>
              <Button onClick={() => router.push(`${params.id}/deposit`)} variant="outline" className="w-full">
                Recharger
              </Button>
              <Button onClick={() => router.push(`${params.id}/withdraw`)} variant="outline" className="w-full">
                Retirer
              </Button>
              <Button onClick={() => setShowAddCurrency(true)} variant="outline" className="w-full">
                Ajouter une devise
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {showAddCurrency && (
        <AddCurrencyModal
          walletId={wallet.id}
          existing={wallet.balances.map((b: any) => b.currency)}
          onClose={() => setShowAddCurrency(false)}
          onAdded={async () => {
            await WalletService.getCurrencies(wallet.address)
            const refreshed = await WalletService.getById(wallet.id)
            setWallet(refreshed.data.data)
          }}
        />
      )}

    </DashboardLayout>
  )
}
