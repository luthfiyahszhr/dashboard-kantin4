import { and, count, desc, eq, gte, lte, type SQL } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import { auditLogs, users } from '../db/schema.ts';

export interface AuthAuditMetadata {
  role: string;
  ip_address: string;
  user_agent: string;
  result: 'success';
}

export interface CreateAuditLogInput {
  userId: number;
  action: 'LOGIN' | 'LOGOUT';
  targetTable: 'USERS';
  targetId: number;
  metadata: AuthAuditMetadata;
}

export interface AuditLogQuery {
  page: number;
  pageSize: number;
  action?: string;
  targetTable?: string;
  targetId?: number;
  userId?: number;
  from?: string;
  to?: string;
}

export class AuditLogRepository {
  async create(input: CreateAuditLogInput): Promise<void> {
    const db = await getDb();
    await db.insert(auditLogs).values({
      userId: input.userId,
      action: input.action,
      targetTable: input.targetTable,
      targetId: input.targetId,
      metadata: JSON.stringify(input.metadata),
    });
  }

  async findAll(query: AuditLogQuery) {
    const db = await getDb();
    const conditions: SQL[] = [];

    if (query.action !== undefined) conditions.push(eq(auditLogs.action, query.action));
    if (query.targetTable !== undefined) conditions.push(eq(auditLogs.targetTable, query.targetTable));
    if (query.targetId !== undefined) conditions.push(eq(auditLogs.targetId, query.targetId));
    if (query.userId !== undefined) conditions.push(eq(auditLogs.userId, query.userId));
    if (query.from !== undefined) {
      conditions.push(gte(auditLogs.createdAt, new Date(`${query.from}T00:00:00.000Z`)));
    }
    if (query.to !== undefined) {
      conditions.push(lte(auditLogs.createdAt, new Date(`${query.to}T23:59:59.000Z`)));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (query.page - 1) * query.pageSize;
    const [rows, totals] = await Promise.all([
      db
        .select({
          id: auditLogs.id,
          userId: auditLogs.userId,
          userName: users.name,
          userEmail: users.email,
          action: auditLogs.action,
          targetTable: auditLogs.targetTable,
          targetId: auditLogs.targetId,
          metadata: auditLogs.metadata,
          createdAt: auditLogs.createdAt,
        })
        .from(auditLogs)
        .innerJoin(users, eq(users.id, auditLogs.userId))
        .where(where)
        .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
        .offset(offset)
        .fetch(query.pageSize),
      db
        .select({ total: count() })
        .from(auditLogs)
        .where(where),
    ]);

    return {
      rows: rows.map(mapAuditLog),
      total: Number(totals[0]?.total ?? 0),
    };
  }

  async findById(id: number) {
    const db = await getDb();
    const rows = await db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        userName: users.name,
        userEmail: users.email,
        action: auditLogs.action,
        targetTable: auditLogs.targetTable,
        targetId: auditLogs.targetId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .innerJoin(users, eq(users.id, auditLogs.userId))
      .where(eq(auditLogs.id, id));

    return rows[0] ? mapAuditLog(rows[0]) : undefined;
  }
}

function mapAuditLog<T extends { metadata: string | null }>(row: T) {
  let metadata: unknown = {};
  if (row.metadata) {
    try {
      const parsed: unknown = JSON.parse(row.metadata);
      metadata = isRecord(parsed) ? parsed : { value: parsed };
    } catch {
      metadata = { raw: row.metadata };
    }
  }

  return { ...row, metadata };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
