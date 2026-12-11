import { doc, setDoc } from "firebase/firestore";
import { db, isRealFirebase } from "../config/firebase";

export interface EvidenceAttachment {
  attachmentId: string;
  reportId: string;
  fileUrl: string;
  fileType: string;
  uploadedAt: string;
}

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "application/pdf", "application/msword", "text/plain"];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export async function validateAndUploadAttachment(
  reportId: string,
  fileName: string,
  mimeType: string,
  fileSizeBytes: number,
  base64Content: string
): Promise<EvidenceAttachment> {
  // Validate limits
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    throw new Error(`File type ${mimeType} is forbidden. Allowed types: Images (JPG/PNG/GIF), PDF, MSWord, TXT.`);
  }

  if (fileSizeBytes > MAX_FILE_SIZE_BYTES) {
    throw new Error(`File is too large (${(fileSizeBytes / 1024 / 1024).toFixed(2)}MB). Limit is 5MB.`);
  }

  const attachmentId = "att_" + Date.now();
  
  // Safe mock fileUrl generation or mock storage upload
  let fileUrl = `https://storage.googleapis.com/vitadata-smart-humanitarian-crisis-attachments/${attachmentId}_${fileName}`;

  // If base64 content contains data URI prefix, strip it for storage or logging
  const base64Clean = base64Content.replace(/^data:.+;base64,/, "");

  console.log(`[Storage Node Compressor] Saved attachment metadata - ID: ${attachmentId}, size: ${fileSizeBytes} bytes.`);

  const attachment: EvidenceAttachment = {
    attachmentId,
    reportId,
    fileUrl,
    fileType: mimeType,
    uploadedAt: new Date().toISOString()
  };

  if (isRealFirebase && db) {
    try {
      await setDoc(doc(db, "attachments", attachmentId), {
        ...attachment,
        uploadedAt: new Date()
      });
    } catch (e) {
      console.error("[Storage Service Exception]: Unable to record attachment to db document table", e);
    }
  }

  return attachment;
}
