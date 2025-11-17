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
import { RefreshCw, Check } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { WalletService } from "@/lib/wallet.service";

export default function ConvertPage() {
  const router = useRouter();
  const params = useParams();
  const { user, isLoading } = useAuth();

  const [wallet, setWallet] = useState<any | null>(null);
  const [fromCurrency, setFromCurrency] = useState<string>("");
  const [toCurrency, setToCurrency] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [isConverting, setIsConverting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) router.push("/login");
  }, [user, isLoading, router]);

  // 🔹 Charger le wallet
  useEffect(() => {
    if (!user || !params.id) return;
    const walletId = Array.isArray(params.id) ? params.id[0] : params.id;

    (async () => {
      try {
        const res = await WalletService.getById(Number(walletId));
        console.log("Wallet chargé :", res.data.data);
        setWallet(res.data.data);
      } catch (err) {
        console.error("Erreur lors du chargement du wallet :", err);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, params.id]);

  //Fonction de conversion
  const handleConvert = async () => {
    if (!wallet || !fromCurrency || !toCurrency || !amount) return;
    if (fromCurrency === toCurrency) {
      alert("Veuillez sélectionner deux devises différentes.");
      return;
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

    setIsConverting(true);
    try {
      const amountWei = amount;

      console.log("➡️ Conversion :", {
        walletId: wallet.id,
        fromCurrency,
        toCurrency,
        amount: amountWei,
        exchangeRate: (conversionRates[toCurrency] / conversionRates[fromCurrency]).toString(),
        spread: "1000",
      });

      const response = await WalletService.convert({
        walletId: wallet.id,
        fromCurrency,
        toCurrency,
        amount: amountWei,
        exchangeRate: (conversionRates[toCurrency] / conversionRates[fromCurrency]).toString(),
        spread: "1000", // 0.5% de spread
      });

      console.log("Conversion confirmée :", response.data);
      setSuccess(true);
      setAmount("");
      setFromCurrency("");
      setToCurrency("");

      // Actualiser les soldes
      await WalletService.getCurrencies(wallet.address);

      // Redirection automatique
      setTimeout(() => {
        setSuccess(false);
        router.push(`/wallet/${wallet.id}`);
      }, 2500);
    } catch (err: any) {
      console.error("Erreur conversion :", err?.response?.data?.error);
      //alert(err?.response?.data?.error || "Erreur lors de la conversion.");
    } finally {
      setIsConverting(false);
    }
  };

  if (isLoading || !user || loading || !wallet) {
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
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Convertir une devise
          </h1>
          <p className="text-muted-foreground">
            Effectuez une conversion entre vos devises sur la blockchain
          </p>
        </div>

        {success && (
          <Alert className="border-primary bg-primary/10">
            <Check className="h-4 w-4 text-primary" />
            <AlertDescription className="text-primary">
              Conversion effectuée avec succès !
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Conversion</CardTitle>
            <CardDescription>
              Sélectionnez la devise source et la devise cible
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Devise source */}
            <div className="space-y-2">
              <Label>De</Label>
              <Select value={fromCurrency} onValueChange={setFromCurrency}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner la devise source" />
                </SelectTrigger>
                <SelectContent>
                  {wallet.balances?.map((b: any) => (
                    <SelectItem key={b.currency} value={b.currency}>
                      {b.currency} — {b.balance}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Devise cible */}
            <div className="space-y-2">
              <Label>Vers</Label>
              <Select value={toCurrency} onValueChange={setToCurrency}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner la devise cible" />
                </SelectTrigger>
                <SelectContent>
                  {wallet.balances
                    ?.filter((b: any) => b.currency !== fromCurrency)
                    .map((b: any) => (
                      <SelectItem key={b.currency} value={b.currency}>
                        {b.currency}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            {/* Montant */}
            <div className="space-y-2">
              <Label>Montant à convertir</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              {fromCurrency && (
                <p className="text-xs text-muted-foreground">
                  Disponible :{" "}
                  {
                    wallet.balances.find(
                      (b: any) => b.currency === fromCurrency
                    )?.balance
                  }{" "}
                  {fromCurrency}
                </p>
              )}
            </div>

            {/* Résumé */}
            {fromCurrency && toCurrency && amount && (
              <div className="rounded-lg bg-muted/50 p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Montant</span>
                  <span className="font-medium">
                    {amount} {fromCurrency}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Conversion en</span>
                  <span className="font-medium">{toCurrency}</span>
                </div>
              </div>
            )}

            <Button
              onClick={handleConvert}
              disabled={
                !fromCurrency || !toCurrency || !amount || isConverting
              }
              className="w-full gap-2"
              size="lg"
            >
              {isConverting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                  Conversion en cours...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Convertir
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
