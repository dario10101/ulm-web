import { ApiError, deleteJson, getJson, postJson } from '@/lib/http'
import { createPasskey, signWithPasskey } from '@/lib/webauthn'
import type {
  ApiToken,
  ApiTokenCreated,
  ApiTokenInput,
  Passkey,
  WebAuthnOptionsJson,
} from '@/types/security'

/** Detalle del 403 cuando la accion necesita confirmar con la passkey (ver me_security.py). */
export const STEP_UP_REQUIRED = 'step_up_required'

type OptionsReply = { options: WebAuthnOptionsJson }

export function listPasskeys(): Promise<Passkey[]> {
  return getJson<Passkey[]>('/me/passkeys')
}

/** Registra una passkey: opciones del backend -> dialogo del sistema -> verificacion. */
export async function registerPasskey(name: string): Promise<Passkey> {
  const { options } = await postJson<OptionsReply>('/me/passkeys/registration/options', {})
  const credential = await createPasskey(options)
  return postJson<Passkey>('/me/passkeys', { name, credential })
}

export function deletePasskey(id: number): Promise<void> {
  return deleteJson(`/me/passkeys/${id}`)
}

/** Confirma con la passkey: la sesion queda habilitada unos minutos para acciones sensibles. */
export async function stepUp(): Promise<void> {
  const { options } = await postJson<OptionsReply>('/me/step-up/options', {})
  const credential = await signWithPasskey(options)
  await postJson('/me/step-up', { credential })
}

/**
 * Ejecuta `action`; si el backend pide step-up, confirma con la passkey y la
 * repite una vez. Asi la UI no tiene que saber de antemano que acciones lo exigen.
 */
export async function withStepUp<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action()
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 403 && err.message === STEP_UP_REQUIRED)) {
      throw err
    }
  }
  await stepUp()
  return action()
}

export function listTokens(): Promise<ApiToken[]> {
  return getJson<ApiToken[]>('/me/tokens')
}

export function createToken(input: ApiTokenInput): Promise<ApiTokenCreated> {
  return postJson<ApiTokenCreated>('/me/tokens', input)
}

export function revokeToken(id: number): Promise<ApiToken> {
  return postJson<ApiToken>(`/me/tokens/${id}/revoke`, {})
}
