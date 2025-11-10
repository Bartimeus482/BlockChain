"use client"
import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { UserService } from "./user.service"
import { UserProfile } from "./types/types"
import { apiService } from "./api-service"

interface AuthContextType {
  user: UserProfile | null
  login: (email: string, password: string) => Promise<boolean>
  register: (email: string, password: string, name: string) => Promise<boolean>
  logout: () => void
  isLoading: boolean
  updateUser: (data: Partial<UserProfile>) => Promise<boolean>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("authToken")
      if (token) {
        apiService.setToken(token)
        const response = await apiService.getCurrentUser()
        if (response.success && response.data) {
          setUser(response.data)
        } else {
          // Token invalide, le supprimer
          apiService.clearToken()
        }
      }
      setIsLoading(false)
    }

    checkAuth()
  }, [])

  const login = async (email: string, password: string): Promise<boolean> => {
    console.log("Tentative de connexion pour :", email)
    console.log("Mot de passe fourni :", password)

    const response = await UserService.login(email, password)

    console.log("Réponse de la tentative de connexion :", response)

    if (response.status === 200) {
      const data = await response.data
      console.log("Login réussi, token reçu :", data)
      const token = data.data.token
      localStorage.setItem("authToken", token)
      console.log("userId reçu :", data.data.userId)
      const userResponse = await UserService.getById(data.data.userId)
      if (userResponse.status === 200) {
        setUser(userResponse.data)
        return true
      }
    } else {
      console.log("Échec de la connexion :", response.data.message || "Erreur inconnue")
    }
    return false
  }

  const register = async (email: string, password: string, name: string): Promise<boolean> => {
    const [firstName, lastName] = name.split(" ")
    const response = await apiService.register(email, email, password, firstName, lastName)

    if (response.success && response.data) {
      // Connexion automatique après inscription
      return await login(email, password)
    }
    return false
  }

  const updateUser = async (data: Partial<UserProfile>): Promise<boolean> => {
    const response = await apiService.updateProfile(data)
    if (response.success && response.data) {
      setUser(response.data)
      return true
    }
    return false
  }

  const logout = () => {
    setUser(null)
    apiService.clearToken()
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isLoading, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
