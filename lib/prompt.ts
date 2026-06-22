import type { ProductInput } from "./types";

/**
 * セール種別と倍率/割引率から、バナーに載せる訴求テキストを組み立てる。
 * 例) ポイントアップ + 10 -> 「ポイント10倍」 / 割引 + 20 -> 「20%OFF」
 */
export function buildSaleLine(p: ProductInput): string {
  const type = (p.saleType || "").trim();
  const rate = (p.rate || "").trim();

  if (type === "ポイントアップ") {
    return rate ? `ポイント${rate}倍` : "ポイントアップ";
  }
  if (type === "割引") {
    return rate ? `${rate}%OFF` : "割引セール";
  }
  // 種別未選択でも数値があればそのまま訴求として使う
  return rate;
}

/** 入力項目から共通のデザインブリーフ（両サイズで共有する指示）を組み立てる */
export function buildDesignBrief(p: ProductInput): string {
  const lines: string[] = [];
  if (p.name?.trim()) lines.push(`・商品名: ${p.name.trim()}`);
  const sale = buildSaleLine(p);
  if (sale) lines.push(`・セール情報: ${sale}`);
  if (p.period?.trim()) lines.push(`・セール期間: ${p.period.trim()}`);

  const textBlock = lines.length
    ? lines.join("\n")
    : "・セール告知バナー（文言はデザイナーにおまかせ）";

  return `あなたはプロのEC販促バナーデザイナーです。日本のECモール（楽天市場）とLINE公式アカウントで使う、セール告知バナーをデザインしてください。

【バナーに正確に表示する日本語テキスト】
${textBlock}

【デザイン要件】
- 高級感がありつつ視認性の高いセール販促バナー
- 商品名とセール情報（倍率・割引率）を主役として大きく強調する
- 日本語テキストは誤字なく正確に、読みやすい太めのゴシック体で描画する
- セール感のある上品な配色（赤・ゴールド・差し色など）で、装飾は華やかすぎず洗練された印象に
- 重要なテキストや要素は中央の安全領域に配置し、上下左右に十分な余白を確保する（端で文字が切れないように）
- 背景はグラデーションや幾何学装飾などで質感を出しつつ、文字の可読性を最優先にする`;
}

/** 楽天用（4:1）プロンプト */
export function buildRakutenPrompt(p: ProductInput): string {
  return `${buildDesignBrief(p)}

【出力フォーマット】
- アスペクト比は必ず 4:1 の横長バナー（楽天市場の横長バナー想定）
- 極端なワイド比率に最適化したレイアウトにする`;
}

/**
 * LINE用（16:9）プロンプト。
 * 楽天用バナー画像を参照画像として渡し、同一デザインのまま 16:9 へ再構成させる。
 */
export function buildLinePrompt(p: ProductInput): string {
  return `${buildDesignBrief(p)}

【最重要・デザインの統一】
- 添付した参考画像（楽天用バナー）と「まったく同じデザイン」を使用すること
- 配色・フォント・装飾・テキスト内容・世界観をすべて揃え、シリーズとして統一感のある見た目にする
- レイアウトのみ 16:9 のフレームに合わせて自然に再構成する

【出力フォーマット】
- アスペクト比は必ず 16:9（LINE公式アカウントのリッチメッセージ／カルーセル想定）`;
}
