export type Channel = 'douyin' | 'kuaishou' | 'xiaohongshu' | 'xinxiuliubiao'

export type DuplicateLevel = 'high' | 'medium' | 'low'

export type DuplicateType = 'exact' | 'phone_similar' | 'cross_channel' | 'returning_customer'

export type LeadStatus = 'new' | 'pending' | 'confirmed' | 'merged' | 'rejected'

export type GroupStatus = 'pending' | 'confirmed' | 'merged' | 'rejected'

export interface Lead {
  id: string
  phone: string
  wechat: string
  name: string
  project: string
  city: string
  channel: Channel
  importDate: string
  sourceFile: string
  duplicateScore: number
  duplicateLevel: DuplicateLevel | null
  status: LeadStatus
  followUpPerson: string
  notes: string
  isVirtualNumber: boolean
}

export interface DuplicateGroup {
  id: string
  groupType: DuplicateType
  confidence: number
  status: GroupStatus
  createdAt: string
  reviewedBy: string
  mergeNotes: string
  primaryLeadId: string | null
  leadIds: string[]
}

export interface ChannelConfig {
  id: Channel
  channelName: string
  channelIcon: string
  totalLeads: number
  validLeads: number
  duplicateRate: number
  color: string
}

export interface DedupRule {
  id: string
  ruleType: DuplicateType
  name: string
  description: string
  enabled: boolean
  threshold: number
}

export interface AssignmentRecord {
  id: string
  leadId: string
  assignedTo: string
  assignedAt: string
  assignedBy: string
  hasConflict: boolean
  conflictNote: string
}

export interface DailyReport {
  id: string
  reportDate: string
  totalImported: number
  dedupCompleted: number
  duplicateCount: number
  confirmedCount: number
  mergedCount: number
  rejectedCount: number
  channelBreakdown: { channel: Channel; total: number; valid: number; duplicate: number }[]
}

export interface FieldMapping {
  sourceField: string
  targetField: string
  confidence: number
}

export interface ImportedFile {
  id: string
  name: string
  channel: Channel
  size: number
  uploadProgress: number
  status: 'uploading' | 'parsing' | 'mapping' | 'preview' | 'completed' | 'error'
  rowCount: number
  headers: string[]
  mappings: FieldMapping[]
  previewData: Record<string, string>[]
  importedAt: string
}

export const CHANNEL_CONFIG: ChannelConfig[] = [
  { id: 'douyin', channelName: '抖音', channelIcon: '🎬', totalLeads: 0, validLeads: 0, duplicateRate: 0, color: '#000000' },
  { id: 'kuaishou', channelName: '快手', channelIcon: '📹', totalLeads: 0, validLeads: 0, duplicateRate: 0, color: '#FF6B4A' },
  { id: 'xiaohongshu', channelName: '小红书', channelIcon: '📕', totalLeads: 0, validLeads: 0, duplicateRate: 0, color: '#FE2C55' },
  { id: 'xinxiuliubiao', channelName: '信息流表单', channelIcon: '📋', totalLeads: 0, validLeads: 0, duplicateRate: 0, color: '#1B2A4A' },
]

export const TARGET_FIELDS = [
  { key: 'phone', label: '手机号', required: true },
  { key: 'wechat', label: '微信号', required: false },
  { key: 'name', label: '姓名', required: true },
  { key: 'project', label: '项目意向', required: false },
  { key: 'city', label: '到院城市', required: false },
  { key: 'notes', label: '备注', required: false },
  { key: '_ignore', label: '忽略此列', required: false },
]

export const DUPLICATE_TYPE_LABELS: Record<DuplicateType, string> = {
  exact: '完全重复',
  phone_similar: '手机号近似',
  cross_channel: '多渠道留资',
  returning_customer: '老客再咨询',
}

export const CHANNEL_LABELS: Record<Channel, string> = {
  douyin: '抖音',
  kuaishou: '快手',
  xiaohongshu: '小红书',
  xinxiuliubiao: '信息流表单',
}

export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: '新线索',
  pending: '待确认',
  confirmed: '已保留',
  merged: '已合并',
  rejected: '已驳回',
}

export const GROUP_STATUS_LABELS: Record<GroupStatus, string> = {
  pending: '待处理',
  confirmed: '已确认',
  merged: '已合并',
  rejected: '已驳回',
}
