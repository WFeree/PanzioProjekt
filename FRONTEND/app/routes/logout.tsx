import { useEffect } from "react"
import { useNavigate } from "react-router"
import { notifyAuthChange } from "~/lib/auth"

export default function LogoutPage() {
  const navigate = useNavigate()

  useEffect(() => {
    localStorage.removeItem("token")
    localStorage.removeItem("guest")
    sessionStorage.removeItem("token")
    sessionStorage.removeItem("guest")
    notifyAuthChange()
    navigate("/login")
  }, [navigate])

  return (
    <main className="mx-auto max-w-xl px-4 py-12 text-center">
      <p role="status" className="text-muted-foreground">
        Kijelentkeztetés…
      </p>
    </main>
  )
}
