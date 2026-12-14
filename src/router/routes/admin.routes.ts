import type { RouteRecordRaw } from 'vue-router'

import { ANALYTICS_PERMISSIONS } from '@/config/analyticsTypes'
import { RECORD_PERMISSIONS } from '@/config/recordTypes'

// Rutas privadas (app shell con sidebar + topbar). Todas exigen sesion (meta
// requiresAuth del padre /admin) y las de un modulo, su permiso
// (meta.permission): ver router/authGuard.ts.
export const adminRoutes: RouteRecordRaw[] = [
  { path: '', redirect: { name: 'admin-dashboard' } },
  {
    // "Quick access": vistas today (por defecto) y pulse, cada una con su URL
    // (/admin/dashboard/pulse), igual que records/:type.
    path: 'dashboard/:view?',
    name: 'admin-dashboard',
    component: () => import('@/views/admin/DashboardPage.vue'),
  },
  {
    // Cada tipo tiene su URL (/admin/quick-add/expense...): se puede enlazar
    // directo, y el boton "atras" del navegador vuelve al menu de tipos.
    path: 'quick-add/:type?',
    name: 'admin-quick-add',
    component: () => import('@/views/admin/QuickAddPage.vue'),
    meta: { managesOwnScroll: true, permission: RECORD_PERMISSIONS },
  },
  {
    // Igual que quick-add: cada tipo tiene su URL (/admin/records/meal...).
    path: 'records/:type?',
    name: 'admin-records',
    component: () => import('@/views/admin/RecordsPage.vue'),
    meta: { managesOwnScroll: true, permission: RECORD_PERMISSIONS },
  },
  {
    // Parametros del dominio abiertos desde "View records"
    // (/admin/records/income/sources). Hoy solo finanzas tiene paneles.
    path: 'records/:type/:panel',
    name: 'admin-record-params',
    component: () => import('@/views/admin/RecordParamsPage.vue'),
    meta: { permission: 'finances', navActive: 'admin-records' },
  },
  {
    path: 'checklists',
    name: 'admin-checklists',
    component: () => import('@/views/admin/ChecklistsPage.vue'),
    meta: {
      hasFilters: true,
      filterLabels: ['Today', 'This week', 'Health', 'Work', 'Personal'],
      permission: 'planning',
    },
  },
  {
    path: 'checklists/categories',
    name: 'admin-checklists-categories',
    component: () => import('@/views/admin/checklists/CategoriesAdminPage.vue'),
    meta: { permission: 'planning' },
  },
  {
    path: 'checklists/template',
    name: 'admin-checklists-template',
    component: () => import('@/views/admin/checklists/TemplateAdminPage.vue'),
    meta: { permission: 'planning' },
  },
  {
    // Igual que quick-add: cada vista tiene su URL (/admin/calendar/daily...).
    path: 'calendar/:view?',
    name: 'admin-calendar',
    component: () => import('@/views/admin/CalendarPage.vue'),
    meta: {
      hasFilters: true,
      filterLabels: ['Habits', 'Tasks', 'Study', 'Finance'],
      permission: 'planning',
    },
  },
  {
    path: 'learning',
    name: 'admin-learning',
    component: () => import('@/views/admin/LearningPage.vue'),
  },
  {
    // Practica de ingles: una palabra por practica (ENGLISH-TEACHER-PLAN.md).
    path: 'english',
    name: 'admin-english',
    component: () => import('@/views/admin/EnglishPage.vue'),
    meta: { permission: 'english' },
  },
  {
    path: 'analytics',
    name: 'admin-analytics',
    component: () => import('@/views/admin/AnalyticsPage.vue'),
    meta: { permission: ANALYTICS_PERMISSIONS },
  },
  {
    // Cada area y sub-analisis tiene su URL (/admin/analytics/finance/expenses/month),
    // igual patron que quick-add/:type y records/:type.
    path: 'analytics/finance/:type?/:view?',
    name: 'admin-analytics-finance',
    component: () => import('@/views/admin/analytics/FinanceAnalysisPage.vue'),
    meta: { permission: 'finances' },
  },
  {
    // Rango (anual/mensual/diario) en la URL: /admin/analytics/weight/day.
    path: 'analytics/weight/:view?',
    name: 'admin-analytics-weight',
    component: () => import('@/views/admin/analytics/WeightTrendPage.vue'),
    meta: { permission: 'weight' },
  },
  {
    path: 'analytics/checklists',
    name: 'admin-analytics-checklists',
    component: () => import('@/views/admin/analytics/ChecklistScoreTrendsPage.vue'),
    meta: {
      hasFilters: true,
      filterLabels: ['Last 30 days', 'Last 90 days', 'This year'],
      permission: 'planning',
    },
  },
  {
    path: 'ai',
    name: 'admin-ai',
    component: () => import('@/views/admin/AiPage.vue'),
    meta: { permission: 'ai' },
  },
  {
    // Administracion del blog propio: resumen (ajustes + secciones del menu).
    // Exige username (la pagina lo pide si falta): sin el, el blog no tiene URL.
    path: 'blog',
    name: 'admin-blog',
    component: () => import('@/views/admin/blog/BlogAdminPage.vue'),
    meta: { permission: 'blog' },
  },
  {
    // Editor de una seccion (/admin/blog/sections/<id>): formulario de su
    // plantilla y, en colecciones, subsecciones y .md.
    path: 'blog/sections/:sectionId',
    name: 'admin-blog-section',
    component: () => import('@/views/admin/blog/BlogSectionEditPage.vue'),
    props: true,
    meta: { permission: 'blog', navActive: 'admin-blog' },
  },
  {
    // Cada seccion tiene su URL (/admin/settings/appearance). Las de "System"
    // son solo del admin: SettingsPage las oculta y corrige la URL; el backend
    // responde 403 igual.
    path: 'settings/:section?',
    name: 'admin-settings',
    component: () => import('@/views/admin/SettingsPage.vue'),
  },
  {
    path: 'no-access',
    name: 'admin-no-access',
    component: () => import('@/views/admin/NoAccessPage.vue'),
  },
  {
    path: 'help',
    name: 'admin-help',
    component: () => import('@/views/admin/HelpPage.vue'),
  },
]
