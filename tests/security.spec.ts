import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '../src/lib/http'
import {
  base64urlToBuffer,
  bufferToBase64url,
  toCreationOptions,
  toRequestOptions,
} from '../src/lib/webauthn'
import { withStepUp } from '../src/services/securityApi'
import type { ApiToken, Passkey } from '../src/types/security'
import { mountAdminRoute } from './helpers/adminRouter'

type Reply = { status: number; body?: unknown }

/**
 * Como mockApi, pero cada ruta puede responder una secuencia (la ultima se
 * repite): el step-up hace que el mismo POST responda 403 y despues 201.
 */
function mockSequence(replies: Record<string, Reply | Reply[]>) {
  const calls: string[] = []
  const counters: Record<string, number> = {}
  const mock = vi.fn((input: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${input.replace(/^\/api\/v1/, '').split('?')[0]}`
    calls.push(key)
    const entry = replies[key]
    const list = Array.isArray(entry) ? entry : entry ? [entry] : [{ status: 404 }]
    const index = Math.min(counters[key] ?? 0, list.length - 1)
    counters[key] = (counters[key] ?? 0) + 1
    const reply = list[index]
    return Promise.resolve({
      ok: reply.status >= 200 && reply.status < 300,
      status: reply.status,
      json: () => Promise.resolve(reply.body ?? {}),
    })
  })
  global.fetch = mock as unknown as typeof fetch
  return calls
}

/** Simula el dialogo del sistema: devuelve una credencial con bytes fijos. */
function mockCredentials() {
  const bytes = (text: string) => new TextEncoder().encode(text).buffer
  const assertion = {
    id: 'cred-1',
    rawId: bytes('cred-1'),
    type: 'public-key',
    response: {
      clientDataJSON: bytes('{}'),
      authenticatorData: bytes('auth'),
      signature: bytes('sig'),
      userHandle: null,
    },
    getClientExtensionResults: () => ({}),
  }
  const get = vi.fn(() => Promise.resolve(assertion))
  vi.stubGlobal('PublicKeyCredential', class {})
  Object.defineProperty(navigator, 'credentials', {
    value: { get, create: vi.fn() },
    configurable: true,
  })
  return get
}

const PASSKEY: Passkey = {
  id: 1,
  name: 'Laptop',
  created_at: '2026-12-25T10:00:00Z',
  last_used_at: null,
}

const TOKEN: ApiToken = {
  id: 7,
  name: 'Claude',
  prefix: 'ulm_pat_Ab12',
  scopes: ['read', 'write'],
  status: 'active',
  created_at: '2026-12-25T10:00:00Z',
  expires_at: '2027-01-24T10:00:00Z',
  last_used_at: null,
  revoked_at: null,
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('lib/webauthn', () => {
  it('base64url ida y vuelta, sin padding', () => {
    const encoded = bufferToBase64url(new Uint8Array([251, 255, 0, 1]).buffer)
    expect(encoded).toBe('-_8AAQ')
    expect([...new Uint8Array(base64urlToBuffer(encoded))]).toEqual([251, 255, 0, 1])
  })

  it('convierte a bytes los binarios de las opciones del backend', () => {
    const creation = toCreationOptions({
      challenge: 'AQID',
      rp: { id: 'getulm.app', name: 'ULM' },
      user: { id: 'dXNlcg', name: 'r@x.com', displayName: 'R' },
      excludeCredentials: [{ id: 'Y3JlZA', type: 'public-key' }],
    })
    expect([...new Uint8Array(creation.challenge as ArrayBuffer)]).toEqual([1, 2, 3])
    expect(new TextDecoder().decode(creation.user.id as ArrayBuffer)).toBe('user')
    expect(new TextDecoder().decode(creation.excludeCredentials![0].id as ArrayBuffer)).toBe('cred')
    expect(creation.rp.id).toBe('getulm.app')

    const request = toRequestOptions({ challenge: 'AQID', userVerification: 'required' })
    expect(request.allowCredentials).toBeUndefined()
    expect(request.userVerification).toBe('required')
  })
})

describe('withStepUp', () => {
  it('si el backend pide step-up, firma con la passkey y repite la accion una vez', async () => {
    const calls = mockSequence({
      'POST /me/step-up/options': { status: 200, body: { options: { challenge: 'AQID' } } },
      'POST /me/step-up': { status: 200, body: { expires_at: '2026-12-25T10:05:00Z' } },
    })
    const get = mockCredentials()
    const action = vi
      .fn()
      .mockRejectedValueOnce(new ApiError('step_up_required', 403))
      .mockResolvedValueOnce('ok')

    await expect(withStepUp(action)).resolves.toBe('ok')
    expect(action).toHaveBeenCalledTimes(2)
    expect(get).toHaveBeenCalledOnce()
    expect(calls).toEqual(['POST /me/step-up/options', 'POST /me/step-up'])
  })

  it('otros errores no disparan el step-up', async () => {
    const calls = mockSequence({})
    const action = vi.fn().mockRejectedValue(new ApiError('Sin permiso', 403))

    await expect(withStepUp(action)).rejects.toThrow('Sin permiso')
    expect(calls).toEqual([])
  })
})

describe('Settings -> Security', () => {
  it('sin passkey no deja crear tokens', async () => {
    mockSequence({
      'GET /me/passkeys': { status: 200, body: [] },
      'GET /me/tokens': { status: 200, body: [] },
    })
    const { wrapper } = await mountAdminRoute('/admin/settings/security', 'admin-settings')

    expect(wrapper.find('[data-test="needs-passkey"]').exists()).toBe(true)
    expect(wrapper.find('input[aria-label="Token name"]').attributes('disabled')).toBeDefined()
  })

  it('crear un token confirma con la passkey y muestra el token una sola vez', async () => {
    const calls = mockSequence({
      'GET /me/passkeys': { status: 200, body: [PASSKEY] },
      'GET /me/tokens': { status: 200, body: [] },
      'POST /me/tokens': [
        { status: 403, body: { detail: 'step_up_required' } },
        { status: 201, body: { ...TOKEN, token: 'ulm_pat_Ab12secreto' } },
      ],
      'POST /me/step-up/options': { status: 200, body: { options: { challenge: 'AQID' } } },
      'POST /me/step-up': { status: 200, body: { expires_at: '2026-12-25T10:05:00Z' } },
    })
    mockCredentials()
    const { wrapper } = await mountAdminRoute('/admin/settings/security', 'admin-settings')

    await wrapper.find('input[aria-label="Token name"]').setValue('Claude')
    const forms = wrapper.findAll('form')
    await forms[forms.length - 1].trigger('submit')
    await flushPromises()

    expect(calls.filter((c) => c.startsWith('POST'))).toEqual([
      'POST /me/tokens',
      'POST /me/step-up/options',
      'POST /me/step-up',
      'POST /me/tokens',
    ])
    expect((wrapper.find('[data-test="new-token"] input').element as HTMLInputElement).value).toBe(
      'ulm_pat_Ab12secreto',
    )
    expect(wrapper.find('[data-test="token-list"]').text()).toContain('ulm_pat_Ab12…')
    expect(wrapper.find('[data-test="mcp-setup"]').text()).toContain('/api/v1/mcp')
  })

  it('revocar actualiza el estado sin pedir passkey', async () => {
    const calls = mockSequence({
      'GET /me/passkeys': { status: 200, body: [PASSKEY] },
      'GET /me/tokens': { status: 200, body: [TOKEN] },
      'POST /me/tokens/7/revoke': {
        status: 200,
        body: { ...TOKEN, status: 'revoked', revoked_at: '2026-12-25T11:00:00Z' },
      },
    })
    const { wrapper } = await mountAdminRoute('/admin/settings/security', 'admin-settings')

    const revoke = wrapper
      .findAll('[data-test="token-list"] button')
      .find((b) => b.text() === 'Revoke')!
    await revoke.trigger('click')
    await flushPromises()

    expect(calls).toContain('POST /me/tokens/7/revoke')
    expect(calls).not.toContain('POST /me/step-up/options')
    expect(wrapper.find('[data-test="token-list"]').text()).toContain('revoked')
    expect(wrapper.find('[data-test="token-list"]').text()).not.toContain('Revoke')
  })
})
