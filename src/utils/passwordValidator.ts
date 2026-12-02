import type { PasswordStrengthEvaluation } from '../types/user.types';

const UPPERCASE = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWERCASE = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%&*+-=';

/**
 * Evalúa la contraseña con las mismas reglas que valida el backend (Zod).
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthEvaluation {
  const rules = [
    {
      id: 'minLength',
      label: 'Mínimo 8 caracteres',
      valid: password.length >= 8 && password.length <= 128,
    },
    { id: 'uppercase', label: 'Al menos una letra mayúscula', valid: /[A-Z]/.test(password) },
    { id: 'lowercase', label: 'Al menos una letra minúscula', valid: /[a-z]/.test(password) },
    {
      id: 'numberOrSymbol',
      label: 'Al menos un número o símbolo',
      valid: /[0-9]|[^A-Za-z0-9]/.test(password),
    },
  ];

  const passedCount = rules.filter((r) => r.valid).length;
  const isValid = passedCount === rules.length;

  let level: PasswordStrengthEvaluation['level'] = 'empty';
  if (password.length > 0) {
    if (isValid && password.length >= 12) level = 'strong';
    else if (isValid) level = 'medium';
    else level = 'weak';
  }

  return { rules, passedCount, isValid, level };
}

function randomIndex(max: number): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] % max;
}

function pick(chars: string): string {
  return chars[randomIndex(chars.length)];
}

/**
 * Genera una contraseña aleatoria segura que cumple las reglas del backend.
 */
export function generateSecurePassword(length: number = 12): string {
  const size = Math.max(length, 8);
  const all = UPPERCASE + LOWERCASE + DIGITS + SYMBOLS;
  const chars = [pick(UPPERCASE), pick(LOWERCASE), pick(DIGITS), pick(SYMBOLS)];
  while (chars.length < size) {
    chars.push(pick(all));
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/**
 * Obtiene hasta dos iniciales en mayúscula para avatares.
 */
export function getInitials(nombreCompleto: string): string {
  const parts = nombreCompleto.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const second = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + second).toUpperCase();
}
