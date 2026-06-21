import type { Lead, DuplicateGroup, DedupRule, AssignmentRecord, DailyReport, Channel } from '@/types'

function randomId(): string {
  return Math.random().toString(36).substring(2, 10)
}

function randomDate(daysBack: number): string {
  const d = new Date()
  d.setDate(d.getDate() - Math.floor(Math.random() * daysBack))
  return d.toISOString().split('T')[0]
}

function randomPhone(): string {
  const prefixes = ['138', '139', '136', '158', '159', '188', '170', '171', '162', '165', '167', '155', '186', '177']
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)]
  const suffix = String(Math.floor(Math.random() * 100000000)).padStart(8, '0')
  return prefix + suffix
}

const NAMES = ['张伟', '李娜', '王芳', '刘洋', '陈静', '杨磊', '赵敏', '黄丽', '周强', '吴秀英', '徐明', '孙涛', '马慧', '朱军', '胡雪', '郭琳', '何勇', '罗梅', '高峰', '林霞']
const PROJECTS = ['双眼皮', '隆鼻', '吸脂', '玻尿酸', '热玛吉', '水光针', '祛斑', '牙齿矫正', '植发', '丰胸', '瘦脸针', '光子嫩肤', '皮秒激光', '线雕提升', '自体脂肪填充']
const CITIES = ['北京', '上海', '广州', '深圳', '成都', '杭州', '重庆', '南京', '武汉', '西安', '苏州', '长沙', '天津', '郑州', '东莞']
const FOLLOW_UP_PERSONS = ['王主管', '李顾问', '张客服', '刘专员', '陈经理', '赵助理', '周主管', '吴顾问']
const CHANNELS: Channel[] = ['douyin', 'kuaishou', 'xiaohongshu', 'xinxiuliubiao']
const VIRTUAL_PREFIXES = ['170', '171', '162', '165', '167']

export function generateLeads(count: number): Lead[] {
  const leads: Lead[] = []
  const sharedPhones: string[] = []

  for (let i = 0; i < 5; i++) {
    sharedPhones.push(randomPhone())
  }

  for (let i = 0; i < count; i++) {
    const phone = i < 5 ? sharedPhones[i % sharedPhones.length] : randomPhone()
    const isVirtual = VIRTUAL_PREFIXES.some(p => phone.startsWith(p))
    leads.push({
      id: `lead_${randomId()}`,
      phone,
      wechat: `wx_${randomId()}`,
      name: NAMES[Math.floor(Math.random() * NAMES.length)],
      project: PROJECTS[Math.floor(Math.random() * PROJECTS.length)],
      city: CITIES[Math.floor(Math.random() * CITIES.length)],
      channel: CHANNELS[Math.floor(Math.random() * CHANNELS.length)],
      importDate: randomDate(30),
      sourceFile: `import_${randomDate(30)}.xlsx`,
      duplicateScore: 0,
      duplicateLevel: null,
      status: 'new',
      followUpPerson: '',
      notes: '',
      isVirtualNumber: isVirtual,
    })
  }
  return leads
}

