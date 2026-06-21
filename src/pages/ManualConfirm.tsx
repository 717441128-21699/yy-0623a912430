import { useState, useMemo } from 'react'
import { useStore } from '@/store'
import {
  type DuplicateGroup,
  type Lead,
  type DuplicateLevel,
  DUPLICATE_TYPE_LABELS,
  CHANNEL_LABELS,
  STATUS_LABELS,
  GROUP_STATUS_LABELS,
} from '@/types'
import { FOLLOW_UP_PERSONS_LIST } from '@/utils/mockData'
import { maskPhone, maskName, maskWechat } from '@/utils/dedupEngine'
import {
  CheckSquare,
  XCircle,
  Merge,
  ChevronRight,
  AlertTriangle,
  User,
  Phone,
  MapPin,
  FileText,
  Clock,
} from 'lucide-react'

const LEVEL_DOT: Record<DuplicateLevel, string> = {
  high: 'bg-red-500',
  medium: 'bg-amber-500',
  low: 'bg-blue-500',
}

const CONFIDENCE_COLOR = (score: number) => {
  if (score >= 90) return 'text-red-600'
  if (score >= 70) return 'text-amber-600'
  return 'text-blue-600'
}

const TYPE_ICON: Record<string, React.ReactNode> = {
  exact: <AlertTriangle size={14} className="text-red-500" />,
  phone_similar: <Phone size={14} className="text-amber-500" />,
  cross_channel: <Merge size={14} className="text-blue-500" />,
  returning_customer: <User size={14} className="text-emerald-500" />,
}

function getGroupLevel(group: DuplicateGroup): DuplicateLevel {
  if (group.confidence >= 90) return 'high'
  if (group.confidence >= 70) return 'medium'
  return 'low'
}

