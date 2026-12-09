import { useState } from "react"
import { InputGroup, InputGroupButton, InputGroupInput } from "./ui/input-group"
import { EyeClosedIcon, EyeIcon } from "lucide-react"

type InputPwdProps = Omit<React.ComponentProps<"input">, "type">

const InputPwd = ({ name = "password", required = true, ...props }: InputPwdProps) => {
  const [seePwd, setSeePwd] = useState<boolean>(false)

  return (
    <InputGroup>
      <InputGroupInput
        {...props}
        name={name}
        required={required}
        type={seePwd ? "text" : "password"}
      />
      <InputGroupButton
        type="button"
        onClick={() => setSeePwd((v) => !v)}
        aria-label={seePwd ? "Jelszó elrejtése" : "Jelszó megjelenítése"}
        aria-pressed={seePwd}
      >
        {seePwd ? <EyeClosedIcon /> : <EyeIcon />}
      </InputGroupButton>
    </InputGroup>
  )
}

export default InputPwd