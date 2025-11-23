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

import { Check, ArrowDownToLine } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { WalletService } from "@/lib/wallet.service";

export default function WithdrawPage() {
  const router = useRouter();
  const params = useParams();
  const { user, isLoading } = useAuth();

  const [wallet, setWallet] = useState<any | null>(null);
  const [currency, setCurrency] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);

  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [success, setSuccess] = useState(false);

  // Redirection si pas connecté
  useEffect(() => {
    if (!isLoading && !user) router.push("/login");
  }, [isLoading, user, router]);

  // Charger le wallet
  useEffect(() => {
    if (!user || !params.id) return;
    const walletId = Array.isArray(params.id) ? params.id[0] : params.id;

    (async () => {
      try {
        const res = await WalletService.getById(Number(walletId));
        setWallet(res.data.data);
      } catch (e) {
        console.error("Erreur chargement wallet :", e);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, params.id]);

  // Fonction retrait
  const handleWithdraw = async () => {
    if (!wallet || !currency || !amount) return;

    const selectedBalance = wallet.balances.find(
      (b: any) => b.currency === currency
    );

    if (!selectedBalance) {
      alert("Solde introuvable.");
      return;
    }

    if (parseFloat(amount) > parseFloat(selectedBalance.balance)) {
      alert("Solde insuffisant.");
      return;
    }

    setIsWithdrawing(true);

    try {
      const response = await WalletService.withdraw({
        walletId: wallet.id,
        currency: currency,
        amount: amount,
      });

      console.log("Retrait confirmé :", response.data);

      setSuccess(true);
      setAmount("");
      setCurrency("");

      // actualiser wallet
      await WalletService.getCurrencies(wallet.address);

      setTimeout(() => {
        setSuccess(false);
        router.push(`/wallet/${wallet.id}`);
      }, 2000);
    } catch (err: any) {
      console.error("Erreur retrait :", err?.response?.data);
    } finally {
      setIsWithdrawing(false);
    }
  };

  if (isLoading || !user || loading || !wallet) {
    return (
      <div className="min-h-screen flex items-center justify-center">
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
        <h1 className="text-3xl font-bold tracking-tight">Retirer des fonds</h1>
        <p className="text-muted-foreground">
          Retirez des fonds de votre wallet blockchain
        </p>

        {success && (
          <Alert className="border-primary bg-primary/10">
            <Check className="h-4 w-4 text-primary" />
            <AlertDescription className="text-primary">
              Retrait effectué avec succès !
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Retrait</CardTitle>
            <CardDescription>
              Sélectionnez la devise et indiquez le montant
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Devise */}
            <div className="space-y-2">
              <Label>Devise</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une devise" />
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

            {/* Montant */}
            <div className="space-y-2">
              <Label>Montant</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              {currency && (
                <p className="text-xs text-muted-foreground">
                  Disponible :{" "}
                  {
                    wallet.balances.find((b: any) => b.currency === currency)
                      ?.balance
                  }{" "}
                  {currency}
                </p>
              )}
            </div>

            {/* Résumé */}
            {currency && amount && (
              <div className="rounded-lg bg-muted/50 p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Montant</span>
                  <span className="font-medium">
                    {amount} {currency}
                  </span>
                </div>
              </div>
            )}

            <Button
              onClick={handleWithdraw}
              disabled={!currency || !amount || isWithdrawing}
              className="w-full gap-2"
              size="lg"
            >
              {isWithdrawing ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                  Retrait en cours...
                </>
              ) : (
                <>
                  <ArrowDownToLine className="h-4 w-4" />
                  Retirer
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
