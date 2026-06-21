import { useMemo } from 'react'
import { useStore } from '@/store'
import { type DailyReport, CHANNEL_LABELS, CHANNEL_CONFIG, type Channel } from '@/types'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import {
  BarChart3,
  Calendar,
  TrendingUp,
  TrendingDown,
  Download,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react'

const STACKED_COLORS = ['#10B981', '#A855F7', '#F87171']

export default function DailyReports() {
  const dailyReports = useStore(s => s.dailyReports)

  const stats = useMemo(() => {
    const totalImported = dailyReports.reduce((s, r) => s + r.totalImported, 0)
    const totalDuplicates = dailyReports.reduce((s, r) => s + r.duplicateCount, 0)
    const totalDedupCompleted = dailyReports.reduce((s, r) => s + r.dedupCompleted, 0)
    const dedupRate = totalImported > 0 ? (totalDedupCompleted / totalImported * 100) : 0
    const duplicateRate = totalImported > 0 ? (totalDuplicates / totalImported * 100) : 0
    return { totalImported, totalDuplicates, dedupRate, duplicateRate }
  }, [dailyReports])

  const trendData = useMemo(() => {
    return dailyReports.map(r => ({
      date: r.reportDate.substring(5),
      totalImported: r.totalImported,
      duplicateCount: r.duplicateCount,
    }))
  }, [dailyReports])

  const stackedData = useMemo(() => {
    return dailyReports.map(r => ({
      date: r.reportDate.substring(5),
      confirmedCount: r.confirmedCount,
      mergedCount: r.mergedCount,
      rejectedCount: r.rejectedCount,
    }))
  }, [dailyReports])

  const latestReport = useMemo(() => {
    return dailyReports.length > 0 ? dailyReports[dailyReports.length - 1] : null
  }, [dailyReports])

  const channelPieData = useMemo(() => {
    if (!latestReport) return []
    return latestReport.channelBreakdown.map(cb => ({
      name: CHANNEL_LABELS[cb.channel],
      value: cb.total,
      color: CHANNEL_CONFIG.find(c => c.id === cb.channel)?.color ?? '#999',
    }))
  }, [latestReport])

  const channelDupRateData = useMemo(() => {
    if (!latestReport) return []
    return latestReport.channelBreakdown.map(cb => ({
      name: CHANNEL_LABELS[cb.channel],
      duplicateRate: cb.total > 0 ? +(cb.duplicate / cb.total * 100).toFixed(1) : 0,
      color: CHANNEL_CONFIG.find(c => c.id === cb.channel)?.color ?? '#999',
    }))
  }, [latestReport])

  const summaryCards = [
    {
      label: '总导入量',
      value: stats.totalImported.toLocaleString(),
      icon: TrendingUp,
      gradient: 'from-brand-500 to-brand-400',
      indicator: <ArrowUpRight size={14} className="text-emerald-300" />,
      indicatorText: `${stats.totalImported.toLocaleString()} 条`,
    },
    {
      label: '总重复数',
      value: stats.totalDuplicates.toLocaleString(),
      icon: TrendingDown,
      gradient: 'from-coral-500 to-coral-400',
      indicator: <ArrowDownRight size={14} className="text-red-300" />,
      indicatorText: `${stats.totalDuplicates.toLocaleString()} 条`,
    },
    {
      label: '判重率',
      value: `${stats.dedupRate.toFixed(1)}%`,
      icon: BarChart3,
      gradient: 'from-emerald-500 to-emerald-400',
      indicator: <BarChart3 size={14} className="text-emerald-300" />,
      indicatorText: '完成率',
    },
    {
      label: '重复率',
      value: `${stats.duplicateRate.toFixed(1)}%`,
      icon: FileText,
      gradient: 'from-amber-500 to-amber-400',
      indicator: <FileText size={14} className="text-amber-200" />,
      indicatorText: '占比',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-brand-500">判重日报</h1>
          <p className="text-sm text-gray-400 mt-1">医美线索判重数据日报概览</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-brand-50 text-brand-600 rounded-lg text-sm font-medium">
          <Calendar size={14} />
          <span>近14天</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {summaryCards.map((card, i) => (
          <div
            key={card.label}
            className={`stat-card bg-gradient-to-br ${card.gradient} animate-fade-in`}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/70">{card.label}</p>
                <p className="font-mono font-bold text-2xl mt-1">{card.value}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <card.icon size={20} />
              </div>
            </div>
            <div className="flex items-center mt-3 text-xs text-white/70 gap-1">
              {card.indicator}
              <span>{card.indicatorText}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card p-5 animate-fade-in" style={{ animationDelay: '300ms' }}>
          <h3 className="text-sm font-semibold text-brand-500 mb-4">每日导入与重复趋势</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <Tooltip />
              <Legend />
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

        <div className="card p-5 animate-fade-in" style={{ animationDelay: '380ms' }}>
          <h3 className="text-sm font-semibold text-brand-500 mb-4">处理结果分布</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stackedData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <Tooltip />
              <Legend />
              <Bar dataKey="confirmedCount" name="已确认" stackId="a" fill={STACKED_COLORS[0]} radius={[0, 0, 0, 0]} />
              <Bar dataKey="mergedCount" name="已合并" stackId="a" fill={STACKED_COLORS[1]} radius={[0, 0, 0, 0]} />
              <Bar dataKey="rejectedCount" name="已驳回" stackId="a" fill={STACKED_COLORS[2]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5 animate-fade-in" style={{ animationDelay: '460ms' }}>
          <h3 className="text-sm font-semibold text-brand-500 mb-4">渠道线索占比</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={channelPieData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={95}
                paddingAngle={3}
                dataKey="value"
                nameKey="name"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {channelPieData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number, name: string) => [`${value} 条`, name]} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5 animate-fade-in" style={{ animationDelay: '540ms' }}>
          <h3 className="text-sm font-semibold text-brand-500 mb-4">渠道重复率对比</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={channelDupRateData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis type="number" tick={{ fontSize: 12 }} stroke="#9CA3AF" unit="%" />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} stroke="#9CA3AF" width={80} />
              <Tooltip formatter={(value: number) => [`${value}%`, '重复率']} />
              <Bar dataKey="duplicateRate" name="重复率" radius={[0, 4, 4, 0]}>
                {channelDupRateData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5 animate-fade-in" style={{ animationDelay: '620ms' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-brand-500">每日明细表</h3>
          <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-brand-500 bg-brand-50 rounded-lg hover:bg-brand-100 transition-colors">
            <Download size={14} />
            导出
          </button>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-400 border-b border-gray-100">
              <th className="pb-3 font-medium">日期</th>
              <th className="pb-3 font-medium text-right">Imported</th>
              <th className="pb-3 font-medium text-right">Dedup Completed</th>
              <th className="pb-3 font-medium text-right">Duplicates</th>
              <th className="pb-3 font-medium text-right">Confirmed</th>
              <th className="pb-3 font-medium text-right">Merged</th>
              <th className="pb-3 font-medium text-right">Rejected</th>
            </tr>
          </thead>
          <tbody>
            {dailyReports.map((r, i) => {
              const isLatest = i === dailyReports.length - 1
              const isEven = i % 2 === 0
              return (
                <tr
                  key={r.id}
                  className={`border-b border-gray-50 last:border-0 ${
                    isLatest ? 'bg-brand-50/60' : isEven ? 'bg-gray-50/40' : ''
                  }`}
                >
                  <td className={`py-3 ${isLatest ? 'font-semibold text-brand-600' : ''}`}>
                    {r.reportDate}
                  </td>
                  <td className="py-3 text-right font-mono">{r.totalImported}</td>
                  <td className="py-3 text-right font-mono">{r.dedupCompleted}</td>
                  <td className="py-3 text-right font-mono text-coral-500">{r.duplicateCount}</td>
                  <td className="py-3 text-right font-mono text-emerald-600">{r.confirmedCount}</td>
                  <td className="py-3 text-right font-mono text-purple-600">{r.mergedCount}</td>
                  <td className="py-3 text-right font-mono text-red-400">{r.rejectedCount}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
