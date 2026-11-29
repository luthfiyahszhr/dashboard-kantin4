import type { Response } from 'express';
import { AuditLogService } from '../services/auditLogService.ts';
import type {
  AuditLogIdParams,
  AuditLogListQuery,
} from '../validations/auditLogValidation.ts';

export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService = new AuditLogService()) {}

  getAuditLogs = async (res: Response, query: AuditLogListQuery): Promise<Response> => {
    const data = await this.auditLogService.getAll(query);
    return res.status(200).json({ status: 'success', data });
  };

  getAuditLogById = async (res: Response, params: AuditLogIdParams): Promise<Response> => {
    const data = await this.auditLogService.getById(params.id);
    return res.status(200).json({ status: 'success', data });
  };
}
