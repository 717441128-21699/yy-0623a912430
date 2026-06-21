import { useMemo } from 'react'
import { useStore } from '@/store'
import { CHANNEL_CONFIG, CHANNEL_LABELS, DUPLICATE_TYPE_LABELS, type Channel, type DuplicateType } from '@/types'
import { maskPhone, maskName } from '@/utils/dedupEngine'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { GitBranch, AlertTriangle, Eye, Phone, Users, MapPin, TrendingUp } from 'lucide-react'

const DUPLICATE_TYPES: DuplicateType[] = ['exact', 'phone_similar', 'cross_channel', 'returning_customer']

export default function Attribution() {
  const leads = useStore(s => s.leads)
  const duplicateGroups = useStore(s => s.duplicateGroups)

  const channelStats = useMemo(() => {
    return CHANNEL_CONFIG.map(ch => {
      const channelLeads = leads.filter(l => l.channel === ch.id)
      const validLeads = channelLeads.filter(l => l.status !== 'rejected')
      const duplicateLeads = channelLeads.filter(l => l.duplicateLevel !== null)
      return {
        id: ch.id,
        name: ch.channelName,
        icon: ch.channelIcon,
        color: ch.color,
        total: channelLeads.length,
        valid: validLeads.length,
        duplicateCount: duplicateLeads.length,
        duplicateRate: channelLeads.length > 0
          ? (duplicateLeads.length / channelLeads.length * 100).toFixed(1)
          : '0.0',
      }
    })
  }, [leads])

  const pieData = useMemo(() => {
    return CHANNEL_CONFIG.map(ch => {
      const validLeads = leads.filter(l => l.channel === ch.id && l.status !== 'rejected')
      return {
        name: CHANNEL_LABELS[ch.id],
        value: validLeads.length,
        color: ch.color,
      }
    }).filter(d => d.value > 0)
  }, [leads])

  const barData = useMemo(() => {
    return DUPLICATE_TYPES.map(dt => {
      const row: Record<string, string | number> = { name: DUPLICATE_TYPE_LABELS[dt] }
      CHANNEL_CONFIG.forEach(ch => {
        const groupIds = duplicateGroups
          .filter(g => g.groupType === dt)
          .map(g => g.id)
        const count = leads.filter(l => l.channel === ch.id && l.duplicateLevel !== null).length
        const relevantGroups = duplicateGroups.filter(g => g.groupType === dt)
        const leadCount = relevantGroups.reduce((acc, g) => {
          const groupLeads = g.leadIds.map(id => leads.find(l => l.id === id)).filter(Boolean)
          return acc + groupLeads.filter(l => l!.channel === ch.id).length
        }, 0)
        row[ch.id] = leadCount
      })
      return row
    })
  }, [leads, duplicateGroups])

  const crossChannelGroups = useMemo(() => {
    return duplicateGroups.filter(g => g.groupType === 'cross_channel').map(g => {
      const groupLeads = g.leadIds
        .map(id => leads.find(l => l.id === id))
        .filter(Boolean) as typeof leads
      const channels = [...new Set(groupLeads.map(l => l.channel))]
      const primary = groupLeads[0]
      const sortedByDate = [...groupLeads].sort((a, b) =>
        new Date(a.importDate).getTime() - new Date(b.importDate).getTime()
      )
      return {
        id: g.id,
        name: primary ? maskName(primary.name) : '-',
        phone: primary ? maskPhone(primary.phone) : '-',
        channels,
        firstDate: sortedByDate[0]?.importDate ?? '-',
        latestDate: sortedByDate[sortedByDate.length - 1]?.importDate ?? '-',
        project: primary?.project ?? '-',
      }
    })
  }, [leads, duplicateGroups])

  const highRiskAlerts = useMemo(() => {
    return duplicateGroups
      .filter(g => g.confidence >= 80 && g.status === 'pending')
      .map(g => {
        const groupLeads = g.leadIds
          .map(id => leads.find(l => l.id === id))
          .filter(Boolean) as typeof leads
        const primary = groupLeads[0]
        const channels = [...new Set(groupLeads.map(l => l.channel))]
        return {
          id: g.id,
          name: primary ? maskName(primary.name) : '-',
          phone: primary ? maskPhone(primary.phone) : '-',
          channels,
          confidence: g.confidence,
          project: primary?.project ?? '-',
        }
      })
  }, [leads, duplicateGroups])

  return (
    <div className="space-y-6">
      <div className="animate-fade-in">
        <h1 className="text-2xl font-bold text-brand-500 flex items-center gap-2">
          <GitBranch size={24} />
          渠道归因看板
        </h1>
        <p className="text-sm text-gray-400 mt-1">多渠道线索归因分析与交叉重复识别</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {channelStats.map((ch, idx) => (
          <div
            key={ch.id}
            className="card p-4 animate-fade-in"
            style={{ animationDelay: `${idx * 80}ms` }}
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">{ch.icon}</span>
              <span className="font-semibold text-brand-500">{ch.name}</span>
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">总线索</span>
                <span className="font-mono font-semibold">{ch.total}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">有效线索</span>
                <span className="font-mono font-semibold text-emerald-600">{ch.valid}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">重复率</span>
                <span className="font-mono font-semibold text-amber-600">{ch.duplicateRate}%</span>
              </div>
            </div>
            <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden flex">
              <div
                className="h-full rounded-l-full transition-all duration-500"
                style={{
                  width: `${ch.total > 0 ? (ch.valid / ch.total * 100) : 0}%`,
                  backgroundColor: ch.color,
                }}
              />
              <div
                className="h-full transition-all duration-500 bg-amber-400"
                style={{
                  width: `${ch.total > 0 ? (ch.duplicateCount / ch.total * 100) : 0}%`,
                }}
              />
            </div>
            <div className="flex justify-between mt-1 text-xs text-gray-400">
              <span>有效</span>
              <span>重复</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card p-5 animate-fade-in" style={{ animationDelay: '320ms' }}>
          <h3 className="text-sm font-semibold text-brand-500 mb-4">渠道有效线索占比</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={3}
                dataKey="value"
                nameKey="name"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {pieData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number, name: string) => [`${value} 条`, name]} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5 animate-fade-in" style={{ animationDelay: '400ms' }}>
          <h3 className="text-sm font-semibold text-brand-500 mb-4">各渠道重复类型分布</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={barData}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
              <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <Tooltip />
              <Legend />
              {CHANNEL_CONFIG.map(ch => (
                <Bar
                  key={ch.id}
                  dataKey={ch.id}
                  name={CHANNEL_LABELS[ch.id]}
                  fill={ch.color}
                  radius={[2, 2, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5 animate-fade-in" style={{ animationDelay: '480ms' }}>
        <h3 className="text-sm font-semibold text-brand-500 mb-4 flex items-center gap-2">
          <Users size={16} />
          跨渠道归因明细
        </h3>
        {crossChannelGroups.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-gray-100">
                  <th className="pb-3 font-medium">姓名</th>
                  <th className="pb-3 font-medium">手机号</th>
                  <th className="pb-3 font-medium">渠道1</th>
                  <th className="pb-3 font-medium">渠道2</th>
                  <th className="pb-3 font-medium">首次来源日期</th>
                  <th className="pb-3 font-medium">最近来源日期</th>
                  <th className="pb-3 font-medium">项目</th>
                </tr>
              </thead>
              <tbody>
                {crossChannelGroups.map(g => (
                  <tr key={g.id} className="border-b border-gray-50 last:border-0">
                    <td className="py-3 font-mono">{g.name}</td>
                    <td className="py-3 font-mono">{g.phone}</td>
                    <td className="py-3">
                      <span className="inline-flex items-center gap-1">
                        {CHANNEL_CONFIG.find(c => c.id === g.channels[0])?.channelIcon}
                        {CHANNEL_LABELS[g.channels[0]]}
                      </span>
                    </td>
                    <td className="py-3">
                      {g.channels[1] ? (
                        <span className="inline-flex items-center gap-1">
                          {CHANNEL_CONFIG.find(c => c.id === g.channels[1])?.channelIcon}
                          {CHANNEL_LABELS[g.channels[1]]}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="py-3 font-mono text-gray-500">{g.firstDate}</td>
                    <td className="py-3 font-mono text-gray-500">{g.latestDate}</td>
                    <td className="py-3">{g.project}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400">
            <MapPin size={32} className="mx-auto mb-2 opacity-40" />
            <p>暂无跨渠道归因数据</p>
          </div>
        )}
      </div>

      <div className="animate-fade-in" style={{ animationDelay: '560ms' }}>
        <h1 className="text-2xl font-bold text-amber-600 flex items-center gap-2 mb-4">
          <AlertTriangle size={24} />
          到院前重复预警
        </h1>

        {highRiskAlerts.length > 0 ? (
          <div className="space-y-3">
            {highRiskAlerts.map(alert => (
              <div
                key={alert.id}
                className="card p-4 border-l-4"
                style={{
                  borderLeftColor: alert.confidence >= 90 ? '#EF4444' : '#F59E0B',
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <AlertTriangle
                      size={20}
                      className={alert.confidence >= 90 ? 'text-red-500' : 'text-amber-500'}
                    />
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-brand-500">{alert.name}</span>
                        <span className="font-mono text-sm text-gray-400">{alert.phone}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                        <Phone size={12} />
                        <span>
                          {alert.channels.map(ch => CHANNEL_LABELS[ch]).join('、')}
                        </span>
                        <span className="mx-1">·</span>
                        <span>项目: {alert.project}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-xs text-gray-400">置信度</span>
                      <p
                        className={`font-mono font-bold text-lg ${
                          alert.confidence >= 90 ? 'text-red-500' : 'text-amber-500'
                        }`}
                      >
                        {alert.confidence}%
                      </p>
                    </div>
                    <button className="flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg bg-brand-500 text-white hover:bg-brand-600 transition-colors">
                      <Eye size={14} />
                      查看详情
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-3">
              <TrendingUp size={24} className="text-emerald-500" />
            </div>
            <p className="text-emerald-600 font-medium">暂无高风险重复预警</p>
            <p className="text-sm text-gray-400 mt-1">当前所有高置信度重复已处理完毕</p>
          </div>
        )}
      </div>
    </div>
  )
}
