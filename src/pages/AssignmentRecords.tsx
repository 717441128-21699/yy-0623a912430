import { useState, useMemo } from 'react'
import { useStore } from '@/store'
import { type AssignmentRecord, type Lead, type Channel, CHANNEL_LABELS, STATUS_LABELS } from '@/types'
import { maskPhone, maskName } from '@/utils/dedupEngine'
import {
  ClipboardList,
  Download,
  Search,
  Filter,
  AlertTriangle,
  User,
  Calendar,
  FileText,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import * as XLSX from 'xlsx'

const PAGE_SIZE = 10

const STATUS_BADGE: Record<string, string> = {
  new: 'bg-blue-50 text-blue-600',
  pending: 'bg-amber-50 text-amber-600',
  confirmed: 'bg-emerald-50 text-emerald-600',
  merged: 'bg-purple-50 text-purple-600',
  rejected: 'bg-red-50 text-red-600',
}

export default function AssignmentRecords() {
  const leads = useStore(s => s.leads)
  const assignmentRecords = useStore(s => s.assignmentRecords)
  const addToast = useStore(s => s.addToast)

  const [search, setSearch] = useState('')
  const [channelFilter, setChannelFilter] = useState<Channel | 'all'>('all')
  const [conflictOnly, setConflictOnly] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)

  const leadMap = useMemo(() => {
    const m = new Map<string, Lead>()
    for (const l of leads) m.set(l.id, l)
    return m
  }, [leads])

  const enrichedRecords = useMemo(() => {
    return assignmentRecords.map(record => ({
      ...record,
      lead: leadMap.get(record.leadId),
    }))
  }, [assignmentRecords, leadMap])

  const filteredRecords = useMemo(() => {
    return enrichedRecords.filter(r => {
      if (conflictOnly && !r.hasConflict) return false

      if (channelFilter !== 'all') {
        if (!r.lead || r.lead.channel !== channelFilter) return false
      }

      if (search.trim()) {
        const q = search.trim().toLowerCase()
        const leadMatch = r.lead
          ? r.lead.name.toLowerCase().includes(q) ||
            r.lead.phone.includes(q) ||
            r.lead.project.toLowerCase().includes(q)
          : false
        const assigneeMatch = r.assignedTo.toLowerCase().includes(q) ||
          r.assignedBy.toLowerCase().includes(q)
        if (!leadMatch && !assigneeMatch) return false
      }

      return true
    })
  }, [enrichedRecords, conflictOnly, channelFilter, search])

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE))
  const safeCurrentPage = Math.min(currentPage, totalPages)

  const paginatedRecords = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE
    return filteredRecords.slice(start, start + PAGE_SIZE)
  }, [filteredRecords, safeCurrentPage])

  const handlePageChange = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }

  const handleExport = () => {
    const exportData = filteredRecords
      .filter(r => r.lead)
      .map(r => {
        const lead = r.lead!
        return {
          手机号: lead.phone,
          姓名: lead.name,
          渠道: CHANNEL_LABELS[lead.channel],
          项目: lead.project,
          到院城市: lead.city,
          状态: STATUS_LABELS[lead.status],
          跟进人: lead.followUpPerson,
          备注: lead.notes,
        }
      })

    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.json_to_sheet(exportData)
    XLSX.utils.book_append_sheet(wb, ws, '线索清洗名单')

    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    XLSX.writeFile(wb, `线索清洗名单_${date}.xlsx`)

    addToast('success', `已导出 ${exportData.length} 条记录`)
  }

  const selectCls =
    'border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coral-400 focus:border-coral-400 transition-all duration-150 bg-white'

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-shrink-0 space-y-4 pb-4">
        <div className="flex items-center justify-between animate-fade-in">
          <div>
            <h1 className="text-2xl font-bold text-brand-500">分配记录</h1>
            <p className="text-sm text-gray-400 mt-1">
              共 <span className="font-mono font-semibold text-brand-500">{assignmentRecords.length}</span> 条分配记录
              {conflictOnly && (
                <>
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-red-500">仅显示冲突</span>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <ClipboardList size={16} />
            <span>分配记录管理</span>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3 flex-wrap animate-fade-in" style={{ animationDelay: '80ms' }}>
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="按分配人 / 线索信息搜索"
              value={search}
              onChange={e => { setSearch(e.target.value); setCurrentPage(1) }}
              className="input-field pl-9"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter size={14} className="text-gray-400" />
            <select
              value={channelFilter}
              onChange={e => { setChannelFilter(e.target.value as Channel | 'all'); setCurrentPage(1) }}
              className={selectCls}
            >
              <option value="all">全部渠道</option>
              {Object.entries(CHANNEL_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <span className="text-sm text-gray-500">仅显示冲突记录</span>
            <button
              type="button"
              role="switch"
              aria-checked={conflictOnly}
              onClick={() => { setConflictOnly(prev => !prev); setCurrentPage(1) }}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ${conflictOnly ? 'bg-coral-500' : 'bg-gray-300'}`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ${conflictOnly ? 'translate-x-[18px]' : 'translate-x-[2px]'}`}
              />
            </button>
          </label>

          <button
            onClick={handleExport}
            className="ml-auto flex items-center gap-1.5 px-4 py-2 bg-coral-500 text-white rounded-lg text-sm font-medium hover:bg-coral-600 transition-colors duration-150"
          >
            <Download size={14} />
            导出名单
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        {filteredRecords.length === 0 ? (
          <div className="card p-12 text-center text-gray-400 animate-fade-in flex-1 flex flex-col items-center justify-center">
            <FileText size={40} className="mx-auto mb-3 opacity-30" />
            <p>暂无匹配的分配记录</p>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10">
                  <tr className="text-left text-gray-400 bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 font-medium w-14">序号</th>
                    <th className="px-4 py-3 font-medium">线索手机号</th>
                    <th className="px-4 py-3 font-medium">姓名</th>
                    <th className="px-4 py-3 font-medium">渠道</th>
                    <th className="px-4 py-3 font-medium">项目</th>
                    <th className="px-4 py-3 font-medium">到院城市</th>
                    <th className="px-4 py-3 font-medium">分配给</th>
                    <th className="px-4 py-3 font-medium">分配时间</th>
                    <th className="px-4 py-3 font-medium">分配人</th>
                    <th className="px-4 py-3 font-medium">冲突状态</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRecords.map((record, idx) => {
                    const lead = record.lead
                    const rowIndex = (safeCurrentPage - 1) * PAGE_SIZE + idx + 1

                    return (
                      <tr
                        key={record.id}
                        className={`border-b border-gray-50 transition-colors hover:bg-gray-50/50 ${record.hasConflict ? 'bg-red-50/60' : ''}`}
                      >
                        <td className="px-4 py-3 text-gray-400 font-mono">{rowIndex}</td>
                        <td className="px-4 py-3 font-mono">
                          {lead ? maskPhone(lead.phone) : '-'}
                        </td>
                        <td className="px-4 py-3">
                          {lead ? maskName(lead.name) : '-'}
                        </td>
                        <td className="px-4 py-3">
                          {lead ? CHANNEL_LABELS[lead.channel] : '-'}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {lead?.project || '-'}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {lead?.city || '-'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <User size={13} className="text-gray-400 flex-shrink-0" />
                            <span>{record.assignedTo}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <Calendar size={13} className="text-gray-400 flex-shrink-0" />
                            <span className="font-mono text-gray-500">{record.assignedAt}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{record.assignedBy}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {lead && (
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_BADGE[lead.status] || 'bg-gray-100 text-gray-600'}`}>
                                {STATUS_LABELS[lead.status]}
                              </span>
                            )}
                            {record.hasConflict && (
                              <span className="relative group">
                                <AlertTriangle size={15} className="text-red-500 flex-shrink-0" />
                                <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-gray-800 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20 shadow-lg">
                                  {record.conflictNote}
                                  <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-800" />
                                </span>
                              </span>
                            )}
                            {!record.hasConflict && (
                              <span className="text-xs text-emerald-500">无冲突</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-white">
              <span className="text-sm text-gray-400">
                第 <span className="font-mono font-medium text-gray-600">{safeCurrentPage}</span> / <span className="font-mono">{totalPages}</span> 页
                <span className="mx-2 text-gray-300">|</span>
                共 <span className="font-mono font-medium text-gray-600">{filteredRecords.length}</span> 条
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(safeCurrentPage - 1)}
                  disabled={safeCurrentPage <= 1}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={14} />
                  上一页
                </button>
                <button
                  onClick={() => handlePageChange(safeCurrentPage + 1)}
                  disabled={safeCurrentPage >= totalPages}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  下一页
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
