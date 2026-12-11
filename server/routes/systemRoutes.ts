import { Router, Request, Response } from "express";
import { authMiddleware } from "../middleware/authMiddleware";
import { validateAndUploadAttachment } from "../services/storageService";
import { GoogleGenAI } from "@google/genai";

const router = Router();

router.post("/chat", authMiddleware as any, async (req: Request, res: Response): Promise<void> => {
  const { message } = req.body;
  if (!message) {
    res.status(400).json({ error: "Empty chat message." });
    return;
  }

  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY") {
      res.json({ reply: `Hello! I received your message: "${message}". I'm completely ready to help you coordinate, track or sync community indicators on VitaData!` });
      return;
    }

    const ai = new GoogleGenAI({ apiKey: key });
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are VitaBot, a welcoming, supportive, and friendly early-warning response digital assistant for VitaData, a socio-economic monitoring platform based in Kano, Nigeria.
Respond to the following user inquiry in an extremely friendly, willing-to-help, professional tone. Keep it concise (2-4 sentences max):
"${message}"`
    });

    res.json({ reply: response.text || "Hello! I am standing by to help with any socio-economic parameters." });
  } catch (error) {
    console.error("[VitaBot Server Exception]:", error);
    res.json({ reply: `Greetings! I'm VitaBot, and I am here to help you manage field surveys, analyze deprivation ratings, or resolve early-warning buffers.` });
  }
});

router.post("/upload", authMiddleware as any, async (req: Request, res: Response): Promise<void> => {
  const { reportId, fileName, mimeType, fileSizeBytes, base64Content } = req.body;

  if (!reportId || !fileName || !mimeType || !fileSizeBytes || !base64Content) {
    res.status(400).json({ error: "Missing required attachment upload metadata parameters." });
    return;
  }

  try {
    const attachmentObj = await validateAndUploadAttachment(
      reportId,
      fileName,
      mimeType,
      fileSizeBytes,
      base64Content
    );

    res.status(201).json({
      message: "Attachment submitted and validated successfully.",
      attachment: attachmentObj
    });
  } catch (error) {
    console.error("[System Routes upload error]:", error);
    res.status(400).json({ error: error instanceof Error ? error.message : "Failed to parse file attachment." });
  }
});

export default router;
