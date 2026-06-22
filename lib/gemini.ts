/**
 * Gemini 画像生成（REST）ラッパー。
 * 公式ドキュメント: https://ai.google.dev/gemini-api/docs/image-generation
 *
 * gemini-3.1-flash-image-preview は 4:1 / 16:9 を含むアスペクト比をネイティブ対応。
 */
const MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image-preview";
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

export interface GeminiImage {
  mimeType: string;
  base64: string;
}

/** テキスト（＋任意の参照画像）から画像を1枚生成して返す */
export async function generateImage(
  prompt: string,
  aspectRatio: string,
  refImage?: GeminiImage
): Promise<GeminiImage> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY が設定されていません");

  const parts: unknown[] = [{ text: prompt }];
  if (refImage) {
    // image-to-image: 参照画像を inline_data として渡す
    parts.push({
      inline_data: { mime_type: refImage.mimeType, data: refImage.base64 },
    });
  }

  const body = {
    contents: [{ parts }],
    generationConfig: {
      responseModalities: ["TEXT", "IMAGE"],
      imageConfig: { aspectRatio },
    },
  };

  const res = await fetch(`${ENDPOINT}/${MODEL}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API エラー (${res.status}): ${errText.slice(0, 500)}`);
  }

  const json = await res.json();
  const outParts: Array<Record<string, unknown>> =
    json?.candidates?.[0]?.content?.parts ?? [];

  for (const part of outParts) {
    // REST は inline_data、SDK 互換で inlineData の両方を考慮
    const inline = (part.inline_data || part.inlineData) as
      | { data?: string; mime_type?: string; mimeType?: string }
      | undefined;
    if (inline?.data) {
      return {
        mimeType: inline.mime_type || inline.mimeType || "image/png",
        base64: inline.data,
      };
    }
  }

  throw new Error("画像が生成されませんでした（レスポンスに画像データがありません）");
}
