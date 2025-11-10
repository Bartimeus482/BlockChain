"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { mockBeneficiaries, mockWallets, type Beneficiary } from "@/lib/mock-data"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Trash2, Send } from "lucide-react"
import { AddBeneficiaryDialog } from "@/components/add-beneficiary-dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function BeneficiariesPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([])
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [beneficiaryToDelete, setBeneficiaryToDelete] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      const userBeneficiaries = mockBeneficiaries.filter((b) => b.userId === user.id)
      setBeneficiaries(userBeneficiaries)
    }
  }, [user])

  const handleDelete = (id: string) => {
    setBeneficiaryToDelete(id)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = () => {
    if (beneficiaryToDelete) {
      setBeneficiaries(beneficiaries.filter((b) => b.id !== beneficiaryToDelete))
      // In a real app, this would call an API to delete the beneficiary
      const index = mockBeneficiaries.findIndex((b) => b.id === beneficiaryToDelete)
      if (index > -1) {
        mockBeneficiaries.splice(index, 1)
      }
    }
    setDeleteDialogOpen(false)
    setBeneficiaryToDelete(null)
  }

  const handleAddBeneficiary = (beneficiary: Omit<Beneficiary, "id" | "userId" | "addedAt">) => {
    const newBeneficiary: Beneficiary = {
      id: `b${Date.now()}`,
      userId: user!.id,
      ...beneficiary,
      addedAt: new Date(),
    }
    setBeneficiaries([...beneficiaries, newBeneficiary])
    mockBeneficiaries.push(newBeneficiary)
  }

  const handleSendTo = (beneficiary: Beneficiary) => {
    // Navigate to send page with pre-filled beneficiary address
    router.push(`/send?address=${beneficiary.walletAddress}&currency=${beneficiary.currency}`)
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
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Bénéficiaires</h1>
            <p className="text-sm text-muted-foreground md:text-base">Gérez vos contacts pour des envois rapides</p>
          </div>
          <Button onClick={() => setAddDialogOpen(true)} className="gap-2 w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            Ajouter
          </Button>
        </div>

        {beneficiaries.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <Plus className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">Aucun bénéficiaire</h3>
              <p className="mb-4 text-center text-sm text-muted-foreground">
                Ajoutez des bénéficiaires pour envoyer des cryptos plus rapidement
              </p>
              <Button onClick={() => setAddDialogOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Ajouter un bénéficiaire
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {beneficiaries.map((beneficiary) => {
              const wallet = mockWallets.find((w) => w.symbol === beneficiary.currency)
              return (
                <Card key={beneficiary.id} className="transition-all hover:border-primary/50">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
                          {wallet?.icon || beneficiary.currency[0]}
                        </div>
                        <div>
                          <CardTitle className="text-lg">{beneficiary.name}</CardTitle>
                          <CardDescription>{beneficiary.currency}</CardDescription>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="mb-1 text-xs text-muted-foreground">Adresse</p>
                      <code className="block truncate rounded bg-muted px-2 py-1 text-xs font-mono">
                        {beneficiary.walletAddress}
                      </code>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Ajouté le{" "}
                        {beneficiary.addedAt.toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button onClick={() => handleSendTo(beneficiary)} className="flex-1 gap-2" size="sm">
                        <Send className="h-3 w-3" />
                        Envoyer
                      </Button>
                      <Button
                        onClick={() => handleDelete(beneficiary.id)}
                        variant="outline"
                        size="sm"
                        className="gap-2 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      <AddBeneficiaryDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onAdd={handleAddBeneficiary}
        wallets={mockWallets.filter((w) => w.userId === user.id)}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le bénéficiaire</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer ce bénéficiaire ? Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  )
}
