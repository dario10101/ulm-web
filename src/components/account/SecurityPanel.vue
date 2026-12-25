<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { ApiError } from '@/lib/http'
import { passkeyErrorMessage, passkeysSupported } from '@/lib/webauthn'
import {
  createToken,
  deletePasskey,
  listPasskeys,
  listTokens,
  registerPasskey,
  revokeToken,
  withStepUp,
} from '@/services/securityApi'
import type { ApiToken, ApiTokenCreated, Passkey, TokenAccess } from '@/types/security'

/**
 * Settings -> Security. Passkeys: el segundo paso que piden las acciones
 * sensibles (no son una forma de entrar; eso sigue siendo Google). Tokens
 * personales: para conectar Claude a ULM (servidor MCP, PLAN-MCP.md). Crear
 * un token pide confirmar con la passkey (step-up).
 */

const supported = passkeysSupported()

const passkeys = ref<Passkey[]>([])
const tokens = ref<ApiToken[]>([])
const loading = ref(true)
const loadError = ref<string | null>(null)

const passkeyName = ref('')
const addingPasskey = ref(false)
const passkeyError = ref<string | null>(null)
const pendingDelete = ref<Passkey | null>(null)
const deleting = ref(false)
const deleteError = ref<string | null>(null)

const tokenName = ref('')
const tokenAccess = ref<TokenAccess>('write')
const tokenDays = ref(30)
const creatingToken = ref(false)
const tokenError = ref<string | null>(null)
const created = ref<ApiTokenCreated | null>(null)
const copied = ref(false)
// URL del servidor MCP (PLAN-MCP.md): mismo origen que la app, detras del proxy /api.
const mcpUrl = `${window.location.origin}/api/v1/mcp`
const revokingId = ref<number | null>(null)

const hasPasskey = computed(() => passkeys.value.length > 0)
const canAddPasskey = computed(
  () => supported && !!passkeyName.value.trim() && !addingPasskey.value,
)
const canCreateToken = computed(
  () => hasPasskey.value && !!tokenName.value.trim() && !creatingToken.value,
)

function message(err: unknown, fallback: string): string {
  return passkeyErrorMessage(err) ?? (err instanceof ApiError ? err.message : fallback)
}

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'Never'
}

const statusTone = { active: 'accent', expired: 'neutral', revoked: 'ruby' } as const

async function load() {
  loading.value = true
  loadError.value = null
  try {
    ;[passkeys.value, tokens.value] = await Promise.all([listPasskeys(), listTokens()])
  } catch (err) {
    loadError.value = message(err, 'Could not load your security settings.')
  } finally {
    loading.value = false
  }
}

async function addPasskey() {
  if (!canAddPasskey.value) return
  addingPasskey.value = true
  passkeyError.value = null
  try {
    // La primera no pide step-up; las siguientes si (lo decide el backend).
    const passkey = await withStepUp(() => registerPasskey(passkeyName.value.trim()))
    passkeys.value = [...passkeys.value, passkey]
    passkeyName.value = ''
  } catch (err) {
    passkeyError.value = message(err, 'Could not register the passkey.')
  } finally {
    addingPasskey.value = false
  }
}

async function confirmDelete() {
  const target = pendingDelete.value
  if (!target) return
  deleting.value = true
  deleteError.value = null
  try {
    await withStepUp(() => deletePasskey(target.id))
    passkeys.value = passkeys.value.filter((p) => p.id !== target.id)
    pendingDelete.value = null
  } catch (err) {
    deleteError.value = message(err, 'Could not delete the passkey.')
  } finally {
    deleting.value = false
  }
}

async function addToken() {
  if (!canCreateToken.value) return
  creatingToken.value = true
  tokenError.value = null
  created.value = null
  copied.value = false
  try {
    const token = await withStepUp(() =>
      createToken({
        name: tokenName.value.trim(),
        access: tokenAccess.value,
        expires_in_days: tokenDays.value,
      }),
    )
    created.value = token
    tokens.value = [token, ...tokens.value]
    tokenName.value = ''
  } catch (err) {
    tokenError.value = message(err, 'Could not create the token.')
  } finally {
    creatingToken.value = false
  }
}

async function copyToken() {
  if (!created.value) return
  await navigator.clipboard.writeText(created.value.token)
  copied.value = true
}

async function revoke(token: ApiToken) {
  revokingId.value = token.id
  tokenError.value = null
  try {
    const updated = await revokeToken(token.id)
    tokens.value = tokens.value.map((t) => (t.id === updated.id ? updated : t))
    if (created.value?.id === updated.id) created.value = null
  } catch (err) {
    tokenError.value = message(err, 'Could not revoke the token.')
  } finally {
    revokingId.value = null
  }
}

onMounted(load)
</script>

