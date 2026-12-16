import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router"
import axios from "axios"
import { api } from "~/lib/api"
import { notifyAuthChange } from "~/lib/auth"
import type { LoginResponse } from "../lib/types"
import InputPwd from "~/components/InputPwd"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Checkbox } from "../components/ui/checkbox"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"

const Login = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const justRegistered = location.state?.registered === true
  const registeredAccountType = location.state?.accountType

  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const fd = new FormData(e.currentTarget)
    const remember = fd.get("remember") === "on"

    try {
      const { data } = await api.post<LoginResponse>("/api/auth/login", {
        email: String(fd.get("email") ?? "").trim(),
        password: String(fd.get("password") ?? ""),
      })

      // "Emlékezzen rám": persistent (localStorage) vs. until the tab closes (sessionStorage)
      const storage = remember ? localStorage : sessionStorage
      localStorage.removeItem("token")
      sessionStorage.removeItem("token")
      localStorage.removeItem("guest")
      sessionStorage.removeItem("guest")
      storage.setItem("token", data.token)
      storage.setItem("guest", JSON.stringify(data.guest))
      notifyAuthChange()

      navigate("/")
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) setError("Hibás email cím vagy jelszó.")
        else if (err.response?.status === 400) setError("Kérjük, ellenőrizze a megadott adatokat.")
        else if (!err.response) setError("A szerver nem érhető el. Próbálja újra később.")
        else setError("Váratlan hiba történt.")
      } else {
        setError("Váratlan hiba történt.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex justify-center items-center min-h-screen">
      <Card className="w-[90%] max-w-125 md:max-w-125">
        <CardHeader className="flex flex-col items-center">
          <CardTitle className="font-bold text-xl">Bejelentkezés a fiókba</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {justRegistered && (
              <p role="status" className="text-sm text-green-600 text-center">
                {registeredAccountType === "admin"
                  ? "Sikeres admin regisztráció! Most már adminisztrátorként bejelentkezhet."
                  : "Sikeres regisztráció! Most már bejelentkezhet."}
              </p>
            )}

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="login_email">Email cím</Label>
                <Input id="login_email" name="email" type="email" autoComplete="email" required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="login_pwd">Jelszó</Label>
                <div>
                  <InputPwd id="login_pwd" name="password" autoComplete="current-password" required />
                  <div className="flex gap-2 items-center justify-between mt-2">
                    <div className="flex gap-2 items-center">
                      <Checkbox id="login_remember" name="remember" />
                      <Label htmlFor="login_remember" className="text-muted-foreground text-sm font-normal">
                        Emlékezzen rám
                      </Label>
                    </div>
                    <p className="text-blue-500 text-sm hover:underline cursor-pointer">
                      Elfelejtette a jelszavát?
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">{error}</p>
            )}

            <div className="flex flex-col gap-4">
              <Button className="w-full" type="submit" disabled={loading}>
                {loading ? "Bejelentkezés..." : "Bejelentkezés"}
              </Button>
              <span className="mx-auto text-muted-foreground whitespace-nowrap text-sm">
                Nincs még fiókja?{" "}
                <Link to="/register" className="text-blue-500 hover:underline">Regisztráljon itt!</Link>
              </span>
              <span className="mx-auto text-muted-foreground text-center text-sm">
                Üzemeltetői fiók létrehozása: {" "}
                <Link to="/createadmin" className="text-blue-500 hover:underline">Admin regisztráció</Link>
              </span>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default Login
