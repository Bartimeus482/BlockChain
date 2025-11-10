"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { DashboardLayout } from "@/components/dashboard-layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { CreditCard, Smartphone, Check } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { WalletService } from "@/lib/wallet.service";

export default function RechargePage() {
  const router = useRouter();
  const params = useParams();
  const { user, isLoading } = useAuth();

  const [wallet, setWallet] = useState<any | null>(null);
  const [walletAddress, setWalletAddress] = useState<string>("");
  const [selectedCurrency, setSelectedCurrency] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"mtn" | "paypal" | "card">("mtn");

  // Champs spécifiques
  const [mtnPhone, setMtnPhone] = useState("");
  const [paypalEmail, setPaypalEmail] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState("");

  // 🔹 Redirige si pas connecté
  useEffect(() => {
    if (!isLoading && !user) router.push("/login");
  }, [user, isLoading, router]);

  // 🔹 Récupère le wallet à recharger
  useEffect(() => {
    if (!user || !params.id) return;
    const walletId = Array.isArray(params.id) ? params.id[0] : params.id;

    (async () => {
      try {
        const res = await WalletService.getById(Number(walletId));
        console.log("✅ Wallet chargé :", res.data.data);
        setWallet(res.data.data);
        setWalletAddress(res.data.data.address);
      } catch (err) {
        console.error("❌ Erreur lors du chargement du wallet :", err);
      }
    })();
  }, [user, params.id]);

  // 🔹 Gestion du dépôt
  const handleRecharge = async () => {
    if (!wallet || !selectedCurrency || !amount) return;

    setIsProcessing(true);
    try {
      console.log("➡️ Requête de dépôt :", {
        walletId: wallet.id,
        currency: selectedCurrency,
        amount: amount,
      });

      const response = await WalletService.deposit(wallet.id, selectedCurrency, amount);
      console.log("✅ Dépôt confirmé :", response.data);

      if (response.status === 200) {
        await WalletService.getCurrencies(walletAddress);
        setSuccess(true);
        setAmount("");
        setMtnPhone("");
        setPaypalEmail("");
        setCardNumber("");
        setCardExpiry("");
        setCardCvv("");
        setCardName("");
      }

      setTimeout(() => {
        setSuccess(false);
        router.push(`/wallet/${wallet.id}`);
      }, 2500);
    } catch (error) {
      console.error("❌ Erreur dépôt :", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const isFormValid = () => {
    if (!wallet || !selectedCurrency || !amount) return false;
    switch (paymentMethod) {
      case "mtn":
        return mtnPhone.length >= 9;
      case "paypal":
        return paypalEmail.includes("@");
      case "card":
        return (
          cardNumber.length >= 16 &&
          cardExpiry.length >= 5 &&
          cardCvv.length >= 3 &&
          cardName.length > 0
        );
      default:
        return false;
    }
  };

  if (isLoading || !user || !wallet) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Chargement du wallet...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Recharger mon wallet</h1>
          <p className="text-sm text-muted-foreground md:text-base">
            Ajoutez des fonds à votre wallet blockchain
          </p>
        </div>

        {success && (
          <Alert className="border-primary bg-primary/10">
            <Check className="h-4 w-4 text-primary" />
            <AlertDescription className="text-primary">
              Dépôt effectué avec succès !
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Méthode de paiement</CardTitle>
            <CardDescription>Choisissez votre méthode de recharge</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as any)}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="mtn">
                  <Smartphone className="h-4 w-4 mr-1" /> MTN MoMo
                </TabsTrigger>
                <TabsTrigger value="paypal">PayPal</TabsTrigger>
                <TabsTrigger value="card">
                  <CreditCard className="h-4 w-4 mr-1" /> Carte
                </TabsTrigger>
              </TabsList>

              {/* Sélection de la devise */}
              {wallet && (
                <div className="mt-6 space-y-3">
                  <Label>Devise</Label>
                  <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner une devise" />
                    </SelectTrigger>
                    <SelectContent>
                      {wallet.balances?.map((b: any) => (
                        <SelectItem key={b.currency} value={b.currency}>
                          {b.currency} (solde actuel : {b.balance})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Montant */}
              <div className="mt-4 space-y-3">
                <Label>Montant</Label>
                <Input
                  type="number"
                  placeholder="Ex: 100.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              {/* Champs spécifiques au moyen de paiement */}
              <TabsContent value="mtn" className="mt-4 space-y-4">
                <Label>Numéro MTN Mobile Money</Label>
                <Input
                  placeholder="+237 6XX XXX XXX"
                  value={mtnPhone}
                  onChange={(e) => setMtnPhone(e.target.value)}
                />
              </TabsContent>

              <TabsContent value="paypal" className="mt-4 space-y-4">
                <Label>Email PayPal</Label>
                <Input
                  type="email"
                  placeholder="vous@exemple.com"
                  value={paypalEmail}
                  onChange={(e) => setPaypalEmail(e.target.value)}
                />
              </TabsContent>

              <TabsContent value="card" className="mt-4 space-y-4">
                <Label>Numéro de carte</Label>
                <Input
                  placeholder="1234 5678 9012 3456"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    placeholder="MM/AA"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                  />
                  <Input
                    type="password"
                    placeholder="CVV"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                  />
                </div>
                <Input
                  placeholder="Nom sur la carte"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                />
              </TabsContent>

              {/* Bouton */}
              <Button
                onClick={handleRecharge}
                disabled={!isFormValid() || isProcessing}
                className="mt-6 w-full gap-2"
                size="lg"
              >
                {isProcessing ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                    Traitement...
                  </>
                ) : (
                  "Recharger maintenant"
                )}
              </Button>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
