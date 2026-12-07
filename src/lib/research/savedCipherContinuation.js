import { cipherAnchorNumber, savedMatrixOccurrenceId, savedMatrixWorkspaceHref } from "../elsSavedMatrix.js";
import { NUMBER_PAGE_BASE } from "./numberPageAddress.js";

const recordId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const HEICHAL_REVIEW_HREF = "/heichal";

export function savedCipherAnchors(row) {
  const stored = Array.isArray(row?.anchor_numbers) ? row.anchor_numbers : [];
  return [...new Set([row?.primary_number, ...stored].map(cipherAnchorNumber).filter(Boolean))];
}

export function savedCipherAnchorContext(row, number, { unifiedReview = false, returnDimensions } = {}) {
  if (!recordId.test(row?.id || "") || !savedCipherAnchors(row).includes(number)) return null;
  const id = String(number);
  const sourceRef = `els_records:${row.id}`;
  const sourceHref = savedMatrixWorkspaceHref({ id: row.id }) + (unifiedReview ? "&mode=research&layout=research-flow" : "");
  const selection = { sourceRef, locator: savedMatrixOccurrenceId(row) };
  return {
    subject: { id, type: "number", label: id, href: `${NUMBER_PAGE_BASE}/${id}` },
    selection: { ...selection, entityId: id, entityType: "number" },
    lens: "world",
    returnTo: {
      href: sourceHref, label: "למטריצת המקור", lens: "els",
      ...(unifiedReview && returnDimensions ? { dimensions: returnDimensions } : {}),
      subject: { id: row.id, type: "els", label: row.title || row.search_term, href: sourceHref },
      selection: { ...selection, entityId: row.id, entityType: "els" },
    },
  };
}

export function isSavedCipherAnchorContext(context) {
  const { subject, selection, returnTo } = context || {};
  const id = returnTo?.subject?.id;
  const sourceHref = savedMatrixWorkspaceHref({ id });
  return subject?.type === "number" && cipherAnchorNumber(subject.id) != null
    && selection?.entityId === subject.id && selection.entityType === "number"
    && recordId.test(id || "") && selection.sourceRef === `els_records:${id}`
    && returnTo.selection?.sourceRef === selection.sourceRef
    && [sourceHref, sourceHref + "&mode=research&layout=research-flow"].includes(returnTo.href);
}