<template>
  <p v-if="loading" class="text-sm text-muted">Loading…</p>
  <p v-else-if="loadError" class="text-sm text-ruby-text" role="alert">{{ loadError }}</p>

  <template v-else>
    <BaseCard title="Passkeys">
      <p class="mb-3 text-sm text-muted">
        You still sign in with Google. A passkey (Windows Hello, your phone or a security key) is
        the extra confirmation ULM asks for before sensitive actions, like creating an access token.
      </p>

      <p v-if="!supported" class="mb-3 text-sm text-ruby-text">
        This browser doesn't support passkeys.
      </p>

      <ul v-if="passkeys.length" class="mb-4 divide-y divide-subtle" data-test="passkey-list">
        <li v-for="passkey in passkeys" :key="passkey.id" class="flex items-center gap-3 py-2">
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium text-foreground">{{ passkey.name }}</p>
            <p class="text-xs text-muted">
              Added {{ formatDate(passkey.created_at) }} · Last used
              {{ formatDate(passkey.last_used_at) }}
            </p>
          </div>
          <BaseButton variant="ghost" @click="pendingDelete = passkey">Remove</BaseButton>
        </li>
      </ul>

      <form class="flex flex-col gap-2 sm:flex-row" novalidate @submit.prevent="addPasskey">
        <input
          v-model="passkeyName"
          type="text"
          aria-label="Passkey name"
          placeholder="e.g. Work laptop"
          maxlength="60"
          class="w-full rounded-lg border border-subtle bg-surface px-3 py-2 text-sm sm:max-w-xs"
        />
        <BaseButton type="submit" :disabled="!canAddPasskey">
          {{ addingPasskey ? 'Waiting for your device…' : 'Add passkey' }}
        </BaseButton>
      </form>
      <p v-if="passkeyError" class="mt-2 text-sm text-ruby-text" role="alert">
        {{ passkeyError }}
      </p>
    </BaseCard>

    <BaseCard title="Access tokens">
      <p class="mb-3 text-sm text-muted">
        Personal tokens let an AI client such as Claude read and record data in ULM on your behalf.
        Treat a token like a password: anyone who has it can act in your account within its access.
      </p>

      <p v-if="!hasPasskey" class="mb-3 text-sm text-muted" data-test="needs-passkey">
        Add a passkey first: creating a token asks you to confirm with it.
      </p>

      <div
        v-if="created"
        class="mb-4 space-y-2 rounded-lg border border-accent/40 bg-accent/5 p-3"
        data-test="new-token"
      >
        <p class="text-sm font-medium text-foreground">
          Copy your token now. You won't be able to see it again.
        </p>
        <div class="flex flex-col gap-2 sm:flex-row">
          <input
            :value="created.token"
            readonly
            aria-label="New token"
            class="w-full rounded-lg border border-subtle bg-surface px-3 py-2 font-mono text-xs"
          />
          <BaseButton variant="secondary" @click="copyToken">
            {{ copied ? 'Copied' : 'Copy' }}
          </BaseButton>
        </div>
        <div class="space-y-1 text-xs text-muted" data-test="mcp-setup">
          <p>
            Connect Claude to <code>{{ mcpUrl }}</code> sending the header
            <code>Authorization: Bearer &lt;token&gt;</code>:
          </p>
          <ul class="list-disc space-y-1 pl-5">
            <li>
              claude.ai: Settings → Connectors → Add custom connector, with this URL and the header
              under "Request headers".
            </li>
            <li>
              Claude Code:
              <code
                >claude mcp add --transport http ulm {{ mcpUrl }} --header "Authorization: Bearer
                &lt;token&gt;"</code
              >
            </li>
          </ul>
        </div>
      </div>

      <form
        class="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]"
        novalidate
        @submit.prevent="addToken"
      >
        <input
          v-model="tokenName"
          type="text"
          aria-label="Token name"
          placeholder="e.g. Claude"
          maxlength="60"
          :disabled="!hasPasskey"
          class="w-full rounded-lg border border-subtle bg-surface px-3 py-2 text-sm"
        />
        <select
          v-model="tokenAccess"
          aria-label="Access"
          :disabled="!hasPasskey"
          class="rounded-lg border border-subtle bg-surface px-3 py-2 text-sm"
        >
          <option value="write">Read &amp; write</option>
          <option value="read">Read only</option>
        </select>
        <select
          v-model.number="tokenDays"
          aria-label="Expires in"
          :disabled="!hasPasskey"
          class="rounded-lg border border-subtle bg-surface px-3 py-2 text-sm"
        >
          <option :value="7">7 days</option>
          <option :value="30">30 days</option>
          <option :value="90">90 days</option>
        </select>
        <BaseButton type="submit" :disabled="!canCreateToken">
          {{ creatingToken ? 'Confirming…' : 'Create token' }}
        </BaseButton>
      </form>
      <p v-if="tokenError" class="mt-2 text-sm text-ruby-text" role="alert">{{ tokenError }}</p>

      <ul v-if="tokens.length" class="mt-4 divide-y divide-subtle" data-test="token-list">
        <li v-for="token in tokens" :key="token.id" class="flex items-center gap-3 py-2">
          <div class="min-w-0 flex-1">
            <p class="flex items-center gap-2 text-sm font-medium text-foreground">
              <span class="truncate">{{ token.name }}</span>
              <BaseBadge :tone="statusTone[token.status]">{{ token.status }}</BaseBadge>
            </p>
            <p class="text-xs text-muted">
              <span class="font-mono">{{ token.prefix }}…</span> ·
              {{ token.scopes.includes('write') ? 'Read & write' : 'Read only' }} · Expires
              {{ formatDate(token.expires_at) }} · Last used {{ formatDate(token.last_used_at) }}
            </p>
          </div>
          <BaseButton
            v-if="token.status === 'active'"
            variant="ghost"
            :disabled="revokingId === token.id"
            @click="revoke(token)"
          >
            Revoke
          </BaseButton>
        </li>
      </ul>
    </BaseCard>

    <ConfirmDialog
      :open="!!pendingDelete"
      title="Remove passkey"
      confirm-label="Remove"
      :saving="deleting"
      :error="deleteError"
      @close="pendingDelete = null"
      @confirm="confirmDelete"
    >
      <p class="text-sm text-muted">
        Remove <span class="font-medium text-foreground">{{ pendingDelete?.name }}</span
        >? You'll confirm with a passkey first. Tokens you already created keep working.
      </p>
    </ConfirmDialog>
  </template>
</template>
