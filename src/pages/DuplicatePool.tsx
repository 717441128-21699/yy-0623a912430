import { useState, useMemo } from 'react'
import { useStore } from '@/store'
import {
  type DuplicateGroup,
  type Lead,
  type DuplicateType,
  type DuplicateLevel,
  GROUP_STATUS_LABELS,
  DUPLICATE_TYPE_LABELS,
  CHANNEL_LABELS,
} from '@/types'
import { maskPhone, maskName, maskWechat } from '@/utils/dedupEngine'
import {
  Copy,
  Filter,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Users,
  Phone,
  GitBranch,
  UserCheck,
  Search,
} from 'lucide-react'

type StatusFilter = 'all' | 'pending' | 'confirmed' | 'merged' | 'rejected'
type TypeFilter = 'all' | 'exact' | 'phone_similar' | 'cross_channel' | 'returning_customer'
type LevelFilter = 'all' | 'high' | 'medium' | 'low'

const LEVEL_BORDER: Record<DuplicateLevel, string> = {
  high: 'border-l-red-500',
  medium: 'border-l-amber-500',
  low: 'border-l-blue-500',
}

const CONFIDENCE_COLOR = (score: number) => {
  if (score >= 90) return 'text-red-600'
  if (score >= 70) return 'text-amber-600'
  return 'text-blue-600'
}

