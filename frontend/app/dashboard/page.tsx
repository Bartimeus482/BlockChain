"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowUpRight, ArrowDownLeft, RefreshCw, TrendingUp, Wallet } from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { WalletCard } from "@/components/wallet-card"
import { ConvertDialog } from "@/components/convert-dialog"
import { WalletService } from "@/lib/wallet.service"
import { useNavigate } from "react-router-dom";


export default function DashboardPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [wallets, setWallets] = useState<any[]>([])
  const [totalBalance, setTotalBalance] = useState(0)
  const [convertDialogOpen, setConvertDialogOpen] = useState(false)

  //const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  useEffect(() => {
    const loadWallets = async () => {
      if (user) {
        console.log("Utilisateur connecté :", user)
        const userWallets = await WalletService.getAll()
        console.log("Wallets récupérés :", userWallets.data.data.wallets)
        const walletsData = userWallets.data.data.wallets
        // for (const element of walletsData) {
        //   console.log("Récupération des devises pour le wallet :", element.address);
        //   try {
        //     const currencies = await WalletService.getCurrencies(element.address);
        //     console.log(`💱 Devises pour ${element.address}:`, currencies.data);
        //     // tu peux, par exemple, fusionner ici les balances
        //     element.balances = currencies.data.data || [];
        //   } catch (err) {
        //     console.error("Erreur récupération devises :", err);
        //   }
        // }

        setWallets(walletsData)


        const conversionRates: Record<string, number> = {
          EUR: 1.09,
          USD: 1,
          XOF: 655,
          USDT: 1,
          ETH: 2300,
          BTC: 43000,
        }

        const total = walletsData.reduce((acc: any, wallet: any) => {
          return (
            acc +
            wallet.balances.reduce((walletAcc: any, balances: any) => {
              return walletAcc + Number.parseFloat(balances.balance) * (conversionRates[balances.currency] || 0)
            }, 0)
          )
        }, 0)

        console.log("Solde total calculé :", total)

        setTotalBalance(total)
      }
    }

    loadWallets()
  }, [user])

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
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Tableau de bord</h1>
          <p className="text-sm text-muted-foreground md:text-base">Bienvenue, {user.email}</p>
        </div>

        {/* Total Balance Card */}
        <Card className="border-primary/20 bg-gradient-to-br from-card to-card/50">
          <CardHeader>
            <CardDescription>Solde total</CardDescription>
            <CardTitle className="text-3xl font-bold tracking-tight md:text-4xl">
              ${totalBalance.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-primary">
              <TrendingUp className="h-4 w-4" />
              <span className="font-medium">+2.34%</span>
              <span className="text-muted-foreground">dernières 24h</span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap">
              {/* <Button onClick={() => router.push("/send")} className="w-full sm:flex-1 sm:w-auto lg:flex-none">
                <ArrowUpRight className="mr-2 h-4 w-4" />
                Envoyer
              </Button>
              <Button
                onClick={() => router.push("/receive")}
                variant="outline"
                className="w-full sm:flex-1 sm:w-auto lg:flex-none"
              >
                <ArrowDownLeft className="mr-2 h-4 w-4" />
                Recevoir
              </Button>
              <Button
                onClick={() => setConvertDialogOpen(true)}
                variant="outline"
                className="w-full sm:flex-1 sm:w-auto lg:flex-none"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Convertir
              </Button> */}
               <Button
                onClick={() => router.push("/wallet/add")}
                className="w-full sm:flex-1 sm:w-auto lg:flex-none"
              >
                <Wallet className="mr-2 h-4 w-4" />
                Ajouter un nouveau Wallet
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Wallets Grid */}
        <div>
          <h2 className="mb-4 text-lg font-semibold md:text-xl">Mes Wallets</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wallets.map((wallet) => (
              <div
                key={wallet.id}
                onClick={() => router.push(`/wallet/${wallet.id}`)}
                className="cursor-pointer hover:scale-[1.02] transition-transform"
              >
                <WalletCard wallet={wallet} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConvertDialog open={convertDialogOpen} onOpenChange={setConvertDialogOpen} wallets={wallets} />
    </DashboardLayout>
  )
}
