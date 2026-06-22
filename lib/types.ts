export type SaleType = "" | "ポイントアップ" | "割引";

/** フォームから送られてくる1商品の入力（各項目は任意） */
export interface ProductInput {
  name?: string; // 商品名
  saleType?: SaleType; // セール種別
  rate?: string; // 倍率 または 割引率
  period?: string; // セール期間
}

/** 1商品ぶんの生成結果（楽天・LINE の2サイズ） */
export interface BannerResult {
  index: number;
  name: string;
  rakuten: string | null; // data URL (image/png, 1080x270)
  line: string | null; // data URL (image/png, 1040x585)
  error?: string;
}
