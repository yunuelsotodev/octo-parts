import { randomBytes } from "node:crypto";
import { generateRandomString, symmetricEncrypt } from "better-auth/crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const BACKUP_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const base32Encode = (value: string): string => {
  const bytes = new TextEncoder().encode(value);
  let bits = 0;
  let buffer = 0;
  let output = "";

  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;

    while (bits >= 5) {
      output += BASE32_ALPHABET[(buffer >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(buffer << (5 - bits)) & 31];
  }

  return output;
};

const generateBackupCodes = (): string[] => {
  const codes: string[] = [];

  for (let index = 0; index < 10; index += 1) {
    const bytes = randomBytes(10);
    let code = "";

    for (const byte of bytes) {
      code += BACKUP_CODE_ALPHABET[byte % BACKUP_CODE_ALPHABET.length];
    }

    codes.push(`${code.slice(0, 5)}-${code.slice(5)}`);
  }

  return codes;
};

export type GeneratedTwoFactorSetup = Readonly<{
  encryptedSecret: string;
  encryptedBackupCodes: string;
  setupKey: string;
  totpURI: string;
  backupCodes: readonly string[];
}>;

export const createTwoFactorSetup = async (
  email: string,
): Promise<GeneratedTwoFactorSetup> => {
  const encryptionKey = process.env.BETTER_AUTH_SECRET;
  if (!encryptionKey) {
    throw new Error("AUTH_SECRET_MISSING");
  }

  const rawSecret = generateRandomString(32);
  const setupKey = base32Encode(rawSecret);
  const encryptedSecret = await symmetricEncrypt({
    key: encryptionKey,
    data: rawSecret,
  });

  const backupCodes = generateBackupCodes();
  const encryptedBackupCodes = await symmetricEncrypt({
    key: encryptionKey,
    data: JSON.stringify(backupCodes),
  });

  const issuer = "Octo Parts";
  const params = new URLSearchParams({
    secret: setupKey,
    issuer,
    digits: "6",
    period: "30",
  });
  const totpURI = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?${params.toString()}`;

  return {
    encryptedSecret,
    encryptedBackupCodes,
    setupKey,
    totpURI,
    backupCodes,
  };
};
