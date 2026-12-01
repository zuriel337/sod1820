import { previewRazielHandler } from "../../preview-deploy/api/preview-raziel.js";
import { ELS_MATRIX_READING_ACK_UPPER_BOUND_USD, ELS_MATRIX_READING_START, normalizeElsMatrixReadingAction } from "../../supabase/functions/_shared/elsMatrixReadingAction.js";
import { normalizeElsRazielMatrixContext } from "../../src/lib/research/elsRazielMatrixContext.js";
import { verifyReadingAdmin } from "../admin-request.js";
import { protectedElsWorkspaceReview } from "../authorization.js";

export function isPreviewMatrixReading(body) {
  const action = normalizeElsMatrixReadingAction(body.els_matrix_reading_action);
  const matrix = normalizeElsRazielMatrixContext(body.els_matrix_context);
  if (!action || matrix?.axis?.scope !== "torah" || body.companion_action != null || body.els_planning_action != null || body.facts) return false;
  if (action.op !== "start" && action.op !== "preview") return true;
  return action.window?.rows === ELS_MATRIX_READING_START.rows && action.window.cols === ELS_MATRIX_READING_START.cols
    && Number.isInteger(action.cap) && action.cap <= 25
    && (action.op !== "start" || action.request_id && action.ack_upper_bound_usd <= ELS_MATRIX_READING_ACK_UPPER_BOUND_USD);
}

export default previewRazielHandler({
  admit: req => protectedElsWorkspaceReview(req.headers?.origin),
  verifyAdmin: verifyReadingAdmin,
  acceptBody: isPreviewMatrixReading,
});
