import { Router } from 'express';
import { AuditLogController } from '../controllers/auditLogController.ts';
import { authenticate, requireRole } from '../middlewares/authenticate.ts';
import { validateRequest } from '../middlewares/validateRequest.ts';
import {
  auditLogIdParamsSchema,
  auditLogListQuerySchema,
  type AuditLogIdParams,
  type AuditLogListQuery,
} from '../validations/auditLogValidation.ts';

const auditLogRouter = Router();
const auditLogController = new AuditLogController();

auditLogRouter.use(authenticate(), requireRole('admin'));

auditLogRouter.get('/', validateRequest(auditLogListQuerySchema, 'query'), (_req, res) => {
  // #swagger.tags = ['Audit Logs']
  // #swagger.summary = 'Melihat daftar audit log (admin)'
  // #swagger.security = [{ "BearerAuth": [] }]
  // #swagger.responses[200] = { description: 'Daftar audit log dengan pagination' }
  // #swagger.responses[400] = { description: 'Parameter query tidak valid' }
  // #swagger.responses[401] = { description: 'Token tidak ada atau tidak valid' }
  // #swagger.responses[403] = { description: 'Role bukan admin' }
  return auditLogController.getAuditLogs(
    res,
    res.locals.validatedQuery as AuditLogListQuery,
  );
});

auditLogRouter.get(
  '/:id',
  validateRequest(auditLogIdParamsSchema, 'params'),
  (_req, res) => {
    // #swagger.tags = ['Audit Logs']
    // #swagger.summary = 'Melihat detail audit log (admin)'
    // #swagger.security = [{ "BearerAuth": [] }]
    // #swagger.responses[200] = { description: 'Detail audit log' }
    // #swagger.responses[404] = { description: 'Catatan audit tidak ditemukan' }
    return auditLogController.getAuditLogById(
      res,
      res.locals.validatedParams as AuditLogIdParams,
    );
  },
);

export { auditLogRouter };
