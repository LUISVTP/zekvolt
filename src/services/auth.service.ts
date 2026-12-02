// ─── src/services/auth.service.ts ────────────────────────────────────
// Servicio de autenticación con Supabase

import { getSupabaseClient } from '@/lib';
import type { User, Session } from '@/types';
import { ZekvoltError } from '@/types';

export interface AuthResult<T> {
  data: T | null;
  error: ZekvoltError | null;
}

interface SupabaseErrorLike {
  message: string;
  code?: string;
  status?: number;
}

const ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials:
    'Correo o contraseña incorrectos. Si acabas de registrarte, confirma tu correo antes de iniciar sesión.',
  email_not_confirmed: 'Debes confirmar tu correo electrónico antes de iniciar sesión.',
  user_already_exists: 'Este correo ya está registrado. Inicia sesión o recupera tu contraseña.',
  email_exists: 'Este correo ya está registrado. Inicia sesión o recupera tu contraseña.',
  weak_password: 'La contraseña es demasiado débil. Usa al menos 6 caracteres.',
  invalid_email: 'El correo no tiene un formato válido.',
  email_address_invalid: 'El correo no tiene un formato válido.',
  signup_disabled: 'El registro de nuevas cuentas está deshabilitado.',
  over_email_send_rate_limit: 'Se enviaron demasiados correos. Espera unos minutos e intenta de nuevo.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos e intenta de nuevo.',
};

const LEGACY_MESSAGES: Record<string, string> = {
  'Invalid login credentials': ERROR_MESSAGES.invalid_credentials,
  'Email not confirmed': ERROR_MESSAGES.email_not_confirmed,
  'User already registered': ERROR_MESSAGES.user_already_exists,
  'Password should be at least 6 characters': ERROR_MESSAGES.weak_password,
  'Unable to validate email address: invalid format': ERROR_MESSAGES.invalid_email,
  'Email rate limit exceeded': ERROR_MESSAGES.over_email_send_rate_limit,
};

function mapSupabaseError(error: SupabaseErrorLike): ZekvoltError {
  const code = error.code ?? 'AUTH_ERROR';
  const message =
    ERROR_MESSAGES[code] ?? LEGACY_MESSAGES[error.message] ?? error.message;
  return new ZekvoltError(code, message);
}

// Helper para convertir tipos de Supabase a nuestros tipos
function mapUser(supabaseUser: any): User {
  return {
    id: supabaseUser.id,
    email: supabaseUser.email ?? '',
    created_at: supabaseUser.created_at,
    email_confirmed_at: supabaseUser.email_confirmed_at,
    phone: supabaseUser.phone,
    user_metadata: supabaseUser.user_metadata,
    app_metadata: supabaseUser.app_metadata,
  };
}

function mapSession(supabaseSession: any): Session {
  return {
    user: mapUser(supabaseSession.user),
    access_token: supabaseSession.access_token,
    refresh_token: supabaseSession.refresh_token,
    expires_at: supabaseSession.expires_at,
    token_type: supabaseSession.token_type,
  };
}

export interface SignUpResult {
  user: User | null;
  /** true si hay que confirmar el correo antes de poder iniciar sesión */
  needsEmailConfirmation: boolean;
  /** true si el correo ya estaba registrado (Supabase no lo revela con un error) */
  alreadyRegistered: boolean;
  error: ZekvoltError | null;
}

export async function signUp(email: string, password: string): Promise<SignUpResult> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return {
      user: null,
      needsEmailConfirmation: false,
      alreadyRegistered: false,
      error: mapSupabaseError(error),
    };
  }

  // Supabase devuelve identities vacío cuando el correo ya está registrado
  // (por seguridad no lanza error). Sin sesión significa que debe confirmar.
  const identities = (data.user as { identities?: unknown[] } | null)?.identities;
  const alreadyRegistered = Array.isArray(identities) && identities.length === 0;

  return {
    user: data.user ? mapUser(data.user) : null,
    needsEmailConfirmation: !data.session,
    alreadyRegistered,
    error: null,
  };
}

/** Reenvía el correo de confirmación de una cuenta registrada. */
export async function resendConfirmationEmail(email: string): Promise<AuthResult<void>> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) return { data: null, error: mapSupabaseError(error) };
  return { data: null, error: null };
}

/** Verifica el código de 6 dígitos enviado al registrarse. */
export async function verifySignupOtp(email: string, token: string): Promise<AuthResult<User>> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'signup' });
  if (error) return { data: null, error: mapSupabaseError(error) };
  return { data: data.user ? mapUser(data.user) : null, error: null };
}

/** Verifica el código de 6 dígitos enviado para recuperar la contraseña. */
export async function verifyRecoveryOtp(email: string, token: string): Promise<AuthResult<User>> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'recovery' });
  if (error) return { data: null, error: mapSupabaseError(error) };
  return { data: data.user ? mapUser(data.user) : null, error: null };
}

export async function signIn(email: string, password: string): Promise<AuthResult<User>> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { data: null, error: mapSupabaseError(error) };
  return { data: data.user ? mapUser(data.user) : null, error: null };
}

export async function signOut(): Promise<AuthResult<void>> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) return { data: null, error: new ZekvoltError('AUTH_ERROR', error.message) };
  return { data: null, error: null };
}

export async function getSession(): Promise<AuthResult<Session | null>> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) return { data: null, error: new ZekvoltError('AUTH_ERROR', error.message) };
  return { data: data.session ? mapSession(data.session) : null, error: null };
}

export function onAuthChange(callback: (event: string, session: Session | null) => void) {
  const supabase = getSupabaseClient();
  return supabase.auth.onAuthStateChange((event, supabaseSession) => {
    const session = supabaseSession ? mapSession(supabaseSession) : null;
    callback(event, session);
  });
}

export async function updatePassword(newPassword: string): Promise<AuthResult<User>> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { data: null, error: mapSupabaseError(error) };
  return { data: data.user ? mapUser(data.user) : null, error: null };
}

export async function sendPasswordResetEmail(email: string): Promise<AuthResult<void>> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) return { data: null, error: mapSupabaseError(error) };
  return { data: null, error: null };
}

export async function getCurrentUser(): Promise<User | null> {
  const supabase = getSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user ? mapUser(user) : null;
}