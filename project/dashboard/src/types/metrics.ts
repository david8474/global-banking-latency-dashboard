export interface Summary {
  count: number
  min: number
  max: number
  mean: number
  p50: number
  p95: number
  p99: number
  sla_threshold: number
  sla_breach_count: number
  sla_breach_pct: number
  sla_ok: boolean
  timestamp: string
}

export interface RegionStats {
  count: number
  min: number
  max: number
  mean: number
  p50: number
  p95: number
  p99: number
}

export interface RegionData {
  regions: Record<string, RegionStats>
  timestamp: string
}

export interface AppData {
  apps: Record<string, RegionStats>
  timestamp: string
}

export interface TimeseriesBucket {
  time: string
  p50: number
  p95: number
  p99: number
  count: number
}

export interface TimeseriesData {
  buckets: TimeseriesBucket[]
  timestamp: string
}

export interface ChangeRequest {
  request_id: string
  type: string
  priority: string
  reason: string
  proposed_actions: string[]
  approval_required: boolean
  created_at: string
  created_by: string
  metrics: {
    p50: number
    p95: number
    p99: number
    count: number
  }
}
