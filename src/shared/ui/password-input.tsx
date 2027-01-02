"use client";

import { useState } from "react";
import { Eye, EyeOff, WandSparkles } from "lucide-react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/shared/ui/input-group";

const GROUPS = [
  "ABCDEFGHJKLMNPQRSTUVWXYZ",
  "abcdefghijkmnopqrstuvwxyz",
  "23456789",
  "!@#$%^&*-_=+",
];
const ALL_CHARS = GROUPS.join("");

const randomIndex = (max: number): number => {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] % max;
};

export const generatePassword = (length = 16): string => {
  const chars: string[] = GROUPS.map(
    (group) => group[randomIndex(group.length)],
  );

  while (chars.length < length) {
    chars.push(ALL_CHARS[randomIndex(ALL_CHARS.length)]);
  }

  for (let index = chars.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1);
    [chars[index], chars[swapIndex]] = [chars[swapIndex], chars[index]];
  }

  return chars.join("");
};

interface PasswordInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onGenerated?: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  showGenerator?: boolean;
  "aria-invalid"?: boolean;
}

export function PasswordInput({
  id,
  value,
  onChange,
  onGenerated,
  placeholder,
  autoComplete = "new-password",
  showGenerator = false,
  "aria-invalid": ariaInvalid,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  const handleGenerate = () => {
    const generated = generatePassword();
    onChange(generated);
    onGenerated?.(generated);
  };

  return (
    <InputGroup>
      <InputGroupInput
        id={id}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={ariaInvalid}
      />
      <InputGroupAddon align="inline-end" className="gap-0.5 pr-1.5">
        {showGenerator ? (
          <InputGroupButton
            type="button"
            size="icon-sm"
            aria-label="Generar contraseña automáticamente"
            title="Generar contraseña"
            onClick={handleGenerate}
          >
            <WandSparkles />
          </InputGroupButton>
        ) : null}
        <InputGroupButton
          type="button"
          size="icon-sm"
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          title={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
