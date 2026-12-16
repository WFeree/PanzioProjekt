import { useEffect, useState } from "react"
import { Link } from "react-router"
import { Button } from "~/components/ui/button"

export default function Header() {
  const [userLoggedIn, setUserLoggedIn] = useState<boolean>(false)
  useEffect(()=>{
    if(localStorage.getItem("guest") || sessionStorage.getItem("guest") !== null){
      setUserLoggedIn(true)
    }
  },[])
  return (
    <main className="relative flex min-h-[calc(100vh-3.55rem)] items-center justify-center overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1920&q=80')",
        }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-linear-to-b from-black/60 via-black/40 to-black/70" />

      <div className="relative z-10 mx-auto max-w-3xl px-6 text-center text-white">
        <p className="mb-4 text-sm font-medium tracking-widest text-white/80 uppercase sm:text-base">
          Családias szálláshely
        </p>

        <h1 className="text-4xl leading-tight font-bold sm:text-5xl md:text-6xl lg:text-7xl">
          Pihenj nálunk, érezd magad otthon
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-base text-white/90 sm:text-lg md:text-xl">
          Kényelmes szobák, nyugodt környezet és barátságos vendéglátás. Foglald
          le a szobádat néhány kattintással!
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          {userLoggedIn && (
            <Button
            size="lg"
            variant="secondary"
            className="w-full px-8 text-base sm:w-auto"
            render={<Link to="/ujfoglalas" />}
            >
              Foglalj most
            </Button>
          )}
          {!userLoggedIn && (
            <Button
            size="lg"
            variant="secondary"
            className="w-full px-8 text-base sm:w-auto"
            render={<Link to="/register" />}
            >
              Foglalj most
            </Button>
          )}
        </div>
      </div>
    </main>
  )
}
