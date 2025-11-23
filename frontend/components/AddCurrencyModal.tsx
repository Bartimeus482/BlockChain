import { WalletService } from "@/lib/wallet.service"
import { useState } from "react"
import { Button } from "./ui/button"

export function AddCurrencyModal({
    walletId,
    existing,
    onClose,
    onAdded,
}: {
    walletId: number
    existing: string[]
    onClose: () => void
    onAdded: () => void
}) {
    const [selected, setSelected] = useState("")
    const [loading, setLoading] = useState(false)

    const currencies = ["EUR", "USD", "XOF", "USDT", "ETH", "BTC"].filter(
        c => !existing.includes(c)
    )

    const addCurrency = async () => {
        if (!selected) return
        setLoading(true)

        try {
            await WalletService.addCurrency(walletId, selected)
            await onAdded()
            onClose()
        } catch (err) {
            console.error("Erreur ajout devise :", err)
            alert("Impossible d’ajouter cette devise.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl max-w-sm w-full space-y-4 shadow-xl">
                <h2 className="text-lg font-semibold">Ajouter une devise</h2>

                <div className="space-y-2">
                    <label className="text-sm text-muted-foreground">Devise</label>
                    <select
                        className="w-full border rounded-md p-2 bg-background"
                        value={selected}
                        onChange={(e) => setSelected(e.target.value)}
                    >
                        <option value="">Sélectionner une devise</option>
                        {currencies.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex justify-end gap-3">
                    <Button variant="ghost" onClick={onClose}>Annuler</Button>
                    <Button disabled={!selected || loading} onClick={addCurrency}>
                        {loading ? "Ajout..." : "Ajouter"}
                    </Button>
                </div>
            </div>
        </div>
    )
}
