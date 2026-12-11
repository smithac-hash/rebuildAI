import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
}));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.mimetype)) {
      return callback(new Error("Only JPG, PNG and WEBP images are allowed."));
    }
    callback(null, true);
  },
});

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "ReBuild AI assessment API" });
});

app.post("/api/assess", upload.single("image"), async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is missing. Add it to the .env file in the project root.",
      });
    }

    if (!req.file) {
      return res.status(400).json({ error: "Please upload an image." });
    }

    const prompt = `
You are ReBuild AI, an assistant for identifying potentially reusable construction materials.

Inspect the uploaded photograph and return ONLY a valid JSON object with exactly these fields:
{
  "material": "Likely material name, or Uncertain",
  "visibleCondition": "Good, Fair, Poor, or Uncertain",
  "visibleDefects": ["Only defects clearly visible in the photograph"],
  "reuseRecommendation": "A cautious possible reuse suggestion",
  "inspectionRequired": true,
  "summary": "A short plain-language summary for a marketplace user"
}

Rules:
- Identify the likely material only when there is enough visual evidence.
- Assess only visible appearance. Do not infer strength, durability, load-bearing capacity, contamination, or hidden defects.
- Do not say that material is safe or certified for reuse.
- If the image is unclear or the material cannot be identified, say Uncertain.
- Set inspectionRequired to true whenever the material's suitability cannot be established from the image alone. In practice, physical inspection is recommended before purchase or reuse.
- Do not estimate the number of bricks or other objects unless they are clearly countable; this prototype is for image-level identification and visible condition only.
`;

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      contents: [
        {
          inlineData: {
            mimeType: req.file.mimetype,
            data: req.file.buffer.toString("base64"),
          },
        },
        prompt,
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const responseText = response.text?.trim();
    if (!responseText) {
      throw new Error("The AI returned an empty response.");
    }

    const assessment = JSON.parse(responseText);

    return res.json({
      assessment: {
        material: assessment.material || "Uncertain",
        visibleCondition: assessment.visibleCondition || "Uncertain",
        visibleDefects: Array.isArray(assessment.visibleDefects)
          ? assessment.visibleDefects
          : [],
        reuseRecommendation:
          assessment.reuseRecommendation || "Physical inspection recommended.",
        inspectionRequired: assessment.inspectionRequired !== false,
        summary: assessment.summary || "Preliminary visual assessment only.",
      },
    });
  } catch (error) {
    console.error("Assessment error:", error);
    return res.status(500).json({
      error: error.message || "Assessment failed. Please try again.",
    });
  }
});

// Multer and other request errors
app.use((error, _req, res, _next) => {
  console.error("Server error:", error);
  res.status(400).json({
    error: error.message || "Invalid request.",
  });
});

app.listen(PORT, () => {
  console.log(`ReBuild AI backend running at http://localhost:${PORT}`);
});
