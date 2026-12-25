import type { WebAuthnOptionsJson } from '@/types/security'

/**
 * Puente entre el JSON del backend y la API WebAuthn del navegador.
 *
 * El backend (py_webauthn) manda las opciones en JSON, con los binarios
 * (challenge, ids) en base64url; `navigator.credentials` los quiere como
 * bytes, y devuelve la credencial con bytes que hay que volver a base64url
 * para mandarla. No se usa `PublicKeyCredential.parseCreationOptionsFromJSON`
 * porque Safari lo soporta desde hace poco.
 */

export function base64urlToBuffer(value: string): ArrayBuffer {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

export function bufferToBase64url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function passkeysSupported(): boolean {
  return typeof window !== 'undefined' && 'PublicKeyCredential' in window && !!navigator.credentials
}

interface DescriptorJson {
  id: string
  type: PublicKeyCredentialType
  transports?: AuthenticatorTransport[]
}

function toDescriptors(list: unknown): PublicKeyCredentialDescriptor[] | undefined {
  if (!Array.isArray(list)) return undefined
  return (list as DescriptorJson[]).map((d) => ({ ...d, id: base64urlToBuffer(d.id) }))
}

export function toCreationOptions(json: WebAuthnOptionsJson): PublicKeyCredentialCreationOptions {
  const user = json.user as { id: string; name: string; displayName: string }
  return {
    ...(json as unknown as PublicKeyCredentialCreationOptions),
    challenge: base64urlToBuffer(json.challenge as string),
    user: { ...user, id: base64urlToBuffer(user.id) },
    excludeCredentials: toDescriptors(json.excludeCredentials),
  }
}

export function toRequestOptions(json: WebAuthnOptionsJson): PublicKeyCredentialRequestOptions {
  return {
    ...(json as unknown as PublicKeyCredentialRequestOptions),
    challenge: base64urlToBuffer(json.challenge as string),
    allowCredentials: toDescriptors(json.allowCredentials),
  }
}

export function registrationToJson(credential: PublicKeyCredential): Record<string, unknown> {
  const response = credential.response as AuthenticatorAttestationResponse
  return {
    id: credential.id,
    rawId: bufferToBase64url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: bufferToBase64url(response.clientDataJSON),
      attestationObject: bufferToBase64url(response.attestationObject),
      transports: response.getTransports?.() ?? [],
    },
    clientExtensionResults: credential.getClientExtensionResults(),
  }
}

export function assertionToJson(credential: PublicKeyCredential): Record<string, unknown> {
  const response = credential.response as AuthenticatorAssertionResponse
  return {
    id: credential.id,
    rawId: bufferToBase64url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: bufferToBase64url(response.clientDataJSON),
      authenticatorData: bufferToBase64url(response.authenticatorData),
      signature: bufferToBase64url(response.signature),
      userHandle: response.userHandle ? bufferToBase64url(response.userHandle) : null,
    },
    clientExtensionResults: credential.getClientExtensionResults(),
  }
}

/** Abre el dialogo del sistema para crear una passkey. */
export async function createPasskey(
  options: WebAuthnOptionsJson,
): Promise<Record<string, unknown>> {
  const credential = await navigator.credentials.create({ publicKey: toCreationOptions(options) })
  if (!credential) throw new Error('No passkey was created.')
  return registrationToJson(credential as PublicKeyCredential)
}

/** Abre el dialogo del sistema para firmar con una passkey ya registrada. */
export async function signWithPasskey(
  options: WebAuthnOptionsJson,
): Promise<Record<string, unknown>> {
  const credential = await navigator.credentials.get({ publicKey: toRequestOptions(options) })
  if (!credential) throw new Error('No passkey was used.')
  return assertionToJson(credential as PublicKeyCredential)
}

/** Mensaje para el usuario de un error del dialogo de WebAuthn. */
export function passkeyErrorMessage(err: unknown): string | null {
  if (err instanceof DOMException) {
    // NotAllowedError: el usuario cancelo o vencio el tiempo del dialogo.
    if (err.name === 'NotAllowedError') return 'Passkey confirmation was cancelled.'
    if (err.name === 'InvalidStateError') return 'This device already has a passkey for ULM.'
    return `Passkey error: ${err.message}`
  }
  return null
}
