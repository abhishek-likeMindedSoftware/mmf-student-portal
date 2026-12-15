import type { DocumentRequestDto, DocumentsDto, StudentDocumentDto } from '@shared';
import { mutate } from '../db';
import type { MockDb } from '../db.types';
import { documentDto } from '../mappers';
import { newId, nowIso } from '../ids';
import { samplePdf } from '../rules/files';
import { regenerateTasks } from '../rules/tasks';
import { fail, DELETE, GET, POST } from './kit';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = ['pdf', 'jpg', 'jpeg', 'png'];

/** The first bytes of a PDF, PNG or JPEG. A renamed file fails this check (DOC_SIGNATURE_MISMATCH). */
async function signatureMatches(file: File, ext: string): Promise<boolean> {
  const b = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (ext === 'pdf') return b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;
  if (ext === 'png') return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
}

function buildDocuments(db: MockDb, studentId: string): DocumentsDto {
  const docs = db.documents.filter(d => d.studentId === studentId && !d.removed);
  const dto = (x: (typeof docs)[number]): StudentDocumentDto => documentDto(x, db);
  const requested: DocumentRequestDto[] = db.documentRequests.filter(r => r.studentId === studentId).map(r => ({
    id: r.id, requestedBy: r.requestedBy, title: r.title, instructions: r.instructions, dueDate: r.dueDate, status: r.status, returnReason: r.returnReason,
    uploads: docs.filter(d => d.requestId === r.id).map(dto),
  }));
  return {
    fromDhe: docs.filter(d => d.category === 'OfferLetter' || d.category === 'ClaimReceipt').map(dto), requested,
    uploads: docs.filter(d => d.source === 'Student' && !d.requestId).map(dto), rules: { maxMegabytes: 10, allowedTypes: ALLOWED },
  };
}

export const documentHandlers = [
  GET('/portal/documents', ctx => buildDocuments(ctx.db, ctx.student().id)),

  POST('/portal/documents', async ctx => {
    const s = ctx.student(); const form = await ctx.form();
    const file = form.get('file'); const requestId = (form.get('requestId') as string | null) || null;
    if (!(file instanceof File)) return fail(400, 'VALIDATION_FAILED');
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED.includes(ext)) return fail(400, 'DOC_TYPE_NOT_ALLOWED');
    if (file.size > MAX_BYTES) return fail(400, 'DOC_TOO_LARGE');
    if (!(await signatureMatches(file, ext))) return fail(400, 'DOC_SIGNATURE_MISMATCH');
    return mutate(d => {
      const req = requestId ? d.documentRequests.find(r => r.id === requestId && r.studentId === s.id) ?? fail(404, 'NOT_FOUND') : null;
      if (req?.status === 'Accepted') return fail(400, 'DOC_LOCKED');
      const doc = { id: newId(), studentId: s.id, category: req ? 'Requested' as const : 'Other' as const, fileName: file.name, contentType: file.type || 'application/octet-stream', sizeBytes: file.size, uploadedAt: nowIso(), source: 'Student' as const, requestId: req?.id ?? null, removed: false };
      d.documents.push(doc);
      if (req) { req.status = 'Uploaded'; req.returnReason = null; }
      d.events.push({ id: newId(), studentId: s.id, eventType: 'DocumentUploaded', summary: `You uploaded ${file.name}.`, actorType: 'Student', occurredAt: nowIso() });
      regenerateTasks(d, d.students.find(x => x.id === s.id)!);
      return documentDto(doc, d);
    });
  }),

  DELETE('/portal/documents/:id', ctx => {
    const s = ctx.student();
    mutate(d => {
      const doc = d.documents.find(x => x.id === ctx.param('id') && x.studentId === s.id && !x.removed) ?? fail(404, 'NOT_FOUND');
      const req = doc.requestId ? d.documentRequests.find(r => r.id === doc.requestId) : null;
      if (doc.source !== 'Student' || req?.status === 'Accepted') return fail(403, 'DOC_LOCKED');
      doc.removed = true;
      if (req && req.status === 'Uploaded' && !d.documents.some(x => x.requestId === req.id && !x.removed)) req.status = 'Requested';
    });
    return {};
  }),

  GET('/portal/documents/:id/file', ctx => {
    const doc = ctx.db.documents.find(x => x.id === ctx.param('id') && x.studentId === ctx.student().id && !x.removed) ?? fail(404, 'NOT_FOUND');
    return samplePdf(doc.fileName);
  }),
];