export default function ManualConfirm() {
  const leads = useStore(s => s.leads)
  const duplicateGroups = useStore(s => s.duplicateGroups)
  const updateGroupStatus = useStore(s => s.updateGroupStatus)
  const updateLeadStatus = useStore(s => s.updateLeadStatus)
  const addToast = useStore(s => s.addToast)
  const addAssignmentRecord = useStore(s => s.addAssignmentRecord)

  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
  const [primaryLeadId, setPrimaryLeadId] = useState<string | null>(null)
  const [mergeNotes, setMergeNotes] = useState('')
  const [followUpPerson, setFollowUpPerson] = useState('')

  const leadMap = useMemo(() => {
    const m = new Map<string, Lead>()
    for (const l of leads) m.set(l.id, l)
    return m
  }, [leads])

  const pendingGroups = useMemo(() => {
    return duplicateGroups.filter(g => g.status === 'pending')
  }, [duplicateGroups])

  const selectedGroup = useMemo(() => {
    if (!selectedGroupId) return null
    return duplicateGroups.find(g => g.id === selectedGroupId) ?? null
  }, [selectedGroupId, duplicateGroups])

  const groupLeads = useMemo(() => {
    if (!selectedGroup) return []
    return selectedGroup.leadIds.map(id => leadMap.get(id)).filter(Boolean) as Lead[]
  }, [selectedGroup, leadMap])

  const firstLead = groupLeads[0]
  const latestLead = groupLeads[groupLeads.length - 1]

  const handleSelectGroup = (groupId: string) => {
    setSelectedGroupId(groupId)
    setPrimaryLeadId(null)
    setMergeNotes('')
    setFollowUpPerson('')
  }

  const handleConfirm = () => {
    if (!selectedGroup) return
    updateGroupStatus(selectedGroup.id, 'confirmed', '当前用户')
    for (const leadId of selectedGroup.leadIds) {
      updateLeadStatus(leadId, 'confirmed')
    }
    addToast('success', `分组 ${selectedGroup.id.slice(0, 8).toUpperCase()} 已确认保留`)
    setSelectedGroupId(null)
    setPrimaryLeadId(null)
    setMergeNotes('')
    setFollowUpPerson('')
  }

  const handleMerge = () => {
    if (!selectedGroup) return
    if (!primaryLeadId) {
      addToast('warning', '请选择主线索')
      return
    }
    updateGroupStatus(selectedGroup.id, 'merged', '当前用户', mergeNotes, primaryLeadId)
    updateLeadStatus(primaryLeadId, 'merged')
    for (const leadId of selectedGroup.leadIds) {
      if (leadId !== primaryLeadId) {
        updateLeadStatus(leadId, 'rejected')
      }
    }
    if (followUpPerson) {
      addAssignmentRecord({
        id: `assign_${Date.now()}`,
        leadId: primaryLeadId,
        assignedTo: followUpPerson,
        assignedAt: new Date().toISOString().split('T')[0],
        assignedBy: '当前用户',
        hasConflict: false,
        conflictNote: '',
      })
    }
    addToast('success', `分组 ${selectedGroup.id.slice(0, 8).toUpperCase()} 已合并`)
    setSelectedGroupId(null)
    setPrimaryLeadId(null)
    setMergeNotes('')
    setFollowUpPerson('')
  }

  const handleReject = () => {
    if (!selectedGroup) return
    updateGroupStatus(selectedGroup.id, 'rejected', '当前用户')
    for (const leadId of selectedGroup.leadIds) {
      updateLeadStatus(leadId, 'new')
    }
    addToast('success', `分组 ${selectedGroup.id.slice(0, 8).toUpperCase()} 已驳回`)
    setSelectedGroupId(null)
    setPrimaryLeadId(null)
    setMergeNotes('')
    setFollowUpPerson('')
  }

  return (
    <div className="flex h-full gap-4 overflow-hidden">
      <div className="w-[40%] flex flex-col overflow-hidden">
        <div className="flex-shrink-0 flex items-center gap-2 pb-4">
          <h1 className="text-2xl font-bold text-brand-500">待确认列表</h1>
          <span className="badge-high font-mono">{pendingGroups.length}</span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1 pb-4">
          {pendingGroups.length === 0 && (
            <div className="card p-12 text-center text-gray-400 animate-fade-in">
              <CheckSquare size={40} className="mx-auto mb-3 opacity-30" />
              <p>暂无待确认分组</p>
            </div>
          )}

          {pendingGroups.map((group, idx) => {
            const level = getGroupLevel(group)
            const isSelected = selectedGroupId === group.id
            const gLeads = group.leadIds.map(id => leadMap.get(id)).filter(Boolean) as Lead[]
            const gFirstLead = gLeads[0]

            return (
              <div
                key={group.id}
                className={`card px-4 py-3 cursor-pointer transition-all duration-150 hover:bg-gray-50/80 animate-fade-in ${
                  isSelected ? 'border-l-4 border-l-coral-500 bg-coral-50/30' : 'border-l-4 border-l-transparent'
                }`}
                style={{ animationDelay: `${Math.min(idx * 30, 300)}ms` }}
                onClick={() => handleSelectGroup(group.id)}
              >
                <div className="flex items-center gap-3">
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${LEVEL_DOT[level]}`} />

                  {TYPE_ICON[group.groupType]}

                  <div className="flex items-center gap-1 font-mono text-sm font-semibold">
                    <AlertTriangle size={13} className={CONFIDENCE_COLOR(group.confidence)} />
                    <span className={CONFIDENCE_COLOR(group.confidence)}>{group.confidence}%</span>
                  </div>

                  <span className="text-xs text-gray-400">
                    <span className="font-mono">{group.leadIds.length}</span> 条线索
                  </span>

                  <ChevronRight size={14} className="text-gray-300 ml-auto flex-shrink-0" />
                </div>

                <div className="flex items-center gap-2 mt-1.5 pl-[22px]">
                  <span className="text-sm text-gray-600 truncate">
                    {gFirstLead ? maskName(gFirstLead.name) : '-'}
                  </span>
                  <span className={`badge-${level === 'high' ? 'high' : level === 'medium' ? 'medium' : 'low'}`}>
                    {DUPLICATE_TYPE_LABELS[group.groupType]}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="w-[60%] flex flex-col overflow-hidden">
        {!selectedGroup ? (
          <div className="flex-1 flex items-center justify-center animate-fade-in">
            <div className="text-center text-gray-400">
              <CheckSquare size={48} className="mx-auto mb-4 opacity-20" />
              <p className="text-lg">请选择一个待确认的分组</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto animate-fade-in" key={selectedGroup.id}>
            <div className="card p-5 mb-4">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-1.5 text-xs text-gray-400 font-mono">
                  <FileText size={14} />
                  {selectedGroup.id.slice(0, 8).toUpperCase()}
                </div>

                <span className={`badge-${selectedGroup.groupType === 'exact' ? 'high' : selectedGroup.groupType === 'phone_similar' ? 'medium' : 'low'}`}>
                  {DUPLICATE_TYPE_LABELS[selectedGroup.groupType]}
                </span>

                <div className="flex items-center gap-1 font-mono text-sm font-semibold">
                  <AlertTriangle size={14} className={CONFIDENCE_COLOR(selectedGroup.confidence)} />
                  <span className={CONFIDENCE_COLOR(selectedGroup.confidence)}>{selectedGroup.confidence}%</span>
                </div>

                <div className="flex items-center gap-1 text-xs text-gray-400 ml-auto">
                  <Clock size={12} />
                  {selectedGroup.createdAt}
                </div>
              </div>
            </div>

            <div className="card mb-4 overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100">
                <h2 className="text-sm font-semibold text-gray-700">线索对比</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-400 border-b border-gray-100">
                      <th className="px-5 py-2.5 font-medium">手机号</th>
                      <th className="px-3 py-2.5 font-medium">姓名</th>
                      <th className="px-3 py-2.5 font-medium">微信</th>
                      <th className="px-3 py-2.5 font-medium">渠道</th>
                      <th className="px-3 py-2.5 font-medium">项目</th>
                      <th className="px-3 py-2.5 font-medium">城市</th>
                      <th className="px-3 py-2.5 font-medium">导入日期</th>
                      <th className="px-3 py-2.5 font-medium">跟进人</th>
                      <th className="px-3 py-2.5 font-medium">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupLeads.map(lead => {
                      const isFirst = firstLead && lead.id === firstLead.id
                      const isLatest = latestLead && lead.id === latestLead.id && !isFirst

                      return (
                        <tr
                          key={lead.id}
                          className={`border-b border-gray-50 last:border-0 ${isFirst ? 'bg-emerald-50/60' : ''}`}
                        >
                          <td className="px-5 py-2.5">
                            <div className="flex items-center gap-1.5">
                              <Phone size={12} className="text-gray-400 flex-shrink-0" />
                              <span className="font-mono">{maskPhone(lead.phone)}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className={isFirst ? 'text-emerald-600 font-medium' : ''}>{maskName(lead.name)}</span>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-gray-500">{maskWechat(lead.wechat)}</td>
                          <td className="px-3 py-2.5">{CHANNEL_LABELS[lead.channel]}</td>
                          <td className="px-3 py-2.5 text-gray-600">{lead.project}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-1">
                              <MapPin size={11} className="text-gray-400 flex-shrink-0" />
                              <span className="text-gray-600">{lead.city}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-gray-500">{lead.importDate}</span>
                              {isFirst && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-600">
                                  首次来源
                                </span>
                              )}
                              {isLatest && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-600">
                                  最近来源
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-gray-600">{lead.followUpPerson || '-'}</td>
                          <td className="px-3 py-2.5">
                            <span className={`badge-${lead.status}`}>{STATUS_LABELS[lead.status]}</span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <button
                  className="bg-emerald-500 text-white px-5 py-2.5 rounded-lg font-medium text-sm hover:bg-emerald-600 active:bg-emerald-700 transition-colors duration-150"
                  onClick={handleConfirm}
                >
                  <span className="flex items-center gap-1.5">
                    <CheckSquare size={15} />
                    保留
                  </span>
                </button>

                <button
                  className="bg-red-500 text-white px-5 py-2.5 rounded-lg font-medium text-sm hover:bg-red-600 active:bg-red-700 transition-colors duration-150"
                  onClick={handleReject}
                >
                  <span className="flex items-center gap-1.5">
                    <XCircle size={15} />
                    驳回
                  </span>
                </button>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-1.5">
                  <Merge size={15} className="text-purple-500" />
                  合并
                </h3>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-2">选择主线索</label>
                    <div className="space-y-1.5">
                      {groupLeads.map(lead => (
                        <label
                          key={lead.id}
                          className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors duration-150 ${
                            primaryLeadId === lead.id ? 'bg-purple-50 ring-1 ring-purple-300' : 'hover:bg-gray-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name="primaryLead"
                            value={lead.id}
                            checked={primaryLeadId === lead.id}
                            onChange={() => setPrimaryLeadId(lead.id)}
                            className="accent-purple-500"
                          />
                          <span className="text-sm font-mono">{maskPhone(lead.phone)}</span>
                          <span className="text-sm">{maskName(lead.name)}</span>
                          <span className="text-xs text-gray-400">{CHANNEL_LABELS[lead.channel]}</span>
                          {firstLead && lead.id === firstLead.id && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 font-medium">
                              首次来源
                            </span>
                          )}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-gray-500 mb-1.5">合并备注</label>
                    <textarea
                      value={mergeNotes}
                      onChange={e => setMergeNotes(e.target.value)}
                      rows={2}
                      className="input-field resize-none"
                      placeholder="输入合并备注..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-500 mb-1.5">跟进人</label>
                    <select
                      value={followUpPerson}
                      onChange={e => setFollowUpPerson(e.target.value)}
                      className="input-field"
                    >
                      <option value="">选择跟进人</option>
                      {FOLLOW_UP_PERSONS_LIST.map(person => (
                        <option key={person} value={person}>{person}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    className="bg-purple-500 text-white px-5 py-2.5 rounded-lg font-medium text-sm hover:bg-purple-600 active:bg-purple-700 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={handleMerge}
                    disabled={!primaryLeadId}
                  >
                    <span className="flex items-center gap-1.5">
                      <Merge size={15} />
                      确认合并
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
