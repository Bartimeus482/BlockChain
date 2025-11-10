"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { mockWallets, type Wallet } from "@/lib/mock-data"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CreditCard, Smartphone, Check } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function RechargePage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [selectedWallet, setSelectedWallet] = useState<string>("")
  const [amount, setAmount] = useState<string>("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [success, setSuccess] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<"mtn" | "paypal" | "card">("mtn")

  // MTN Mobile Money fields
  const [mtnPhone, setMtnPhone] = useState("")

  // PayPal fields
  const [paypalEmail, setPaypalEmail] = useState("")

  // Card fields
  const [cardNumber, setCardNumber] = useState("")
  const [cardExpiry, setCardExpiry] = useState("")
  const [cardCvv, setCardCvv] = useState("")
  const [cardName, setCardName] = useState("")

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

  const handleRecharge = async () => {
    setIsProcessing(true)
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 2500))
    setIsProcessing(false)
    setSuccess(true)

    // Reset form after 3 seconds
    setTimeout(() => {
      setSuccess(false)
      setAmount("")
      setMtnPhone("")
      setPaypalEmail("")
      setCardNumber("")
      setCardExpiry("")
      setCardCvv("")
      setCardName("")
    }, 3000)
  }

  const selectedWalletData = wallets.find((w) => w.id === selectedWallet)

  const isFormValid = () => {
    if (!selectedWallet || !amount) return false

    switch (paymentMethod) {
      case "mtn":
        return mtnPhone.length >= 9
      case "paypal":
        return paypalEmail.includes("@")
      case "card":
        return cardNumber.length >= 16 && cardExpiry.length >= 5 && cardCvv.length >= 3 && cardName.length > 0
      default:
        return false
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
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Recharger mon compte</h1>
          <p className="text-sm text-muted-foreground md:text-base">Ajoutez des fonds à votre wallet</p>
        </div>

        {success && (
          <Alert className="border-primary bg-primary/10">
            <Check className="h-4 w-4 text-primary" />
            <AlertDescription className="text-primary">Recharge effectuée avec succès !</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg md:text-xl">Méthode de paiement</CardTitle>
                <CardDescription className="text-sm">Choisissez comment vous souhaitez recharger</CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as typeof paymentMethod)}>
                  <TabsList className="grid w-full grid-cols-3 h-auto">
                    <TabsTrigger value="mtn" className="gap-1 text-xs sm:gap-2 sm:text-sm">
                      <Smartphone className="h-3 w-3 sm:h-4 sm:w-4" />
                      <span className="hidden sm:inline">MTN MoMo</span>
                      <span className="sm:hidden">MTN</span>
                    </TabsTrigger>
                    <TabsTrigger value="paypal" className="gap-1 text-xs sm:gap-2 sm:text-sm">
                      <svg className="h-3 w-3 sm:h-4 sm:w-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106zm14.146-14.42a3.35 3.35 0 0 0-.607-.541c-.013.076-.026.175-.041.254-.93 4.778-4.005 7.201-9.138 7.201h-2.19a.563.563 0 0 0-.556.479l-1.187 7.527h-.506l-.24 1.516a.56.56 0 0 0 .554.647h3.882c.46 0 .85-.334.922-.788.06-.26.76-4.852.816-5.09a.932.932 0 0 1 .923-.788h.58c3.76 0 6.705-1.528 7.565-5.946.36-1.847.174-3.388-.777-4.471z" />
                      </svg>
                      PayPal
                    </TabsTrigger>
                    <TabsTrigger value="card" className="gap-1 text-xs sm:gap-2 sm:text-sm">
                      <CreditCard className="h-3 w-3 sm:h-4 sm:w-4" />
                      Carte
                    </TabsTrigger>
                  </TabsList>

                  <div className="mt-6 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="wallet">Wallet à recharger</Label>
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

                    <div className="space-y-2">
                      <Label htmlFor="amount">Montant (USD)</Label>
                      <Input
                        id="amount"
                        type="number"
                        placeholder="100.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        step="0.01"
                      />
                      <p className="text-xs text-muted-foreground">Montant minimum: $10.00</p>
                    </div>

                    <TabsContent value="mtn" className="mt-4 space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="mtn-phone">Numéro MTN Mobile Money</Label>
                        <Input
                          id="mtn-phone"
                          type="tel"
                          placeholder="+237 6XX XXX XXX"
                          value={mtnPhone}
                          onChange={(e) => setMtnPhone(e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground">
                          Vous recevrez une notification pour confirmer le paiement
                        </p>
                      </div>
                    </TabsContent>

                    <TabsContent value="paypal" className="mt-4 space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="paypal-email">Email PayPal</Label>
                        <Input
                          id="paypal-email"
                          type="email"
                          placeholder="vous@exemple.com"
                          value={paypalEmail}
                          onChange={(e) => setPaypalEmail(e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground">
                          Vous serez redirigé vers PayPal pour finaliser le paiement
                        </p>
                      </div>
                    </TabsContent>

                    <TabsContent value="card" className="mt-4 space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="card-name">Nom sur la carte</Label>
                        <Input
                          id="card-name"
                          placeholder="JEAN DUPONT"
                          value={cardName}
                          onChange={(e) => setCardName(e.target.value.toUpperCase())}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="card-number">Numéro de carte</Label>
                        <Input
                          id="card-number"
                          placeholder="1234 5678 9012 3456"
                          value={cardNumber}
                          onChange={(e) => {
                            const value = e.target.value.replace(/\s/g, "")
                            if (value.length <= 16 && /^\d*$/.test(value)) {
                              setCardNumber(value.replace(/(\d{4})/g, "$1 ").trim())
                            }
                          }}
                          maxLength={19}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="card-expiry">Date d'expiration</Label>
                          <Input
                            id="card-expiry"
                            placeholder="MM/AA"
                            value={cardExpiry}
                            onChange={(e) => {
                              const value = e.target.value.replace(/\D/g, "")
                              if (value.length <= 4) {
                                if (value.length >= 2) {
                                  setCardExpiry(`${value.slice(0, 2)}/${value.slice(2)}`)
                                } else {
                                  setCardExpiry(value)
                                }
                              }
                            }}
                            maxLength={5}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="card-cvv">CVV</Label>
                          <Input
                            id="card-cvv"
                            type="password"
                            placeholder="123"
                            value={cardCvv}
                            onChange={(e) => {
                              const value = e.target.value.replace(/\D/g, "")
                              if (value.length <= 4) {
                                setCardCvv(value)
                              }
                            }}
                            maxLength={4}
                          />
                        </div>
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg md:text-xl">Récapitulatif</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedWalletData && (
                  <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                      {selectedWalletData.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{selectedWalletData.name}</p>
                      <p className="text-sm text-muted-foreground">{selectedWalletData.symbol}</p>
                    </div>
                  </div>
                )}

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Montant</span>
                    <span className="font-medium">${amount || "0.00"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Frais de traitement</span>
                    <span className="font-medium">
                      ${amount ? (Number.parseFloat(amount) * 0.02).toFixed(2) : "0.00"}
                    </span>
                  </div>
                  <div className="border-t border-border pt-2 flex justify-between">
                    <span className="font-medium">Total</span>
                    <span className="font-bold text-lg">
                      ${amount ? (Number.parseFloat(amount) * 1.02).toFixed(2) : "0.00"}
                    </span>
                  </div>
                </div>

                <Button
                  onClick={handleRecharge}
                  disabled={!isFormValid() || isProcessing || success}
                  className="w-full gap-2"
                  size="lg"
                >
                  {isProcessing ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                      Traitement...
                    </>
                  ) : success ? (
                    <>
                      <Check className="h-4 w-4" />
                      Rechargé !
                    </>
                  ) : (
                    "Recharger maintenant"
                  )}
                </Button>

                <p className="text-xs text-center text-muted-foreground">Paiement sécurisé et crypté</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
