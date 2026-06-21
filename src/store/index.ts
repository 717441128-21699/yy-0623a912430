import { create } from 'zustand'
import type { Lead, DuplicateGroup, DedupRule, AssignmentRecord, DailyReport, ImportedFile, GroupStatus, LeadStatus } from '@/types'
import { generateLeads, generateDuplicateGroups, DEFAULT_DEDUP_RULES, generateAssignmentRecords, generateDailyReports } from '@/utils/mockData'
import { runDedup } from '@/utils/dedupEngine'

interface ToastMessage {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  message: string
}

interface AppState {
  leads: Lead[]
  duplicateGroups: DuplicateGroup[]
  dedupRules: DedupRule[]
  assignmentRecords: AssignmentRecord[]
  dailyReports: DailyReport[]
  importedFiles: ImportedFile[]
  toasts: ToastMessage[]
  sidebarCollapsed: boolean

  init: () => void
  addToast: (type: ToastMessage['type'], message: string) => void
  removeToast: (id: string) => void
  toggleSidebar: () => void

  addLeads: (newLeads: Lead[]) => void
  updateLead: (id: string, updates: Partial<Lead>) => void
  updateLeadStatus: (id: string, status: LeadStatus) => void

  updateGroupStatus: (groupId: string, status: GroupStatus, reviewedBy: string, mergeNotes?: string, primaryLeadId?: string) => void
  updateGroup: (groupId: string, updates: Partial<DuplicateGroup>) => void

  updateRule: (ruleId: string, updates: Partial<DedupRule>) => void
  toggleRule: (ruleId: string) => void

  addImportedFile: (file: ImportedFile) => void
  updateImportedFile: (id: string, updates: Partial<ImportedFile>) => void

  addAssignmentRecord: (record: AssignmentRecord) => void

  runDedupEngine: () => void
}

export const useStore = create<AppState>((set, get) => ({
  leads: [],
  duplicateGroups: [],
  dedupRules: DEFAULT_DEDUP_RULES,
  assignmentRecords: [],
  dailyReports: [],
  importedFiles: [],
  toasts: [],
  sidebarCollapsed: false,

  init: () => {
    const rawLeads = generateLeads(120)
    const leads = runDedup(rawLeads)
    const duplicateGroups = generateDuplicateGroups(leads)
    const assignmentRecords = generateAssignmentRecords(leads)
    const dailyReports = generateDailyReports()
    set({ leads, duplicateGroups, assignmentRecords, dailyReports })
  },

  addToast: (type, message) => {
    const id = Math.random().toString(36).substring(2, 8)
    set(state => ({ toasts: [...state.toasts, { id, type, message }] }))
    setTimeout(() => get().removeToast(id), 3500)
  },

  removeToast: (id) => {
    set(state => ({ toasts: state.toasts.filter(t => t.id !== id) }))
  },

  toggleSidebar: () => {
    set(state => ({ sidebarCollapsed: !state.sidebarCollapsed }))
  },

  addLeads: (newLeads) => {
    set(state => {
      const allLeads = [...state.leads, ...newLeads]
      const dedupedLeads = runDedup(allLeads)
      const groups = generateDuplicateGroups(dedupedLeads)
      return { leads: dedupedLeads, duplicateGroups: groups }
    })
  },

  updateLead: (id, updates) => {
    set(state => ({
      leads: state.leads.map(l => l.id === id ? { ...l, ...updates } : l),
    }))
  },

  updateLeadStatus: (id, status) => {
    set(state => ({
      leads: state.leads.map(l => l.id === id ? { ...l, status } : l),
    }))
  },

  updateGroupStatus: (groupId, status, reviewedBy, mergeNotes, primaryLeadId) => {
    set(state => ({
      duplicateGroups: state.duplicateGroups.map(g =>
        g.id === groupId
          ? { ...g, status, reviewedBy, mergeNotes: mergeNotes ?? g.mergeNotes, primaryLeadId: primaryLeadId ?? g.primaryLeadId }
          : g
      ),
    }))
  },

  updateGroup: (groupId, updates) => {
    set(state => ({
      duplicateGroups: state.duplicateGroups.map(g =>
        g.id === groupId ? { ...g, ...updates } : g
      ),
    }))
  },

  updateRule: (ruleId, updates) => {
    set(state => ({
      dedupRules: state.dedupRules.map(r =>
        r.id === ruleId ? { ...r, ...updates } : r
      ),
    }))
  },

  toggleRule: (ruleId) => {
    set(state => ({
      dedupRules: state.dedupRules.map(r =>
        r.id === ruleId ? { ...r, enabled: !r.enabled } : r
      ),
    }))
  },

  addImportedFile: (file) => {
    set(state => ({ importedFiles: [...state.importedFiles, file] }))
  },

  updateImportedFile: (id, updates) => {
    set(state => ({
      importedFiles: state.importedFiles.map(f =>
        f.id === id ? { ...f, ...updates } : f
      ),
    }))
  },

  addAssignmentRecord: (record) => {
    set(state => ({ assignmentRecords: [record, ...state.assignmentRecords] }))
  },

  runDedupEngine: () => {
    set(state => {
      const leads = runDedup(state.leads)
      const groups = generateDuplicateGroups(leads)
      return { leads, duplicateGroups: groups }
    })
  },
}))
