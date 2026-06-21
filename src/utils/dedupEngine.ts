import type { Lead, DuplicateLevel } from '@/types'

export function maskPhone(phone: string): string {
  if (phone.length >= 11) {
    return phone.substring(0, 3) + '****' + phone.substring(7)
  }
  return phone
}

export function maskWechat(wechat: string): string {
  if (wechat.length > 2) {
    return wechat.substring(0, 2) + '***'
  }
  return wechat
}

export function maskName(name: string): string {
  if (name.length > 1) {
    return name.substring(0, 1) + '*'
  }
  return name
}

export function isVirtualNumber(phone: string): boolean {
  const virtualPrefixes = ['170', '171', '162', '165', '167']
  return virtualPrefixes.some(p => phone.startsWith(p))
}

export function getDuplicateLevel(score: number): DuplicateLevel {
  if (score >= 90) return 'high'
  if (score >= 70) return 'medium'
  return 'low'
}

export function editDistance(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
      }
    }
  }
  return dp[m][n]
}

export function runDedup(leads: Lead[]): Lead[] {
  return leads.map(lead => {
    let maxScore = 0
    for (const other of leads) {
      if (other.id === lead.id) continue

      if (lead.phone === other.phone && lead.name === other.name) {
        maxScore = Math.max(maxScore, 100)
      } else if (lead.phone === other.phone) {
        maxScore = Math.max(maxScore, lead.channel !== other.channel ? 85 : 80)
      } else if (lead.phone.substring(0, 7) === other.phone.substring(0, 7) && lead.city === other.city) {
        maxScore = Math.max(maxScore, 82)
      } else if (editDistance(lead.phone, other.phone) <= 1 && lead.city === other.city) {
        maxScore = Math.max(maxScore, 78)
      } else if (lead.wechat && lead.wechat === other.wechat && lead.wechat.length > 3) {
        maxScore = Math.max(maxScore, 75)
      }
    }

    return {
      ...lead,
      duplicateScore: maxScore,
      duplicateLevel: maxScore > 0 ? getDuplicateLevel(maxScore) : null,
      status: maxScore > 0 ? 'pending' as const : lead.status,
    }
  })
}