export function generateDuplicateGroups(leads: Lead[]): DuplicateGroup[] {
  const groups: DuplicateGroup[] = []
  const phoneMap = new Map<string, string[]>()

  leads.forEach(lead => {
    const key = lead.phone.substring(0, 7)
    if (!phoneMap.has(key)) phoneMap.set(key, [])
    phoneMap.get(key)!.push(lead.id)
  })

  let groupId = 0
  phoneMap.forEach((leadIds, _key) => {
    if (leadIds.length < 2) return
    groupId++
    const groupLeads = leads.filter(l => leadIds.includes(l.id))
    const hasMultipleChannels = new Set(groupLeads.map(l => l.channel)).size > 1
    const isExact = groupLeads.every(l => l.name === groupLeads[0].name)

    let groupType: DuplicateGroup['groupType'] = 'cross_channel'
    let confidence = 70

    if (isExact) {
      groupType = 'exact'
      confidence = 100
    } else if (hasMultipleChannels) {
      groupType = 'cross_channel'
      confidence = 80
    } else {
      groupType = 'phone_similar'
      confidence = 85
    }

    groups.push({
      id: `group_${groupId}`,
      groupType,
      confidence,
      status: 'pending',
      createdAt: randomDate(15),
      reviewedBy: '',
      mergeNotes: '',
      primaryLeadId: null,
      leadIds,
    })
  })

  const customerLeads = leads.filter(l => leads.some(
    other => other.id !== l.id && other.phone === l.phone
  ))

  if (customerLeads.length > 0) {
    groups.push({
      id: `group_returning`,
      groupType: 'returning_customer',
      confidence: 65,
      status: 'pending',
      createdAt: randomDate(5),
      reviewedBy: '',
      mergeNotes: '',
      primaryLeadId: null,
      leadIds: customerLeads.slice(0, 3).map(l => l.id),
    })
  }

  return groups
}

export const DEFAULT_DEDUP_RULES: DedupRule[] = [
  {
    id: 'rule_exact',
    ruleType: 'exact',
    name: '完全重复检测',
    description: '手机号 + 姓名完全一致的线索，评分100分',
    enabled: true,
    threshold: 100,
  },
  {
    id: 'rule_phone_similar',
    ruleType: 'phone_similar',
    name: '手机号近似匹配',
    description: '手机号前7位相同且同城，或编辑距离≤1，评分80-95分',
    enabled: true,
    threshold: 80,
  },
  {
    id: 'rule_cross_channel',
    ruleType: 'cross_channel',
    name: '跨渠道同人识别',
    description: '不同渠道但手机号/微信号相同的线索，评分70-90分',
    enabled: true,
    threshold: 70,
  },
  {
    id: 'rule_returning',
    ruleType: 'returning_customer',
    name: '老客再咨询',
    description: '手机号/微信号在历史库中匹配，评分60-80分',
    enabled: true,
    threshold: 60,
  },
]

export function generateAssignmentRecords(leads: Lead[]): AssignmentRecord[] {
  return leads
    .filter(l => l.status === 'confirmed' || l.status === 'merged')
    .slice(0, 20)
    .map((lead, i) => ({
      id: `assign_${i + 1}`,
      leadId: lead.id,
      assignedTo: FOLLOW_UP_PERSONS[Math.floor(Math.random() * FOLLOW_UP_PERSONS.length)],
      assignedAt: randomDate(20),
      assignedBy: '系统管理员',
      hasConflict: Math.random() > 0.8,
      conflictNote: Math.random() > 0.8 ? '该跟进人已有同项目线索在处理' : '',
    }))
}

export function generateDailyReports(): DailyReport[] {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (13 - i))
    const dateStr = d.toISOString().split('T')[0]
    const totalImported = Math.floor(Math.random() * 200) + 80
    const duplicateCount = Math.floor(totalImported * (Math.random() * 0.25 + 0.1))
    const confirmedCount = Math.floor(duplicateCount * (Math.random() * 0.4 + 0.3))
    const mergedCount = Math.floor(duplicateCount * (Math.random() * 0.3 + 0.1))
    const rejectedCount = duplicateCount - confirmedCount - mergedCount
    return {
      id: `report_${i + 1}`,
      reportDate: dateStr,
      totalImported,
      dedupCompleted: totalImported - duplicateCount + confirmedCount + mergedCount,
      duplicateCount,
      confirmedCount,
      mergedCount,
      rejectedCount: Math.max(0, rejectedCount),
      channelBreakdown: CHANNELS.map(ch => ({
        channel: ch,
        total: Math.floor(Math.random() * 60) + 20,
        valid: Math.floor(Math.random() * 40) + 15,
        duplicate: Math.floor(Math.random() * 15) + 3,
      })),
    }
  })
}

export const FOLLOW_UP_PERSONS_LIST = ['王主管', '李顾问', '张客服', '刘专员', '陈经理', '赵助理', '周主管', '吴顾问']
