"use client";

import { useState } from "react";
import JSZip from "jszip";

type SaleType = "" | "ポイントアップ" | "割引";

interface Product {
  name: string;
  saleType: SaleType;
  rate: string;
  period: string;
}

interface BannerResult {
  index: number;
  name: string;
  rakuten: string | null;
  line: string | null;
  error?: string;
}

const emptyProduct = (): Product => ({
  name: "",
  saleType: "",
  rate: "",
  period: "",
});

function sanitizeFileName(name: string): string {
  const cleaned = (name || "banner").replace(/[\\/:*?"<>|]/g, "_").trim();
  return cleaned || "banner";
}

function dataUrlToBase64(dataUrl: string): string {
  return dataUrl.split(",")[1] ?? "";
}

function triggerDownload(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([emptyProduct()]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<BannerResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const update = (i: number, field: keyof Product, value: string) => {
    setProducts((prev) =>
      prev.map((p, idx) => (idx === i ? { ...p, [field]: value } : p))
    );
  };

  const addRow = () => setProducts((prev) => [...prev, emptyProduct()]);
  const removeRow = (i: number) =>
    setProducts((prev) =>
      prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i)
    );

  const hasContent = products.some(
    (p) => p.name.trim() || p.saleType || p.rate.trim() || p.period.trim()
  );

  const generate = async () => {
    setError(null);
    if (!hasContent) {
      setError("少なくとも1つの項目を入力してください");
      return;
    }
    setLoading(true);
    setResults([]);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "生成に失敗しました");
      } else {
        setResults(data.results || []);
      }
    } catch {
      setError("通信に失敗しました。しばらくして再度お試しください。");
    } finally {
      setLoading(false);
    }
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    let count = 0;
    for (const r of results) {
      const base = sanitizeFileName(r.name);
      if (r.rakuten) {
        zip.file(`${base}_楽天_1080x270.png`, dataUrlToBase64(r.rakuten), {
          base64: true,
        });
        count++;
      }
      if (r.line) {
        zip.file(`${base}_LINE_1040x585.png`, dataUrlToBase64(r.line), {
          base64: true,
        });
        count++;
      }
    }
    if (count === 0) return;
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, "banners.zip");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const hasImages = results.some((r) => r.rakuten || r.line);

  return (
    <main className="wrap">
      <header className="hero">
        <h1>楽天・LINE バナー自動生成ツール</h1>
        <p>
          商品ごとに情報を入力すると、Gemini が同一デザインの楽天用（1080×270）と
          LINE用（1040×585）バナーを生成します。
        </p>
      </header>

      {error && <div className="alert">{error}</div>}

      {products.map((p, i) => (
        <section className="card" key={i}>
          <div className="product-head">
            <span className="idx">商品 {i + 1}</span>
            {products.length > 1 && (
              <button
                className="btn btn-text"
                onClick={() => removeRow(i)}
                disabled={loading}
                type="button"
              >
                × 削除
              </button>
            )}
          </div>

          <div className="grid">
            <div className="field full">
              <label>商品名</label>
              <input
                value={p.name}
                placeholder="例: 有機緑茶 ティーバッグ 100袋"
                onChange={(e) => update(i, "name", e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="field">
              <label>セール種別</label>
              <select
                value={p.saleType}
                onChange={(e) => update(i, "saleType", e.target.value)}
                disabled={loading}
              >
                <option value="">選択しない</option>
                <option value="ポイントアップ">ポイントアップ</option>
                <option value="割引">割引</option>
              </select>
            </div>

            <div className="field">
              <label>
                {p.saleType === "割引"
                  ? "割引率"
                  : p.saleType === "ポイントアップ"
                    ? "倍率"
                    : "倍率 / 割引率"}
              </label>
              <div className="rate-row">
                <input
                  value={p.rate}
                  inputMode="numeric"
                  placeholder={p.saleType === "割引" ? "例: 20" : "例: 10"}
                  onChange={(e) => update(i, "rate", e.target.value)}
                  disabled={loading}
                />
                <span className="rate-unit">
                  {p.saleType === "割引"
                    ? "%"
                    : p.saleType === "ポイントアップ"
                      ? "倍"
                      : ""}
                </span>
              </div>
            </div>

            <div className="field full">
              <label>セール期間</label>
              <input
                value={p.period}
                placeholder="例: 5/20(火) 10:00 〜 5/27(火) 9:59"
                onChange={(e) => update(i, "period", e.target.value)}
                disabled={loading}
              />
            </div>
          </div>
        </section>
      ))}

      <div className="actions">
        <button
          className="btn btn-ghost"
          onClick={addRow}
          disabled={loading}
          type="button"
        >
          ＋ 商品を追加
        </button>
        <div className="spacer" />
        <button
          className="btn btn-primary"
          onClick={generate}
          disabled={loading}
          type="button"
        >
          {loading && <span className="spinner" />}
          {loading ? "生成中…（数分かかる場合があります）" : "バナーを生成"}
        </button>
      </div>
      <p className="note">
        ※ 各項目は任意です。入力がある商品だけ生成されます。生成には1商品あたり
        数十秒〜かかることがあります。
      </p>

      {hasImages && (
        <div className="results">
          <div className="results-head">
            <h2>生成結果</h2>
            <button className="btn btn-primary" onClick={downloadZip} type="button">
              ⬇ 一括ZIPダウンロード
            </button>
          </div>

          {results.map((r) => {
            const base = sanitizeFileName(r.name);
            return (
              <section className="card" key={r.index}>
                <p className="result-name">{r.name}</p>

                {r.error && <div className="result-error">⚠ {r.error}</div>}

                {r.rakuten && (
                  <div className="banner-block">
                    <span className="tag rakuten">楽天 1080×270</span>
                    <img src={r.rakuten} alt={`${r.name} 楽天バナー`} />
                    <a
                      className="dl-link"
                      href={r.rakuten}
                      download={`${base}_楽天_1080x270.png`}
                    >
                      ⬇ この画像をダウンロード
                    </a>
                  </div>
                )}

                {r.line && (
                  <div className="banner-block">
                    <span className="tag line">LINE 1040×585</span>
                    <img src={r.line} alt={`${r.name} LINEバナー`} />
                    <a
                      className="dl-link"
                      href={r.line}
                      download={`${base}_LINE_1040x585.png`}
                    >
                      ⬇ この画像をダウンロード
                    </a>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
