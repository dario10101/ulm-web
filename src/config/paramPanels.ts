import {
  CalendarDays,
  CreditCard,
  GraduationCap,
  KeyRound,
  Landmark,
  Languages,
  ListTree,
  Palette,
  Shapes,
  ShieldCheck,
  Tags,
  UserRound,
  Users,
} from '@lucide/vue'
import type { Component } from 'vue'

import type { Permission } from '@/config/permissions'

/**
 * Paneles de parametros. Cada uno tiene su URL:
 * - Settings: /admin/settings/<section> (los de "System" son solo del admin).
 * - Del dominio, desde "View records": /admin/records/<type>/<panel>.
 */

export interface SettingsSection {
  id: string
  label: string
  icon: Component
  group: 'Account' | 'System'
  adminOnly: boolean
  /** Solo con este permiso de dominio (ej. el nivel de ingles). */
  permission?: Permission
}

export const settingsSections: SettingsSection[] = [
  { id: 'general', label: 'General', icon: UserRound, group: 'Account', adminOnly: false },
  { id: 'appearance', label: 'Appearance', icon: Palette, group: 'Account', adminOnly: false },
  // Passkeys y tokens personales (PLAN-MCP.md, fase 1).
  { id: 'security', label: 'Security', icon: ShieldCheck, group: 'Account', adminOnly: false },
  {
    id: 'english',
    label: 'English',
    icon: GraduationCap,
    group: 'Account',
    adminOnly: false,
    permission: 'english',
  },
  { id: 'users', label: 'Users', icon: Users, group: 'System', adminOnly: true },
  {
    id: 'expense-categories',
    label: 'Default categories',
    icon: Shapes,
    group: 'System',
    adminOnly: true,
  },
  {
    id: 'payment-methods',
    label: 'Default payment methods',
    icon: CreditCard,
    group: 'System',
    adminOnly: true,
  },
  {
    id: 'income-sources',
    label: 'Default sources',
    icon: Landmark,
    group: 'System',
    adminOnly: true,
  },
  {
    id: 'income-subcategories',
    label: 'Default subcategories',
    icon: ListTree,
    group: 'System',
    adminOnly: true,
  },
  {
    id: 'calendar-events',
    label: 'Holidays & dates',
    icon: CalendarDays,
    group: 'System',
    adminOnly: true,
  },
  {
    id: 'english-bank',
    label: 'English bank',
    icon: Languages,
    group: 'System',
    adminOnly: true,
  },
  { id: 'access', label: 'Access', icon: KeyRound, group: 'System', adminOnly: true },
]

export const DEFAULT_SETTINGS_SECTION = 'general'

export interface RecordParamPanel {
  id: string
  label: string
  icon: Component
}

const TAGS: RecordParamPanel = { id: 'tags', label: 'Tags', icon: Tags }
const EXPENSE_CATEGORIES: RecordParamPanel = { id: 'categories', label: 'Categories', icon: Shapes }
const PAYMENT_METHODS: RecordParamPanel = {
  id: 'payment-methods',
  label: 'Payment methods',
  icon: CreditCard,
}

/** Paneles por tipo de registro (id de config/recordTypes.ts). Los tags son
 * los mismos en gastos e ingresos: el panel es uno, accesible desde ambos. */
export const recordParamPanels: Record<string, RecordParamPanel[]> = {
  expense: [TAGS, EXPENSE_CATEGORIES, PAYMENT_METHODS],
  income: [
    TAGS,
    { id: 'sources', label: 'Sources', icon: Landmark },
    { id: 'subcategories', label: 'Subcategories', icon: ListTree },
  ],
}
