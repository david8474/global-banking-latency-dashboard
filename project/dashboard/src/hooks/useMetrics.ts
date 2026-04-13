import { useState, useEffect, useCallback } from 'react'
import type { Summary, RegionData, AppData, TimeseriesData, ChangeRequest } from '../types/metrics'

const API_BASE = '/api'
const REFRESH_INTERVAL = 15000

async function fetchJSON<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`)
    if (!res.ok) return null
    return res.json() as Promise<T>
  } catch {
    return null
  }
}

function mockTimeseries(): TimeseriesData {
  const now = new Date()
  const buckets = Array.from({ length: 20 }, (_, i) => {
    const t = new Date(now.getTime() - (19 - i) * 60000)
    const spike = i === 14 || i === 8
    return {
      time: t.toISOString().slice(0, 16) + ':00',
      p50: Math.round(72 + Math.random() * 20 + (spike ? 60 : 0)),
      p95: Math.round(138 + Math.random() * 30 + (spike ? 110 : 0)),
      p99: Math.round(210 + Math.random() * 50 + (spike ? 180 : 0)),
      count: 25 + Math.floor(Math.random() * 10),
    }
  })
  return { buckets, timestamp: now.toISOString() }
}

const MOCK_SUMMARY: Summary = {
  count: 840,
  min: 32.4,
  max: 487.2,
  mean: 102.5,
  p50: 78.3,
  p95: 148.7,
  p99: 294.1,
  sla_threshold: 200,
  sla_breach_count: 42,
  sla_breach_pct: 5.0,
  sla_ok: true,
  timestamp: new Date().toISOString(),
}

const MOCK_REGIONS: RegionData = {
  regions: {
    REGION_A: { count: 218, min: 32, max: 320, mean: 88, p50: 72, p95: 140, p99: 260 },
    REGION_B: { count: 201, min: 45, max: 487, mean: 118, p50: 96, p95: 214, p99: 388 },
    REGION_C: { count: 215, min: 38, max: 295, mean: 94, p50: 80, p95: 155, p99: 272 },
    REGION_D: { count: 206, min: 55, max: 340, mean: 110, p50: 89, p95: 162, p99: 310 },
  },
  timestamp: new Date().toISOString(),
}

const MOCK_APPS: AppData = {
  apps: {
    BANK_APP_CORE: { count: 220, min: 38, max: 410, mean: 105, p50: 81, p95: 165, p99: 310 },
    BANK_APP_MOBILE: { count: 198, min: 32, max: 340, mean: 92, p50: 74, p95: 138, p99: 268 },
    BANK_APP_WEB: { count: 210, min: 45, max: 487, mean: 114, p50: 95, p95: 208, p99: 390 },
    BANK_APP_TRADING: { count: 212, min: 52, max: 360, mean: 101, p50: 85, p95: 152, p99: 285 },
  },
  timestamp: new Date().toISOString(),
}

const MOCK_CR: ChangeRequest = {
  request_id: 'CR-20260113-142233',
  type: 'NETWORK_QOS_OPTIMIZATION',
  priority: 'MEDIUM',
  reason: 'P95 latency (214ms) exceeds SLA threshold (200ms) in REGION_B',
  proposed_actions: [
    'Apply enhanced QoS policy to prioritize critical traffic',
    'Review route-maps for optimal path selection',
    'Enable traffic shaping on congested links',
  ],
  approval_required: true,
  created_at: new Date(Date.now() - 7 * 60000).toISOString(),
  created_by: 'airflow-latency-pipeline',
  metrics: { p50: 96, p95: 214, p99: 388, count: 201 },
}

export function useMetrics() {
  const [summary, setSummary] = useState<Summary | null>(MOCK_SUMMARY)
  const [regions, setRegions] = useState<RegionData | null>(MOCK_REGIONS)
  const [apps, setApps] = useState<AppData | null>(MOCK_APPS)
  const [timeseries, setTimeseries] = useState<TimeseriesData | null>(mockTimeseries())
  const [changeRequest, setChangeRequest] = useState<ChangeRequest | null>(MOCK_CR)
  const [loading, setLoading] = useState(false)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)
  const [apiOnline, setApiOnline] = useState(false)

  const refresh = useCallback(async () => {
    const [s, r, a, ts, cr] = await Promise.all([
      fetchJSON<Summary>('/metrics/summary'),
      fetchJSON<RegionData>('/metrics/by-region'),
      fetchJSON<AppData>('/metrics/by-app'),
      fetchJSON<TimeseriesData>('/metrics/timeseries'),
      fetchJSON<ChangeRequest>('/change-requests/latest'),
    ])

    const online = s !== null
    setApiOnline(online)

    setSummary(s ?? MOCK_SUMMARY)
    setRegions(r ?? MOCK_REGIONS)
    setApps(a ?? MOCK_APPS)
    setTimeseries(ts ?? mockTimeseries())
    setChangeRequest(cr ?? MOCK_CR)
    setLastRefresh(new Date())
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
    const interval = setInterval(refresh, REFRESH_INTERVAL)
    return () => clearInterval(interval)
  }, [refresh])

  return { summary, regions, apps, timeseries, changeRequest, loading, lastRefresh, apiOnline, refresh }
}
