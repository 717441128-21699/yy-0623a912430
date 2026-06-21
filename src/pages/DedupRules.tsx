import { useState } from 'react'
import { useStore } from '@/store'
import type { DedupRule, DuplicateType } from '@/types'
import { DUPLICATE_TYPE_LABELS } from '@/types'
import { Shield, ShieldCheck, Phone, GitBranch, UserCheck, ToggleLeft, ToggleRight, Save, Info } from 'lucide-react'

const RULE_THEME: Record<DuplicateType, { icon: React.ReactNode; color: string; borderClass: string; bgLight: string; textClass: string; sliderTrack: string; sliderThumb: string }> = {
  exact: {
    icon: <ShieldCheck size={24} />,
    color: '#FF6B4A',
    borderClass: 'border-t-coral-500',
    bgLight: 'bg-coral-50',
    textClass: 'text-coral-500',
    sliderTrack: 'bg-coral-500',
    sliderThumb: 'border-coral-500',
  },
  phone_similar: {
    icon: <Phone size={24} />,
    color: '#F59E0B',
    borderClass: 'border-t-amber-500',
    bgLight: 'bg-amber-50',
    textClass: 'text-amber-500',
    sliderTrack: 'bg-amber-500',
    sliderThumb: 'border-amber-500',
  },
  cross_channel: {
    icon: <GitBranch size={24} />,
    color: '#1B2A4A',
    borderClass: 'border-t-brand-500',
    bgLight: 'bg-brand-50',
    textClass: 'text-brand-500',
    sliderTrack: 'bg-brand-500',
    sliderThumb: 'border-brand-500',
  },
  returning_customer: {
    icon: <UserCheck size={24} />,
    color: '#10B981',
    borderClass: 'border-t-emerald-500',
    bgLight: 'bg-emerald-50',
    textClass: 'text-emerald-500',
    sliderTrack: 'bg-emerald-500',
    sliderThumb: 'border-emerald-500',
  },
}

interface MaskSetting {
  key: string
  label: string
  description: string
}

const MASK_SETTINGS: MaskSetting[] = [
  { key: 'phone', label: '手机号脱敏', description: '中间4位替换为****' },
  { key: 'wechat', label: '微信号脱敏', description: '仅显示前2位+***' },
  { key: 'name', label: '姓名脱敏', description: '仅显示姓+*' },
  { key: 'virtual', label: '虚拟号段标记', description: '170/171/162/165/167号段特殊标记' },
]

export default function DedupRules() {
  const dedupRules = useStore(s => s.dedupRules)
  const toggleRule = useStore(s => s.toggleRule)
  const updateRule = useStore(s => s.updateRule)
  const addToast = useStore(s => s.addToast)

  const [masks, setMasks] = useState<Record<string, boolean>>({
    phone: true,
    wechat: true,
    name: false,
    virtual: true,
  })

  const toggleMask = (key: string) => {
    setMasks(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSave = () => {
    addToast('success', '规则配置已保存')
  }

  return (
    <div className="space-y-6">
      <div className="animate-fade-in">
        <div className="flex items-center gap-2">
          <Shield size={22} className="text-brand-500" />
          <h1 className="text-2xl font-bold text-brand-500">判重规则配置</h1>
        </div>
        <p className="text-sm text-gray-400 mt-1">配置四类判重规则的启用状态与匹配阈值</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {dedupRules.map((rule, index) => (
          <RuleCard
            key={rule.id}
            rule={rule}
            theme={RULE_THEME[rule.ruleType]}
            delay={index * 80}
            onToggle={() => toggleRule(rule.id)}
            onThresholdChange={(val) => updateRule(rule.id, { threshold: val })}
          />
        ))}
      </div>

      <div className="card p-5 animate-fade-in hover:shadow-md transition-shadow duration-200" style={{ animationDelay: '320ms' }}>
        <div className="flex items-center gap-2 mb-4">
          <Info size={18} className="text-brand-500" />
          <h2 className="text-base font-semibold text-brand-500">脱敏设置</h2>
        </div>
        <div className="space-y-4">
          {MASK_SETTINGS.map((setting) => (
            <div key={setting.key} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <div className="flex items-center gap-3">
                <div>
                  <span className="text-sm font-medium text-brand-500">{setting.label}</span>
                  <p className="text-xs text-gray-400 mt-0.5">{setting.description}</p>
                </div>
              </div>
              <div
                className="cursor-pointer select-none"
                onClick={() => toggleMask(setting.key)}
              >
                {masks[setting.key] ? (
                  <ToggleRight size={32} className="text-coral-500" />
                ) : (
                  <ToggleLeft size={32} className="text-gray-300" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end animate-fade-in" style={{ animationDelay: '400ms' }}>
        <button className="btn-primary flex items-center gap-2" onClick={handleSave}>
          <Save size={16} />
          保存设置
        </button>
      </div>
    </div>
  )
}

function RuleCard({
  rule,
  theme,
  delay,
  onToggle,
  onThresholdChange,
}: {
  rule: DedupRule
  theme: typeof RULE_THEME[DuplicateType]
  delay: number
  onToggle: () => void
  onThresholdChange: (val: number) => void
}) {
  return (
    <div
      className={`card border-t-4 ${theme.borderClass} p-5 animate-fade-in hover:shadow-md transition-shadow duration-200 ${!rule.enabled ? 'opacity-60' : ''}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-10 h-10 rounded-lg ${theme.bgLight} ${theme.textClass} flex items-center justify-center`}>
          {theme.icon}
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-brand-500">{rule.name}</h3>
          <p className="text-xs text-gray-400 mt-0.5">{rule.description}</p>
        </div>
        <div className="cursor-pointer select-none" onClick={onToggle}>
          {rule.enabled ? (
            <ToggleRight size={32} className={theme.textClass} />
          ) : (
            <ToggleLeft size={32} className="text-gray-300" />
          )}
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-gray-500">匹配阈值</span>
          <span className={`text-xs font-mono font-semibold ${theme.textClass}`}>{rule.threshold}</span>
        </div>
        <div className="relative">
          <input
            type="range"
            min={0}
            max={100}
            value={rule.threshold}
            onChange={(e) => onThresholdChange(Number(e.target.value))}
            className="w-full h-2 bg-gray-100 rounded-full appearance-none cursor-pointer
              [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
              [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2
              [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer"
            style={{
              accentColor: theme.color,
            }}
          />
          <div
            className="absolute top-0 left-0 h-2 rounded-full pointer-events-none"
            style={{
              width: `${rule.threshold}%`,
              backgroundColor: theme.color,
              opacity: 0.2,
            }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[10px] text-gray-300">0</span>
          <span className="text-[10px] text-gray-300">100</span>
        </div>
      </div>
    </div>
  )
}
