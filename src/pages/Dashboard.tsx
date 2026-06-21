import { useMemo } from 'react'
import { useStore } from '@/store'
import { CHANNEL_CONFIG, CHANNEL_LABELS, type Channel } from '@/types'
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { Upload, CheckCircle, Copy, Clock, TrendingUp, TrendingDown } from 'lucide-react'

export default function Dashboard() {
  const leads = useStore(s => s.leads)
  const dailyReports = useStore(s => s.dailyReports)

  const today = useMemo(() => new Date().toISOString().split('T')[0], [])

  const stats = useMemo(() => {
    const todayLeads = leads.filter(l => l.importDate === today)
    const dedupDone = leads.filter(l => ['confirmed', 'merged', 'rejected'].includes(l.status))
    const suspected = leads.filter(l => l.duplicateLevel !== null)
    const pending = leads.filter(l => l.status === 'pending')

    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = yesterday.toISOString().split('T')[0]
    const yesterdayLeads = leads.filter(l => l.importDate === yesterdayStr)

    const importedToday = todayLeads.length
    const importedYesterday = yesterdayLeads.length
    const importChange = importedYesterday > 0
      ? ((importedToday - importedYesterday) / importedYesterday * 100).toFixed(1)
      : '0.0'

    return {
      importedToday,
      dedupDone: dedupDone.length,
      suspected: suspected.length,
      pending: pending.length,
      importChange,
    }
  }, [leads, today])

  const channelPieData = useMemo(() => {
    return CHANNEL_CONFIG.map(ch => {
      const channelLeads = leads.filter(l => l.channel === ch.id)
      const validLeads = channelLeads.filter(l => l.status !== 'rejected')
      return {
        name: CHANNEL_LABELS[ch.id],
        value: validLeads.length,
        color: ch.color,
      }
    }).filter(d => d.value > 0)
  }, [leads])

  const trendData = useMemo(() => {
    return dailyReports.map(r => ({
      date: r.reportDate.substring(5),
      totalImported: r.totalImported,
      duplicateCount: r.duplicateCount,
    }))
  }, [dailyReports])

  const channelStats = useMemo(() => {
    return CHANNEL_CONFIG.map(ch => {
      const channelLeads = leads.filter(l => l.channel === ch.id)
      const validLeads = channelLeads.filter(l => l.status !== 'rejected')
      const duplicateLeads = channelLeads.filter(l => l.duplicateLevel !== null)
      return {
        id: ch.id,
        name: CHANNEL_LABELS[ch.id],
        icon: ch.channelIcon,
        color: ch.color,
        total: channelLeads.length,
        valid: validLeads.length,
        duplicateRate: channelLeads.length > 0
          ? (duplicateLeads.length / channelLeads.length * 100).toFixed(1)
          : '0.0',
      }
    })
  }, [leads])

  const formattedDate = useMemo(() => {
    const d = new Date()
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
  }, [])

  return (
    <div className="space-y-6">
      <div className="animate-fade-in">
        <h1 className="text-2xl font-bold text-brand-500">数据概览</h1>
        <p className="text-sm text-gray-400 mt-1">{formattedDate}</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div
          className="stat-card bg-gradient-to-br from-brand-500 to-brand-400 animate-fade-in"
          style={{ animationDelay: '0ms' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-white/70">今日导入</p>
              <p className="font-mono font-bold text-2xl mt-1">{stats.importedToday}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
              <Upload size={20} />
            </div>
          </div>
          <div className="flex items-center mt-3 text-xs text-white/70">
            {Number(stats.importChange) >= 0 ? (
              <TrendingUp size={12} className="mr-1 text-emerald-300" />
            ) : (
              <TrendingDown size={12} className="mr-1 text-red-300" />
            )}
            <span className={Number(stats.importChange) >= 0 ? 'text-emerald-300' : 'text-red-300'}>
              {Math.abs(Number(stats.importChange))}%
            </span>
            <span className="ml-1">较昨日</span>
          </div>
        </div>

        <div
          className="stat-card bg-gradient-to-br from-emerald-500 to-emerald-400 animate-fade-in"
          style={{ animationDelay: '80ms' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-white/70">判重完成</p>
              <p className="font-mono font-bold text-2xl mt-1">{stats.dedupDone}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
              <CheckCircle size={20} />
            </div>
          </div>
          <div className="flex items-center mt-3 text-xs text-white/70">
            <TrendingUp size={12} className="mr-1 text-emerald-300" />
            <span className="text-emerald-300">
              {leads.length > 0 ? (stats.dedupDone / leads.length * 100).toFixed(1) : 0}%
            </span>
            <span className="ml-1">完成率</span>
          </div>
        </div>

        <div
          className="stat-card bg-gradient-to-br from-amber-500 to-amber-400 animate-fade-in"
          style={{ animationDelay: '160ms' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-white/70">疑似重复</p>
              <p className="font-mono font-bold text-2xl mt-1">{stats.suspected}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
              <Copy size={20} />
            </div>
          </div>
          <div className="flex items-center mt-3 text-xs text-white/70">
            <TrendingUp size={12} className="mr-1 text-amber-200" />
            <span className="text-amber-200">
              {leads.length > 0 ? (stats.suspected / leads.length * 100).toFixed(1) : 0}%
            </span>
            <span className="ml-1">占比</span>
          </div>
        </div>

        <div
          className="stat-card bg-gradient-to-br from-coral-500 to-coral-400 animate-fade-in"
          style={{ animationDelay: '240ms' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-white/70">待确认</p>
              <p className="font-mono font-bold text-2xl mt-1">{stats.pending}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
              <Clock size={20} />
            </div>
          </div>
          <div className="flex items-center mt-3 text-xs text-white/70">
            <TrendingUp size={12} className="mr-1 text-coral-200" />
            <span className="text-coral-200">
              {leads.length > 0 ? (stats.pending / leads.length * 100).toFixed(1) : 0}%
            </span>
            <span className="ml-1">待处理</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card p-5 animate-fade-in" style={{ animationDelay: '300ms' }}>
          <h3 className="text-sm font-semibold text-brand-500 mb-4">渠道有效线索占比</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={channelPieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={3}
                dataKey="value"
                nameKey="name"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {channelPieData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number, name: string) => [`${value} 条`, name]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5 animate-fade-in" style={{ animationDelay: '380ms' }}>
          <h3 className="text-sm font-semibold text-brand-500 mb-4">近14天判重趋势</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="totalImported"
                name="导入总量"
                stroke="#1B2A4A"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="duplicateCount"
                name="重复数量"
                stroke="#FF6B4A"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5 animate-fade-in" style={{ animationDelay: '460ms' }}>
        <h3 className="text-sm font-semibold text-brand-500 mb-4">渠道线索统计</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-400 border-b border-gray-100">
              <th className="pb-3 font-medium">渠道</th>
              <th className="pb-3 font-medium text-right">总线索</th>
              <th className="pb-3 font-medium text-right">有效线索</th>
              <th className="pb-3 font-medium w-40">重复率</th>
            </tr>
          </thead>
          <tbody>
            {channelStats.map(ch => (
              <tr key={ch.id} className="border-b border-gray-50 last:border-0">
                <td className="py-3 flex items-center gap-2">
                  <span>{ch.icon}</span>
                  <span className="font-medium text-brand-500">{ch.name}</span>
                </td>
                <td className="py-3 text-right font-mono">{ch.total}</td>
                <td className="py-3 text-right font-mono">{ch.valid}</td>
                <td className="py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(Number(ch.duplicateRate), 100)}%`,
                          backgroundColor: ch.color,
                        }}
                      />
                    </div>
                    <span className="font-mono text-xs text-gray-500 w-12 text-right">
                      {ch.duplicateRate}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
