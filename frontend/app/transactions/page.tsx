"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { mockTransactions, type Transaction } from "@/lib/mock-data"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowUpRight, ArrowDownLeft, RefreshCw, Plus, Clock, CheckCircle2, XCircle } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function TransactionsPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [transactions, setTransactions] = useState<Transaction[]>([])

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      const userTransactions = mockTransactions.filter((t) => t.userId === user.id)
      // Sort by date, most recent first
      userTransactions.sort((a, b) => b.date.getTime() - a.date.getTime())
      setTransactions(userTransactions)
    }
  }, [user])

  const getTransactionIcon = (type: Transaction["type"]) => {
    switch (type) {
      case "send":
        return <ArrowUpRight className="h-4 w-4" />
      case "receive":
        return <ArrowDownLeft className="h-4 w-4" />
      case "convert":
        return <RefreshCw className="h-4 w-4" />
      case "credit":
        return <Plus className="h-4 w-4" />
      default:
        return <ArrowUpRight className="h-4 w-4" />
    }
  }

  const getStatusIcon = (status: Transaction["status"]) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="h-4 w-4 text-primary" />
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-500" />
      case "failed":
        return <XCircle className="h-4 w-4 text-destructive" />
    }
  }

  const getStatusBadge = (status: Transaction["status"]) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-primary/10 text-primary hover:bg-primary/20">Complété</Badge>
      case "pending":
        return (
          <Badge variant="outline" className="border-yellow-500 text-yellow-500">
            En attente
          </Badge>
        )
      case "failed":
        return <Badge variant="destructive">Échoué</Badge>
    }
  }

  const filterTransactions = (type?: Transaction["type"]) => {
    if (!type) return transactions
    return transactions.filter((t) => t.type === type)
  }

  const TransactionList = ({ transactions }: { transactions: Transaction[] }) => (
    <div className="space-y-3">
      {transactions.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-muted-foreground">Aucune transaction</p>
        </div>
      ) : (
        transactions.map((transaction) => (
          <Card key={transaction.id} className="transition-all hover:border-primary/50">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    {getTransactionIcon(transaction.type)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{transaction.description}</p>
                      {getStatusIcon(transaction.status)}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {transaction.date.toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    {transaction.to && (
                      <p className="text-xs text-muted-foreground font-mono">
                        Vers: {transaction.to.slice(0, 10)}...{transaction.to.slice(-8)}
                      </p>
                    )}
                    {transaction.from && (
                      <p className="text-xs text-muted-foreground font-mono">
                        De: {transaction.from.slice(0, 10)}...{transaction.from.slice(-8)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p
                    className={`font-semibold ${
                      transaction.type === "receive" || transaction.type === "credit"
                        ? "text-primary"
                        : "text-foreground"
                    }`}
                  >
                    {transaction.type === "receive" || transaction.type === "credit" ? "+" : "-"}
                    {transaction.amount} {transaction.currency}
                  </p>
                  <div className="mt-1">{getStatusBadge(transaction.status)}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )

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
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Historique des transactions</h1>
          <p className="text-sm text-muted-foreground md:text-base">Consultez toutes vos transactions</p>
        </div>

        <Tabs defaultValue="all" className="space-y-4">
          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <TabsList className="inline-flex w-auto min-w-full sm:w-full">
              <TabsTrigger value="all" className="text-xs sm:text-sm whitespace-nowrap">
                Toutes ({transactions.length})
              </TabsTrigger>
              <TabsTrigger value="credit" className="text-xs sm:text-sm whitespace-nowrap">
                Crédits ({filterTransactions("credit").length})
              </TabsTrigger>
              <TabsTrigger value="send" className="text-xs sm:text-sm whitespace-nowrap">
                Envois ({filterTransactions("send").length})
              </TabsTrigger>
              <TabsTrigger value="receive" className="text-xs sm:text-sm whitespace-nowrap">
                Reçus ({filterTransactions("receive").length})
              </TabsTrigger>
              <TabsTrigger value="convert" className="text-xs sm:text-sm whitespace-nowrap">
                Conversions ({filterTransactions("convert").length})
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="all">
            <TransactionList transactions={transactions} />
          </TabsContent>

          <TabsContent value="credit">
            <TransactionList transactions={filterTransactions("credit")} />
          </TabsContent>

          <TabsContent value="send">
            <TransactionList transactions={filterTransactions("send")} />
          </TabsContent>

          <TabsContent value="receive">
            <TransactionList transactions={filterTransactions("receive")} />
          </TabsContent>

          <TabsContent value="convert">
            <TransactionList transactions={filterTransactions("convert")} />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
