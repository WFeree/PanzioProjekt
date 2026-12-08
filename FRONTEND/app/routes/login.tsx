
import InputPwd from "~/components/InputPwd"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Checkbox } from "../components/ui/checkbox"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"

const page = () => {
  return (
    <div className="flex justify-center items-center min-h-screen">
      <Card className="w-[90%] max-w-125 md:max-w-125">
        <CardHeader className="flex flex-col items-center">
          <CardTitle className="font-bold text-xl">Lépjen be meglévő fiókjába</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="login_email">Email cím</Label>
              <Input id="login_email" autoComplete="email" placeholder="john.doe@example.com"/>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="login_pwd">Jelszó</Label>
              <div>
                <InputPwd id="login_pwd" autoComplete="current-password"/>
                <div className="flex gap-2 items-center justify-between mt-2">
                  <div className="flex gap-2 items-center">
                    <Checkbox/>
                    <span className="text-muted-foreground text-sm">Emlékezzen rám</span>
                  </div>
                  <a href="/" className="text-blue-500 text-sm hover:underline">Elfelejtette a jelszavát?</a>
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <Button className="w-full" type="submit">
              Bejelentkezés
            </Button>
            <span className="mx-auto text-muted-foreground whitespace-nowrap text-sm">Nincs még fiókja? <a href="/register" className="text-blue-500 hover:underline">Regsiztráljon itt!</a></span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default page