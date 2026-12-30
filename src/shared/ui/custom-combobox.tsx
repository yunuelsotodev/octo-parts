"use client"

import { useState } from "react"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/shared/ui/combobox"
import { Button } from "@/shared/ui/button"
import { Option } from "@/shared/types/option"

interface AddAction {
  label: string
  onSelect: (typedValue: string) => void
}

interface Props {
  list: Option[]
  value?: string | null
  onChange?: (value: string) => void
  invalid?: boolean
  placeholder?: string
  functionChange?: (value: string) => void
  /**
   * Permite conservar en el input el texto escrito aunque no coincida con
   * ningún elemento de la lista.
   */
  allowCustomValue?: boolean
  addAction?: AddAction
}

export function CustomCombobox({ list, value, onChange, invalid, placeholder = "Modelo", functionChange, allowCustomValue = false, addAction }: Props) {
  const currentValue = value ?? '';
  const [inputText, setInputText] = useState(currentValue);
  const [syncedValue, setSyncedValue] = useState(currentValue);
  const [typedValue, setTypedValue] = useState(currentValue);
  const [open, setOpen] = useState(false);

  if (currentValue !== syncedValue) {
    setSyncedValue(currentValue);
    if (allowCustomValue) {
      setInputText(currentValue);
    }
    setTypedValue(currentValue);
  }

  const handleSelected = (nextValue: string | null): void => {
    const selectedValue = nextValue ?? '';

    if (allowCustomValue) {
      setInputText(selectedValue);
    }

    setTypedValue(selectedValue);
    onChange?.(selectedValue);
    functionChange?.(selectedValue);
  }

  const handleInputChange = (nextValue: string, details?: { reason?: string }): void => {
    // Base UI limpia el input al cerrar cuando no hay una selección válida.
    // Con allowCustomValue conservamos el texto que escribió el usuario.
    if (details?.reason === 'input-clear' && nextValue === '' && inputText !== '') {
      return;
    }

    setTypedValue(nextValue);

    if (allowCustomValue) {
      setInputText(nextValue);
      onChange?.(nextValue);
    }
  }

  return (
    <Combobox
      items={list}
      value={currentValue}
      itemToStringLabel={(itemValue) =>
        list.find((item) => item.value === itemValue)?.label ?? itemValue
      }
      open={open}
      onOpenChange={(nextOpen) => setOpen(nextOpen)}
      onValueChange={(nextValue) => handleSelected(nextValue)}
      onInputValueChange={handleInputChange}
      {...(allowCustomValue && {
        inputValue: inputText,
      })}
    >
      <ComboboxInput placeholder={placeholder} className={'w-full flex-1'} aria-invalid={invalid || undefined} />
      <ComboboxContent>
        <ComboboxEmpty className="flex-col gap-2 py-3">
          <span>No se encontro.</span>
          {
            addAction && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  addAction.onSelect(typedValue);
                }}
              >
                {addAction.label}
              </Button>
            )
          }
        </ComboboxEmpty>
        <ComboboxList>
          {(item) => (
            <ComboboxItem key={item.value} value={item.value}>
              {item.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
