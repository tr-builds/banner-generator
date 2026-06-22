# 楽天・LINE バナー自動生成ツール

商品情報を入力すると、Gemini が **楽天用（1080×270）** と **LINE用（1040×585）** の
セール告知バナーを **同一デザイン** で生成します。個別／一括ZIPでダウンロード可能。

詳細な設計は [`設計書.md`](./設計書.md) を参照。

## セットアップ

```bash
cp .env.local.example .env.local   # GEMINI_API_KEY を記入
npm install
npm run dev                         # http://localhost:3000
```

API キーは https://aistudio.google.com/apikey で取得できます。

## 使い方

1. 商品名 / セール種別 / 倍率・割引率 / セール期間 を入力（各項目は任意）。
2. 「＋商品を追加」で複数商品をまとめて生成可能。
3. 「バナーを生成」をクリック。
4. 楽天・LINE 2サイズが表示されるので、個別 or 一括ZIPでダウンロード。

## 技術

Next.js 16 (App Router) / Gemini `gemini-3.1-flash-image-preview` (REST) /
sharp（リサイズ）/ JSZip（一括ダウンロード）。
