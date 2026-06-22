import sharp from "sharp";
import { generateImage } from "@/lib/gemini";
import { buildRakutenPrompt, buildLinePrompt } from "@/lib/prompt";
import type { ProductInput, BannerResult } from "@/lib/types";

// sharp を使うため Node.js ランタイム必須。生成は時間がかかるため余裕を持たせる。
export const runtime = "nodejs";
export const maxDuration = 300;

// 推奨バナーサイズ（px）
const RAKUTEN = { w: 1080, h: 270 }; // 4:1
const LINE = { w: 1040, h: 585 }; //   16:9

/** 生成画像(base64)を指定サイズへリサイズし、PNG の data URL を返す */
async function resizeToDataUrl(base64: string, w: number, h: number): Promise<string> {
  const input = Buffer.from(base64, "base64");
  const out = await sharp(input)
    .resize(w, h, { fit: "cover", position: "centre" })
    .png()
    .toBuffer();
  return `data:image/png;base64,${out.toString("base64")}`;
}

function hasAnyField(p: ProductInput): boolean {
  return Boolean(
    p.name?.trim() || p.saleType || p.rate?.trim() || p.period?.trim()
  );
}

export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return Response.json(
      { error: "GEMINI_API_KEY が設定されていません" },
      { status: 500 }
    );
  }

  let products: ProductInput[];
  try {
    const body = await request.json();
    products = body?.products;
  } catch {
    return Response.json({ error: "リクエストの解析に失敗しました" }, { status: 400 });
  }

  if (!Array.isArray(products) || products.length === 0) {
    return Response.json({ error: "商品が入力されていません" }, { status: 400 });
  }

  // 何も入力されていない行は除外
  const targets = products.filter(hasAnyField);
  if (targets.length === 0) {
    return Response.json(
      { error: "少なくとも1つの項目を入力してください" },
      { status: 400 }
    );
  }

  // レート制限を避けるため商品単位で逐次処理（商品内の2サイズは依存関係があり順次）
  const results: BannerResult[] = [];
  for (let index = 0; index < targets.length; index++) {
    const p = targets[index];
    const name = (p.name || "").trim() || `バナー${index + 1}`;
    try {
      // 1) 楽天 4:1 を生成
      const rakutenImg = await generateImage(buildRakutenPrompt(p), "4:1");
      // 2) 楽天画像を参照に、同一デザインのまま LINE 16:9 を生成
      const lineImg = await generateImage(buildLinePrompt(p), "16:9", rakutenImg);
      // 3) 推奨バナーサイズへリサイズ
      const rakuten = await resizeToDataUrl(rakutenImg.base64, RAKUTEN.w, RAKUTEN.h);
      const line = await resizeToDataUrl(lineImg.base64, LINE.w, LINE.h);

      results.push({ index, name, rakuten, line });
    } catch (e) {
      const message = e instanceof Error ? e.message : "生成に失敗しました";
      results.push({ index, name, rakuten: null, line: null, error: message });
    }
  }

  return Response.json({ results });
}
