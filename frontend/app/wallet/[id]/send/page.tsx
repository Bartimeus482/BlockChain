"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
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
import { ArrowUpRight, Check } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { WalletService } from "@/lib/wallet.service";

export default function SendPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { user, isLoading } = useAuth();

  const [wallet, setWallet] = useState<any | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState<string>("");
  const [recipient, setRecipient] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [isSending, setIsSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push("/login");
        return;
      }

      const loadWallet = async () => {
        try {
          const paramId = Array.isArray(params.id) ? params.id[0] : params.id;
          if (typeof paramId !== "string") return;
          const response = await WalletService.getById(parseInt(paramId, 10));
          if (response.status === 200) {
            setWallet(response.data.data);
          } else {
            console.error("Wallet non trouvé :", response);
          }
        } catch (err) {
          console.error("Erreur lors du chargement du wallet :", err);
        } finally {
          setLoading(false);
        }
      };
      loadWallet();
    }
  }, [isLoading, user, params.id, router]);

  const handleSend = async () => {
    if (!wallet || !selectedCurrency || !recipient || !amount) return;

    setIsSending(true);
    try {
      const payload = {
        walletId: wallet.id,
        toAddress: recipient,
        currency: selectedCurrency,
        amount: amount,
      };

      console.log("➡️ Envoi des fonds :", payload);
      const res = await WalletService.transfer(payload);
      console.log("✅ Transaction envoyée :", res.data);

      setSuccess(true);
      setAmount("");
      setRecipient("");
      setSelectedCurrency("");

      // Retour automatique après quelques secondes
      setTimeout(() => {
        setSuccess(false);
        router.push(`/wallet/${wallet.id}`);
      }, 2500);
    } catch (err) {
      console.error("❌ Erreur lors de l'envoi :", err);
    } finally {
      setIsSending(false);
    }
  };

  if (loading || !wallet) {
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
          <h1 className="text-3xl font-bold tracking-tight">Envoyer des fonds</h1>
          <p className="text-muted-foreground">
            Transférez de l’argent vers un autre wallet
          </p>
        </div>

        {success && (
          <Alert className="border-primary bg-primary/10">
            <Check className="h-4 w-4 text-primary" />
            <AlertDescription className="text-primary">
              Transaction envoyée avec succès !
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Détails de la transaction</CardTitle>
            <CardDescription>
              Remplissez les informations ci-dessous pour envoyer des fonds
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Devise */}
            <div className="space-y-2">
              <Label htmlFor="currency">Devise</Label>
              <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
                <SelectTrigger id="currency">
                  <SelectValue placeholder="Choisir une devise" />
                </SelectTrigger>
                <SelectContent>
                  {wallet.balances.map((b: any) => (
                    <SelectItem key={b.currency} value={b.currency}>
                      {b.currency} — {parseFloat(b.balance).toFixed(4)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Adresse du destinataire */}
            <div className="space-y-2">
              <Label htmlFor="recipient">Adresse du destinataire</Label>
              <Input
                id="recipient"
                placeholder="0x... adresse Ethereum"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              />
            </div>

            {/* Montant */}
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
              {selectedCurrency && (
                <p className="text-xs text-muted-foreground">
                  Disponible :{" "}
                  {
                    wallet.balances.find((b: any) => b.currency === selectedCurrency)
                      ?.balance
                  }{" "}
                  {selectedCurrency}
                </p>
              )}
            </div>

            {/* Résumé */}
            {selectedCurrency && amount && (
              <div className="rounded-lg bg-muted/50 p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Montant</span>
                  <span className="font-medium">
                    {amount} {selectedCurrency}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Frais de réseau</span>
                  <span className="font-medium">0.0001 {selectedCurrency}</span>
                </div>
                <div className="border-t border-border pt-2 flex justify-between">
                  <span className="font-medium">Total</span>
                  <span className="font-bold">
                    {(parseFloat(amount) + 0.0001).toFixed(8)} {selectedCurrency}
                  </span>
                </div>
              </div>
            )}

            {/* Bouton d’envoi */}
            <Button
              onClick={handleSend}
              disabled={!selectedCurrency || !recipient || !amount || isSending}
              className="w-full gap-2"
              size="lg"
            >
              {isSending ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                  Envoi en cours...
                </>
              ) : (
                <>
                  <ArrowUpRight className="h-4 w-4" />
                  Envoyer
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