export default function DuplicatePool() {
  const leads = useStore(s => s.leads)
  const duplicateGroups = useStore(s => s.duplicateGroups)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null)

  const leadMap = useMemo(() => {
    const m = new Map<string, Lead>()
    for (const l of leads) m.set(l.id, l)
    return m
  }, [leads])

  const getGroupLevel = (group: DuplicateGroup): DuplicateLevel => {
    if (group.confidence >= 90) return 'high'
    if (group.confidence >= 70) return 'medium'
    return 'low'
  }

  const filteredGroups = useMemo(() => {
    return duplicateGroups.filter(g => {
      if (typeFilter !== 'all' && g.groupType !== typeFilter) return false
      if (statusFilter !== 'all' && g.status !== statusFilter) return false
      if (levelFilter !== 'all' && getGroupLevel(g) !== levelFilter) return false

      if (search.trim()) {
        const q = search.trim().toLowerCase()
        return g.leadIds.some(id => {
          const lead = leadMap.get(id)
          if (!lead) return false
          return (
            lead.name.toLowerCase().includes(q) ||
            lead.phone.includes(q)
          )
        })
      }

      return true
    })
  }, [duplicateGroups, typeFilter, statusFilter, levelFilter, search, leadMap])

  const stats = useMemo(() => {
    const high = duplicateGroups.filter(g => getGroupLevel(g) === 'high').length
    const medium = duplicateGroups.filter(g => getGroupLevel(g) === 'medium').length
    const low = duplicateGroups.filter(g => getGroupLevel(g) === 'low').length
    return { total: duplicateGroups.length, high, medium, low }
  }, [duplicateGroups])

  const toggleExpand = (groupId: string) => {
    setExpandedGroupId(prev => (prev === groupId ? null : groupId))
  }

  const selectCls =
    'border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coral-400 focus:border-coral-400 transition-all duration-150 bg-white'

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-shrink-0 space-y-4 pb-4">
        <div className="flex items-center justify-between animate-fade-in">
          <div>
            <h1 className="text-2xl font-bold text-brand-500">疑似重复池</h1>
            <p className="text-sm text-gray-400 mt-1">
              共 <span className="font-mono font-semibold text-brand-500">{stats.total}</span> 个分组
              <span className="mx-2 text-gray-300">|</span>
              <span className="badge-high">{stats.high} 高</span>
              <span className="mx-1.5" />
              <span className="badge-medium">{stats.medium} 中</span>
              <span className="mx-1.5" />
              <span className="badge-low">{stats.low} 低</span>
            </p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3 flex-wrap animate-fade-in" style={{ animationDelay: '80ms' }}>
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="按姓名 / 手机号搜索"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-9"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter size={14} className="text-gray-400" />
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value as TypeFilter)} className={selectCls}>
              <option value="all">全部类型</option>
              {Object.entries(DUPLICATE_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <select value={levelFilter} onChange={e => setLevelFilter(e.target.value as LevelFilter)} className={selectCls}>
            <option value="all">全部级别</option>
            <option value="high">高</option>
            <option value="medium">中</option>
            <option value="low">低</option>
          </select>

          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as StatusFilter)} className={selectCls}>
            <option value="all">全部状态</option>
            {Object.entries(GROUP_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1 pb-4">
        {filteredGroups.length === 0 && (
          <div className="card p-12 text-center text-gray-400 animate-fade-in">
            <Copy size={40} className="mx-auto mb-3 opacity-30" />
            <p>暂无匹配的重复分组</p>
          </div>
        )}

        {filteredGroups.map((group, idx) => {
          const level = getGroupLevel(group)
          const isExpanded = expandedGroupId === group.id
          const groupLeads = group.leadIds.map(id => leadMap.get(id)).filter(Boolean) as Lead[]
          const firstLead = groupLeads[0]
          const latestLead = groupLeads[groupLeads.length - 1]

          return (
            <div
              key={group.id}
              className={`card border-l-4 ${LEVEL_BORDER[level]} animate-fade-in`}
              style={{ animationDelay: `${Math.min(idx * 30, 300)}ms` }}
            >
              <div
                className="px-5 py-4 flex items-center gap-4 cursor-pointer select-none hover:bg-gray-50/50 transition-colors"
                onClick={() => toggleExpand(group.id)}
              >
                <div className="flex items-center gap-2 text-xs text-gray-400 font-mono">
                  <GitBranch size={14} />
                  {group.id.slice(0, 8).toUpperCase()}
                </div>

                <span className={`badge-${group.groupType === 'exact' ? 'high' : group.groupType === 'phone_similar' ? 'medium' : 'low'}`}>
                  {DUPLICATE_TYPE_LABELS[group.groupType]}
                </span>

                <div className="flex items-center gap-1 font-mono text-sm font-semibold">
                  <AlertTriangle size={14} className={CONFIDENCE_COLOR(group.confidence)} />
                  <span className={CONFIDENCE_COLOR(group.confidence)}>{group.confidence}%</span>
                </div>

                <div className="flex items-center gap-1 text-sm text-gray-500">
                  <Users size={14} />
                  <span className="font-mono">{group.leadIds.length}</span>
                  <span className="text-xs">条线索</span>
                </div>

                <span className={`badge-${group.status}`}>
                  {GROUP_STATUS_LABELS[group.status]}
                </span>

                <span className="badge-low">
                  {level === 'high' ? '高' : level === 'medium' ? '中' : '低'}
                </span>

                <span className="text-xs text-gray-400 ml-auto">{group.createdAt}</span>

                {isExpanded ? (
                  <ChevronUp size={16} className="text-gray-400 flex-shrink-0" />
                ) : (
                  <ChevronDown size={16} className="text-gray-400 flex-shrink-0" />
                )}
              </div>

              {isExpanded && (
                <div className="px-5 pb-4 animate-fade-in">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-400 border-b border-gray-100">
                        <th className="pb-2 font-medium">手机号</th>
                        <th className="pb-2 font-medium">姓名</th>
                        <th className="pb-2 font-medium">微信</th>
                        <th className="pb-2 font-medium">渠道</th>
                        <th className="pb-2 font-medium">项目</th>
                        <th className="pb-2 font-medium">城市</th>
                        <th className="pb-2 font-medium">导入日期</th>
                        <th className="pb-2 font-medium">跟进人</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupLeads.map(lead => {
                        const isFirst = lead.id === firstLead?.id
                        const isLatest = lead.id === latestLead?.id

                        return (
                          <tr key={lead.id} className="border-b border-gray-50 last:border-0">
                            <td className="py-2.5">
                              <div className="flex items-center gap-1.5">
                                <Phone size={12} className="text-gray-400 flex-shrink-0" />
                                <span className="font-mono">{maskPhone(lead.phone)}</span>
                                {lead.isVirtualNumber && (
                                  <AlertTriangle size={13} className="text-amber-500 flex-shrink-0" />
                                )}
                              </div>
                            </td>
                            <td className="py-2.5">
                              <span className={isFirst ? 'text-emerald-600 font-medium' : ''}>{maskName(lead.name)}</span>
                            </td>
                            <td className="py-2.5 font-mono text-gray-500">{maskWechat(lead.wechat)}</td>
                            <td className="py-2.5">{CHANNEL_LABELS[lead.channel]}</td>
                            <td className="py-2.5 text-gray-600">{lead.project}</td>
                            <td className="py-2.5 text-gray-600">{lead.city}</td>
                            <td className="py-2.5">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-gray-500">{lead.importDate}</span>
                                {isFirst && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-600">
                                    <Copy size={10} className="mr-0.5" />
                                    首源
                                  </span>
                                )}
                                {isLatest && !isFirst && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-600">
                                    <UserCheck size={10} className="mr-0.5" />
                                    最新
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 text-gray-600">{lead.followUpPerson}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
