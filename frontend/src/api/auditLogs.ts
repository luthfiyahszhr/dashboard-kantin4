import { apiClient } from './client'
import type { ApiEnvelope } from '../types/api'

export interface AuditLog {
  id: number
  userId: number
  userName: string
  userEmail: string
  action: string
  targetTable: string
  targetId: number
  metadata: Record<string, unknown>
  createdAt: string
}

export interface AuditLogFilters {
  page: number
  pageSize: number
  targetId?: number
  userId?: number
}

export interface AuditLogList {
  items: AuditLog[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export async function getAuditLogs(filters: AuditLogFilters): Promise<AuditLogList> {
  const response = await apiClient.get<ApiEnvelope<AuditLogList>>('/audit-logs', { params: filters })
  return response.data.data
}

export async function getAuditLog(id: number): Promise<AuditLog> {
  const response = await apiClient.get<ApiEnvelope<AuditLog>>(`/audit-logs/${id}`)
  return response.data.data
}
