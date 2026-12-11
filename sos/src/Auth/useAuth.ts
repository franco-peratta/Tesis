import { useContext } from "react"
import { AuthContext } from "./AuthContext"

export function useAuth() {
  const { user, signin, signout } = useContext(AuthContext)
  const isAdmin = user?.role === "admin"
  return { user, signin, signout, isAdmin }
}
