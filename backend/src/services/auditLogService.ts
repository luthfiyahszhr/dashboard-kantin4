import { AppError } from '../errors/AppError.ts';
import { AuditLogRepository } from '../repositories/auditLogRepository.ts';
import type { AuditLogListQuery } from '../validations/auditLogValidation.ts';

export class AuditLogService {
  constructor(private readonly auditLogRepository: AuditLogRepository = new AuditLogRepository()) {}

  async getAll(query: AuditLogListQuery) {
    const { rows, total } = await this.auditLogRepository.findAll(query);
    return {
      items: rows,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  }

  async getById(id: number) {
    const auditLog = await this.auditLogRepository.findById(id);
    if (!auditLog) throw new AppError(404, 'Catatan audit tidak ditemukan');
    return auditLog;
  }
}
