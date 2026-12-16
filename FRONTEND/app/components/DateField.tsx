import { CalendarIcon } from "lucide-react"
import { hu } from "react-day-picker/locale"
import { Calendar } from "~/components/ui/calendar"
import { Label } from "~/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { Button } from "./ui/button"

export const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
export const fromISO = (s: string) =>
  s ? new Date(`${s}T00:00:00`) : undefined
export const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export default function DateField({
  label,
  name,
  value,
  onChange,
  minDate,
}: {
  label: string
  name: string
  value: string
  onChange: (value: string) => void
  minDate: Date
}) {
  const selected = fromISO(value)
  return (
    <div>
      <Label htmlFor={`${name}-trigger`} className="mb-2">
        {label}
      </Label>
      <Popover>
        <PopoverTrigger
          render={
            <Button
              id={`${name}-trigger`}
              type="button"
              variant="outline"
              className="w-full justify-start font-normal"
            />
          }
        >
          <CalendarIcon className="size-4" />
          {selected
            ? selected.toLocaleDateString("hu-HU")
            : "Válasszon dátumot"}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            locale={hu}
            selected={selected}
            defaultMonth={selected ?? minDate}
            onSelect={(date) => onChange(date ? toISO(date) : "")}
            disabled={{ before: minDate }}
          />
        </PopoverContent>
      </Popover>
      <input type="hidden" name={name} value={value} />
    </div>
  )
}
