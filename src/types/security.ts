/** Passkeys y tokens personales (/me/passkeys, /me/tokens). Ver PLAN-MCP.md, fase 1. */

export interface Passkey {
  id: number
  name: string
  created_at: string
  last_used_at: string | null
}

export type TokenAccess = 'read' | 'write'
export type TokenStatus = 'active' | 'expired' | 'revoked'

export interface ApiToken {
  id: number
  name: string
  /** Comienzo del token ("ulm_pat_Ab12"), para reconocerlo. */
  prefix: string
  scopes: string[]
  status: TokenStatus
  created_at: string
  expires_at: string
  last_used_at: string | null
  revoked_at: string | null
}

/** Respuesta de crear: el token en claro viene solo esta vez. */
export interface ApiTokenCreated extends ApiToken {
  token: string
}

export interface ApiTokenInput {
  name: string
  access: TokenAccess
  expires_in_days: number
}

/** Opciones WebAuthn tal cual las manda el backend (py_webauthn): binarios en base64url. */
export type WebAuthnOptionsJson = Record<string, unknown>
