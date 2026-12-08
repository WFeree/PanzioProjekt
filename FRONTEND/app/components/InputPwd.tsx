import { useState } from "react"
import { InputGroup, InputGroupButton, InputGroupInput } from "./ui/input-group"
import { EyeClosedIcon, EyeIcon } from "lucide-react"

interface InputPwdProps {
  autoComplete? : string
  id?: string
}

const InputPwd = ({autoComplete, id} : InputPwdProps ) => {
  const [seePwd, setSeePwd] = useState<boolean>(false)
  return (
    <InputGroup >
      <InputGroupInput type={seePwd ? "text" : "password"} autoComplete={autoComplete} id={id}></InputGroupInput>
      <InputGroupButton onClick={()=>setSeePwd(!seePwd)} aria-label="Show Password" aria-pressed="mixed">
        {seePwd ? <EyeClosedIcon/> :  <EyeIcon/>}
      </InputGroupButton>
    </InputGroup>
  )
}

export default InputPwd