import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { useStore } from '@/store'

const TOAST_CONFIG = {
  success: {
    icon: CheckCircle,
    bg: 'bg-green-50',
    border: 'border-green-200',
    text: 'text-green-800',
    iconColor: 'text-green-500',
  },
  error: {
    icon: XCircle,
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-800',
    iconColor: 'text-red-500',
  },
  warning: {
    icon: AlertTriangle,
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-800',
    iconColor: 'text-amber-500',
  },
  info: {
    icon: Info,
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-800',
    iconColor: 'text-blue-500',
  },
} as const

type ToastType = keyof typeof TOAST_CONFIG

export default function Toast() {
  const { toasts, removeToast } = useStore()

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      {toasts.map((toast) => {
        const config = TOAST_CONFIG[toast.type as ToastType]
        const Icon = config.icon

        return (
          <div
            key={toast.id}
            className={`animate-slide-in-right flex items-center gap-3 rounded-lg border px-4 py-3 shadow-lg min-w-[280px] max-w-[400px] ${config.bg} ${config.border}`}
          >
            <Icon size={18} className={`flex-shrink-0 ${config.iconColor}`} />
            <span className={`flex-1 text-sm font-medium ${config.text}`}>
              {toast.message}
            </span>
            <button
              onClick={() => removeToast(toast.id)}
              className={`flex-shrink-0 rounded p-0.5 hover:bg-black/5 transition-colors ${config.text}`}
            >
              <X size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
