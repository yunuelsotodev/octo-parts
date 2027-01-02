"use client"

import { useMemo, useState } from "react"
import { Combobox as ComboboxPrimitive } from "@base-ui/react"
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
  addActionAlwaysVisible?: boolean
}

export function CustomCombobox({ list, value, onChange, invalid, placeholder = "Modelo", functionChange, allowCustomValue = false, addAction, addActionAlwaysVisible = false }: Props) {
  const currentValue = value ?? '';
  const [inputText, setInputText] = useState(
    () =>
      list.find((item) => item.value === currentValue)?.label ??
      (allowCustomValue ? currentValue : ''),
  );
  const [syncedValue, setSyncedValue] = useState(currentValue);
  const [typedValue, setTypedValue] = useState(currentValue);
  const [open, setOpen] = useState(false);

  const items = useMemo(
    () =>
      ComboboxPrimitive.createItems(list, {
        getValue: (item) => item.value,
        getLabel: (item) => item.label,
      }),
    [list],
  );

  if (currentValue !== syncedValue) {
    setSyncedValue(currentValue);
    if (allowCustomValue) {
      setInputText(currentValue);
    } else {
      setInputText(
        list.find((item) => item.value === currentValue)?.label ?? '',
      );
    }
    setTypedValue(currentValue);
  }

  const handleSelected = (nextValue: string | null): void => {
    const selectedValue = nextValue ?? '';
    const selectedLabel =
      list.find((item) => item.value === selectedValue)?.label ?? selectedValue;

    setInputText(allowCustomValue ? selectedValue : selectedLabel);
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
    setInputText(nextValue);

    if (allowCustomValue) {
      onChange?.(nextValue);
    }
  }

  const normalizedQuery = inputText.trim().toLocaleLowerCase();
  const hasMatches =
    list.length > 0 &&
    (normalizedQuery === '' ||
      list.some((item) =>
        item.label.toLocaleLowerCase().includes(normalizedQuery),
      ));
  const showContent = hasMatches || Boolean(addAction);

  const addValue = list.some((item) => item.value === typedValue)
    ? ''
    : typedValue

  const addButton = addAction ? (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="w-full"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        setOpen(false);
        addAction.onSelect(addValue);
      }}
    >
      {addAction.label}
    </Button>
  ) : null

  return (
    <Combobox
      items={items}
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
      {showContent ? (
        <ComboboxContent>
          {addAction && !addActionAlwaysVisible ? (
            <ComboboxEmpty className="flex-col gap-2 py-2">
              {addButton}
            </ComboboxEmpty>
          ) : null}
          <ComboboxList>
            {(item) => (
              <ComboboxItem key={item.value} value={item.value}>
                {item.label}
              </ComboboxItem>
            )}
          </ComboboxList>
          {addAction && addActionAlwaysVisible ? (
            <div className="border-t border-border/60 p-1">{addButton}</div>
          ) : null}
        </ComboboxContent>
      ) : null}
    </Combobox>
  )
}
