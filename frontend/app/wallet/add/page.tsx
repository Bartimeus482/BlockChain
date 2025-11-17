"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { WalletService } from "@/lib/wallet.service";
import { useAuth } from "@/lib/auth-context";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Check } from "lucide-react";

// Enum locale (si non déjà importé)
export enum WalletType {
    PERSONAL = "PERSONAL",
    BUSINESS = "BUSINESS",
    SAVINGS = "SAVINGS",
}

export default function AddWalletPage() {
    const router = useRouter();
    const { user, isLoading } = useAuth();

    const [label, setLabel] = useState("");
    const [type, setType] = useState<WalletType>(WalletType.PERSONAL);
    const [currency, setCurrency] = useState("XAF");
    const [isCreating, setIsCreating] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleCreateWallet = async () => {
        if (!label.trim()) return alert("Veuillez saisir un nom pour le wallet.");
        if (!currency.trim()) return alert("Veuillez sélectionner une devise.");

        setIsCreating(true);
        try {

            if (!user) throw new Error("Utilisateur non authentifié");
            const payload = {
                userId: user?.id,
                label,
                type,
                currency
            };

            await WalletService.create(payload);

            setSuccess(true);
            setTimeout(() => {
                router.push("/dashboard");
            }, 2000);
        } catch (err) {
            console.error("Erreur création wallet :", err);
            alert("Erreur lors de la création du wallet.");
        } finally {
            setIsCreating(false);
        }
    };

    if (isLoading || !user) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <div className="flex items-center gap-2">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                    <p className="text-muted-foreground">Chargement...</p>
                </div>
            </div>
        );
    }

    return (
        <DashboardLayout>
            <div className="mx-auto max-w-xl space-y-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Ajouter un nouveau wallet</h1>
                    <p className="text-muted-foreground">Créez un portefeuille pour gérer une nouvelle devise.</p>
                </div>

                {success && (
                    <Alert className="border-primary bg-primary/10">
                        <Check className="h-4 w-4 text-primary" />
                        <AlertDescription className="text-primary">
                            Wallet créé avec succès !
                        </AlertDescription>
                    </Alert>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Informations du wallet</CardTitle>
                        <CardDescription>Renseignez les détails du portefeuille</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Label */}
                        <div className="space-y-2">
                            <Label htmlFor="label">Nom du wallet</Label>
                            <Input
                                id="label"
                                placeholder="Ex: Mon portefeuille personnel"
                                value={label}
                                onChange={(e) => setLabel(e.target.value)}
                            />
                        </div>

                        {/* Type */}
                        <div className="space-y-2">
                            <Label>Type de wallet</Label>
                            <Select
                                value={type}
                                onValueChange={(value) => setType(value as WalletType)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Sélectionner un type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={WalletType.PERSONAL}>Personnel</SelectItem>
                                    <SelectItem value={WalletType.BUSINESS}>Professionnel</SelectItem>
                                    <SelectItem value={WalletType.SAVINGS}>Épargne</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Currency */}
                        <div className="space-y-2">
                            <Label>Devise principale</Label>
                            <Select value={currency} onValueChange={setCurrency}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Choisir une devise" />
                                </SelectTrigger>
                                <SelectContent>
                                    {/*Devises Fiat */}
                                    <SelectItem value="XAF">Franc CFA (XAF)</SelectItem>
                                    <SelectItem value="XOF">Franc CFA BCEAO (XOF)</SelectItem>
                                    <SelectItem value="EUR">Euro (EUR)</SelectItem>
                                    <SelectItem value="USD">Dollar US (USD)</SelectItem>
                                    <SelectItem value="GBP">Livre Sterling (GBP)</SelectItem>
                                    <SelectItem value="CAD">Dollar Canadien (CAD)</SelectItem>
                                    <SelectItem value="CHF">Franc Suisse (CHF)</SelectItem>
                                    <SelectItem value="JPY">Yen Japonais (JPY)</SelectItem>
                                    <SelectItem value="CNY">Yuan Chinois (CNY)</SelectItem>
                                    <SelectItem value="INR">Roupie Indienne (INR)</SelectItem>
                                    <SelectItem value="AED">Dirham Émirati (AED)</SelectItem>
                                    <SelectItem value="ZAR">Rand Sud-Africain (ZAR)</SelectItem>
                                    <SelectItem value="NGN">Naira Nigérian (NGN)</SelectItem>
                                    <SelectItem value="MAD">Dirham Marocain (MAD)</SelectItem>
                                    <SelectItem value="EGP">Livre Égyptienne (EGP)</SelectItem>
                                    <SelectItem value="KES">Shilling Kényan (KES)</SelectItem>
                                    <SelectItem value="GHS">Cedi Ghanéen (GHS)</SelectItem>
                                    <SelectItem value="TND">Dinar Tunisien (TND)</SelectItem>

                                    <div className="border-t my-2" />

                                    {/*Cryptomonnaies principales */}
                                    <SelectItem value="BTC">Bitcoin (BTC)</SelectItem>
                                    <SelectItem value="ETH">Ethereum (ETH)</SelectItem>
                                    <SelectItem value="BNB">BNB (BNB)</SelectItem>
                                    <SelectItem value="USDT">Tether (USDT)</SelectItem>
                                    <SelectItem value="USDC">USD Coin (USDC)</SelectItem>
                                    <SelectItem value="DAI">Dai (DAI)</SelectItem>
                                    <SelectItem value="SOL">Solana (SOL)</SelectItem>
                                    <SelectItem value="MATIC">Polygon (MATIC)</SelectItem>
                                    <SelectItem value="TRX">Tron (TRX)</SelectItem>
                                    <SelectItem value="DOGE">Dogecoin (DOGE)</SelectItem>
                                    <SelectItem value="XRP">Ripple (XRP)</SelectItem>
                                    <SelectItem value="LTC">Litecoin (LTC)</SelectItem>
                                    <SelectItem value="DOT">Polkadot (DOT)</SelectItem>
                                    <SelectItem value="AVAX">Avalanche (AVAX)</SelectItem>
                                    <SelectItem value="ADA">Cardano (ADA)</SelectItem>
                                    <SelectItem value="SHIB">Shiba Inu (SHIB)</SelectItem>
                                    <SelectItem value="XLM">Stellar (XLM)</SelectItem>
                                </SelectContent>

                            </Select>
                        </div>

                        {/* Submit */}
                        <Button
                            onClick={handleCreateWallet}
                            disabled={isCreating}
                            className="w-full gap-2"
                        >
                            {isCreating ? (
                                <>
                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                                    Création en cours...
                                </>
                            ) : (
                                "Créer le wallet"
                            )}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
