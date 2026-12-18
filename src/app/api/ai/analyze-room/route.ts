import { NextResponse } from "next/server";
import { z } from "zod";

import { rateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, jsonError, requestIdentity } from "@/lib/security";

const analyzeSchema = z.object({
  imageDataUrl: z.string().min(32).max(8_000_000),
  wallpaperName: z.string().min(1).max(140),
  wallpaperCategory: z.string().min(1).max(80),
  wallpaperPrice: z.number().int().positive(),
  metrics: z.object({
    avgBrightness: z.number().min(0).max(255),
    warmthScore: z.number().min(-100).max(100),
    contrastScore: z.number().min(0).max(100),
    estimatedWallCoveragePct: z.number().min(5).max(95)
  })
});

type GeminiWallResponse = {
  wallBounds?: { topY: number; bottomY: number; leftX: number; rightX: number };
  roomType?: string;
  lightingSummary?: string;
  designAdvice?: string;
  recommendedWidthFt?: number;
  recommendedHeightFt?: number;
};

function deterministicInteriorGuidance({
  wallpaperName,
  wallpaperCategory,
  metrics
}: {
  wallpaperName: string;
  wallpaperCategory: string;
  metrics: z.infer<typeof analyzeSchema>["metrics"];
}) {
  const brightnessLabel =
    metrics.avgBrightness > 165
      ? "Bright daylight room"
      : metrics.avgBrightness > 105
        ? "Balanced ambient lighting"
        : "Low-light / warm evening room";

  const toneLabel =
    metrics.warmthScore > 12
      ? "warm golden undertones"
      : metrics.warmthScore < -10
        ? "cool crisp undertones"
        : "neutral balanced tones";

  let advice = `${wallpaperName} (${wallpaperCategory}) pairs well with your room's ${toneLabel}.`;
  if (wallpaperCategory === "3D" || wallpaperCategory === "Wooden Texture") {
    advice = `${wallpaperName} adds architectural shadow depth to this wall. Side lighting in your room (${brightnessLabel.toLowerCase()}) will highlight its 3D surface relief cleanly.`;
  } else if (wallpaperCategory === "Luxury" || wallpaperCategory === "Marble") {
    advice = `${wallpaperName} creates a focal point behind primary furniture. Keep adjacent trims neutral so the ${wallpaperCategory.toLowerCase()} pattern stands out naturally.`;
  } else if (metrics.avgBrightness < 100) {
    advice = `Your room photo has softer lighting (${brightnessLabel.toLowerCase()}). Using warm accent lamps alongside ${wallpaperName} will preserve surface detail and depth.`;
  }

  return {
    provider: "vision-cv-local" as const,
    lightingSummary: `${brightnessLabel} with ${toneLabel}`,
    designAdvice: advice
  };
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const limited = await rateLimit(requestIdentity(request, "ai-room"), { limit: 25, windowMs: 60_000 });
    if (!limited.success) {
      return jsonError("Too many room analysis requests. Please wait a moment.", 429);
    }

    const body = await request.json();
    const parsed = analyzeSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid room analysis input.");
    }

    const { imageDataUrl, wallpaperName, wallpaperCategory, metrics } = parsed.data;
    const fallback = deterministicInteriorGuidance({ wallpaperName, wallpaperCategory, metrics });

    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey) {
      return NextResponse.json(fallback);
    }

    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json(fallback);
    }

    const [, mimeType, base64Data] = match;
    const prompt = [
      "You are an architectural interior designer analyzing a customer's room photo for wallpaper installation.",
      `Selected wallpaper: "${wallpaperName}" (category: ${wallpaperCategory}).`,
      "Identify the main visible bare/feature wall region in normalized 0..1 coordinates (topY, bottomY, leftX, rightX), guess roomType, describe lightingSummary in 1 short sentence, give practical designAdvice in 2 concise sentences for how this wallpaper fits the room, and estimate typical wall dimensions (recommendedWidthFt, recommendedHeightFt).",
      "Respond strictly as valid JSON matching: {\"wallBounds\":{\"topY\":0.08,\"bottomY\":0.70,\"leftX\":0.08,\"rightX\":0.92},\"roomType\":\"Living Room\",\"lightingSummary\":\"...\",\"designAdvice\":\"...\",\"recommendedWidthFt\":12,\"recommendedHeightFt\":10}."
    ].join(" ");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { mimeType, data: base64Data } }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2
          }
        })
      }
    );

    if (!response.ok) {
      return NextResponse.json(fallback);
    }

    const json = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return NextResponse.json(fallback);
    }

    const parsedAi = JSON.parse(rawText) as GeminiWallResponse;
    return NextResponse.json({
      provider: "gemini-vision" as const,
      wallBounds: parsedAi.wallBounds ?? null,
      roomType: parsedAi.roomType ?? null,
      lightingSummary: parsedAi.lightingSummary ?? fallback.lightingSummary,
      designAdvice: parsedAi.designAdvice ?? fallback.designAdvice,
      recommendedWidthFt: parsedAi.recommendedWidthFt ?? null,
      recommendedHeightFt: parsedAi.recommendedHeightFt ?? null
    });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to analyze room.", 400);
  }
}
