import { useState, useRef } from "react";

const API = "https://nyc-taxi-backend.onrender.com";

// ── Màu sắc theo tông báo cáo ──────────────────────────────
const COLORS = {
  navy  : "#1B4F72",
  orange: "#E67E22",
  green : "#1E8449",
  light : "#D6EAF8",
};

// ── Component: Badge model tốt nhất ────────────────────────
function BestBadge() {
  return (
    <span style={{
      background: COLORS.orange, color: "#fff",
      fontSize: 11, fontWeight: 700, padding: "2px 8px",
      borderRadius: 20, marginLeft: 8, letterSpacing: 1,
    }}>⭐ TỐT NHẤT</span>
  );
}

// ── Component: Card kết quả 1 model ────────────────────────
function ModelCard({ name, data }) {
  return (
    <div style={{
      border: `2px solid ${data.is_best ? COLORS.orange : "#ddd"}`,
      borderRadius: 12,
      padding: "20px 24px",
      background: data.is_best ? "#FDEBD0" : "#fff",
      flex: 1,
      minWidth: 180,
      boxShadow: data.is_best ? "0 4px 20px rgba(230,126,34,0.15)" : "0 2px 8px rgba(0,0,0,0.06)",
      transition: "all 0.2s",
    }}>
      <div style={{ fontWeight: 700, color: COLORS.navy, fontSize: 15, marginBottom: 4 }}>
        {name} {data.is_best && <BestBadge />}
      </div>
      <div style={{ fontSize: 36, fontWeight: 800, color: data.is_best ? COLORS.orange : COLORS.navy, lineHeight: 1.1 }}>
        {data.minutes}
        <span style={{ fontSize: 16, fontWeight: 500, color: "#888", marginLeft: 4 }}>phút</span>
      </div>
      <div style={{ fontSize: 13, color: "#888", marginTop: 4 }}>
        ≈ {data.seconds.toLocaleString()} giây
      </div>
    </div>
  );
}

// ── Component: Bảng metrics ────────────────────────────────
function MetricsTable({ metrics, bestModel }) {
  const models = Object.keys(metrics);
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
        <thead>
          <tr style={{ background: COLORS.navy, color: "#fff" }}>
            {["Model", "MAE (phút)", "RMSE (phút)", "R² (%)"].map(h => (
              <th key={h} style={{ padding: "10px 16px", textAlign: "center", fontWeight: 600 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {models.map((name, i) => (
            <tr key={name} style={{
              background: name === bestModel ? "#FDEBD0" : i % 2 === 0 ? "#F8F9FA" : "#fff",
              border: name === bestModel ? `2px solid ${COLORS.orange}` : "none",
            }}>
              <td style={{ padding: "10px 16px", fontWeight: 700, color: COLORS.navy }}>
                {name} {name === bestModel && <BestBadge />}
              </td>
              <td style={{ padding: "10px 16px", textAlign: "center" }}>{metrics[name].mae_minutes}</td>
              <td style={{ padding: "10px 16px", textAlign: "center" }}>{metrics[name].rmse_minutes}</td>
              <td style={{ padding: "10px 16px", textAlign: "center", fontWeight: 700, color: name === bestModel ? COLORS.orange : COLORS.navy }}>
                {metrics[name].r2}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Component: Feature Importance Chart ────────────────────
function FeatureImportanceChart({ importance }) {
  const [selectedModel, setSelectedModel] = useState(Object.keys(importance)[0]);
  const data = importance[selectedModel];
  const sorted = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = sorted[0][1];

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {Object.keys(importance).map(m => (
          <button key={m} onClick={() => setSelectedModel(m)} style={{
            padding: "6px 16px", borderRadius: 20, border: "none", cursor: "pointer",
            background: selectedModel === m ? COLORS.navy : "#eee",
            color: selectedModel === m ? "#fff" : "#333",
            fontWeight: 600, fontSize: 13, transition: "all 0.2s",
          }}>{m}</button>
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {sorted.map(([feat, val]) => (
          <div key={feat} style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 130, fontSize: 13, color: "#555", textAlign: "right", flexShrink: 0 }}>{feat}</div>
            <div style={{ flex: 1, background: "#F0F0F0", borderRadius: 6, height: 22, position: "relative" }}>
              <div style={{
                width: `${(val / max) * 100}%`, height: "100%",
                background: feat === "distance_km" ? COLORS.orange : COLORS.navy,
                borderRadius: 6, transition: "width 0.4s ease",
              }} />
            </div>
            <div style={{ width: 50, fontSize: 12, color: "#888" }}>{(val * 100).toFixed(1)}%</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Component: Preview Table CSV ───────────────────────────
function PreviewTable({ preview }) {
  if (!preview || preview.length === 0) return null;
  const cols = Object.keys(preview[0]);
  const predCols = cols.filter(c => c.startsWith("pred_"));
  const featCols = ["distance_km", "hour", "is_rush_hour", "is_weekend"];

  return (
    <div style={{ overflowX: "auto", maxHeight: 320, overflowY: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead style={{ position: "sticky", top: 0, background: COLORS.navy, color: "#fff" }}>
          <tr>
            <th style={{ padding: "8px 12px" }}>#</th>
            {featCols.map(c => <th key={c} style={{ padding: "8px 12px" }}>{c}</th>)}
            {predCols.map(c => <th key={c} style={{ padding: "8px 12px", background: COLORS.orange }}>{c.replace("pred_", "").replace(/_/g, " ")} (phút)</th>)}
          </tr>
        </thead>
        <tbody>
          {preview.map((row, i) => (
            <tr key={i} style={{ background: i % 2 === 0 ? "#F8F9FA" : "#fff" }}>
              <td style={{ padding: "6px 12px", color: "#888" }}>{i + 1}</td>
              {featCols.map(c => <td key={c} style={{ padding: "6px 12px" }}>{typeof row[c] === "number" ? row[c].toFixed(2) : row[c]}</td>)}
              {predCols.map(c => <td key={c} style={{ padding: "6px 12px", fontWeight: 600, color: COLORS.navy }}>{row[c]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── MAIN APP ───────────────────────────────────────────────
export default function App() {
  const [tab, setTab]             = useState("batch");
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");
  const [batchResult, setBatchResult] = useState(null);
  const [singleResult, setSingleResult] = useState(null);
  const fileRef = useRef();

  // Form state Tab 2
  const [form, setForm] = useState({
    pickup_lat: 40.7589, pickup_lon: -73.9851,
    dropoff_lat: 40.6413, dropoff_lon: -73.7781,
    hour: 8, day_of_week: 0, month: 6,
    passenger_count: 1, is_holiday: 0,
    temperature_2m: 25, weather_code: 0, vendor_id: 1,
  });

  // ── Tab 1: Upload CSV ──────────────────────────────────
  async function handleUpload() {
    const file = fileRef.current?.files[0];
    if (!file) { setError("Vui lòng chọn file CSV!"); return; }
    setLoading(true); setError(""); setBatchResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res  = await fetch(`${API}/predict/batch`, { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Lỗi server");
      setBatchResult(json.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // ── Tab 2: Predict 1 chuyến ───────────────────────────
  async function handleSingle() {
    setLoading(true); setError(""); setSingleResult(null);
    try {
      const res  = await fetch(`${API}/predict/single`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Lỗi server");
      setSingleResult(json.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    width: "100%", padding: "8px 12px", borderRadius: 8,
    border: "1.5px solid #ddd", fontSize: 14, outline: "none",
    boxSizing: "border-box", transition: "border 0.2s",
  };
  const labelStyle = { fontSize: 13, color: "#555", fontWeight: 600, marginBottom: 4, display: "block" };

  return (
    <div style={{ minHeight: "100vh", background: "#F4F6F8", fontFamily: "'Segoe UI', sans-serif" }}>

      {/* ── HEADER ─────────────────────────────────────── */}
      <div style={{ background: COLORS.navy, color: "#fff", padding: "20px 40px", boxShadow: "0 2px 12px rgba(0,0,0,0.15)" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ fontSize: 32 }}>🚕</div>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: 0.5 }}>NYC Taxi Trip Duration</h1>
            <p style={{ margin: 0, fontSize: 13, color: "#AED6F1", marginTop: 2 }}>
              Dự đoán thời gian chuyến đi bằng Machine Learning · Random Forest | XGBoost | LightGBM
            </p>
          </div>
        </div>
      </div>

      {/* ── TABS ───────────────────────────────────────── */}
      <div style={{ background: "#fff", borderBottom: "2px solid #eee" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex" }}>
          {[
            { key: "batch",  label: "📂 Upload CSV & Dự báo hàng loạt" },
            { key: "single", label: "🗺️ Dự đoán 1 chuyến đi" },
          ].map(t => (
            <button key={t.key} onClick={() => { setTab(t.key); setError(""); }} style={{
              padding: "14px 28px", border: "none", cursor: "pointer",
              background: "transparent", fontSize: 14, fontWeight: 700,
              color: tab === t.key ? COLORS.navy : "#888",
              borderBottom: tab === t.key ? `3px solid ${COLORS.orange}` : "3px solid transparent",
              transition: "all 0.2s",
            }}>{t.label}</button>
          ))}
        </div>
      </div>

      {/* ── CONTENT ────────────────────────────────────── */}
      <div style={{ maxWidth: 1100, margin: "32px auto", padding: "0 20px" }}>

        {/* Error */}
        {error && (
          <div style={{ background: "#FDEDEC", border: "1.5px solid #E74C3C", borderRadius: 10, padding: "12px 20px", marginBottom: 20, color: "#E74C3C", fontWeight: 600 }}>
            ⚠️ {error}
          </div>
        )}

        {/* ══ TAB 1: BATCH ══════════════════════════════ */}
        {tab === "batch" && (
          <div>
            {/* Upload card */}
            <div style={{ background: "#fff", borderRadius: 14, padding: 28, boxShadow: "0 2px 12px rgba(0,0,0,0.07)", marginBottom: 24 }}>
              <h2 style={{ margin: "0 0 8px", color: COLORS.navy, fontSize: 18 }}>Upload file CSV</h2>
              <p style={{ margin: "0 0 20px", color: "#888", fontSize: 14 }}>
                Upload file <code>nyc_taxi_trip_duration.csv</code> — model sẽ tự động xử lý và dự báo thời gian cho từng chuyến đi.
              </p>

              <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{
                  border: `2px dashed ${COLORS.navy}`, borderRadius: 10,
                  padding: "20px 32px", textAlign: "center", cursor: "pointer",
                  background: "#F8FAFF", flex: 1, minWidth: 200,
                }} onClick={() => fileRef.current?.click()}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>📁</div>
                  <div style={{ fontSize: 14, color: COLORS.navy, fontWeight: 600 }}>Chọn file CSV</div>
                  <div style={{ fontSize: 12, color: "#aaa", marginTop: 4 }}>Click để browse</div>
                  <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }}
                    onChange={e => e.target.files[0] && setError("")} />
                </div>

                <button onClick={handleUpload} disabled={loading} style={{
                  background: loading ? "#aaa" : COLORS.orange, color: "#fff",
                  border: "none", borderRadius: 10, padding: "14px 32px",
                  fontSize: 15, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer",
                  boxShadow: "0 4px 12px rgba(230,126,34,0.3)", transition: "all 0.2s",
                }}>
                  {loading ? "⏳ Đang xử lý..." : "🚀 Predict"}
                </button>
              </div>

              {fileRef.current?.files?.[0] && (
                <div style={{ marginTop: 12, fontSize: 13, color: "#555" }}>
                  📄 File: <strong>{fileRef.current.files[0].name}</strong> ({(fileRef.current.files[0].size / 1024 / 1024).toFixed(1)} MB)
                </div>
              )}
            </div>

            {/* Kết quả batch */}
            {batchResult && (
              <>
                {/* Tổng quan */}
                <div style={{ background: "#fff", borderRadius: 14, padding: 28, boxShadow: "0 2px 12px rgba(0,0,0,0.07)", marginBottom: 24 }}>
                  <h2 style={{ margin: "0 0 16px", color: COLORS.navy, fontSize: 18 }}>📊 Tổng quan</h2>
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                    {[
                      { label: "Tổng chuyến đi", value: batchResult.total_rows?.toLocaleString(), icon: "🚕" },
                      { label: "Model tốt nhất", value: batchResult.best_model, icon: "⭐" },
                      { label: "Số model", value: "3 models", icon: "🤖" },
                    ].map(item => (
                      <div key={item.label} style={{
                        flex: 1, minWidth: 150, background: "#F4F6F8",
                        borderRadius: 10, padding: "16px 20px", textAlign: "center",
                      }}>
                        <div style={{ fontSize: 28, marginBottom: 4 }}>{item.icon}</div>
                        <div style={{ fontSize: 20, fontWeight: 800, color: COLORS.navy }}>{item.value}</div>
                        <div style={{ fontSize: 13, color: "#888" }}>{item.label}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Metrics */}
                {batchResult.has_metrics && (
                  <div style={{ background: "#fff", borderRadius: 14, padding: 28, boxShadow: "0 2px 12px rgba(0,0,0,0.07)", marginBottom: 24 }}>
                    <h2 style={{ margin: "0 0 16px", color: COLORS.navy, fontSize: 18 }}>📈 So sánh hiệu suất 2 model</h2>
                    <MetricsTable metrics={batchResult.metrics} bestModel={batchResult.best_model} />
                  </div>
                )}

                {/* Feature Importance */}
                {batchResult.feature_importance && (
                  <div style={{ background: "#fff", borderRadius: 14, padding: 28, boxShadow: "0 2px 12px rgba(0,0,0,0.07)", marginBottom: 24 }}>
                    <h2 style={{ margin: "0 0 16px", color: COLORS.navy, fontSize: 18 }}>🔍 Feature Importance</h2>
                    <FeatureImportanceChart importance={batchResult.feature_importance} />
                  </div>
                )}

                {/* Preview table */}
                <div style={{ background: "#fff", borderRadius: 14, padding: 28, boxShadow: "0 2px 12px rgba(0,0,0,0.07)", marginBottom: 24 }}>
                  <h2 style={{ margin: "0 0 16px", color: COLORS.navy, fontSize: 18 }}>📋 Kết quả dự báo (100 dòng đầu)</h2>
                  <PreviewTable preview={batchResult.preview} />
                </div>
              </>
            )}
          </div>
        )}

        {/* ══ TAB 2: SINGLE ═════════════════════════════ */}
        {tab === "single" && (
          <div>
            <div style={{ background: "#fff", borderRadius: 14, padding: 28, boxShadow: "0 2px 12px rgba(0,0,0,0.07)", marginBottom: 24 }}>
              <h2 style={{ margin: "0 0 20px", color: COLORS.navy, fontSize: 18 }}>🗺️ Nhập thông tin chuyến đi</h2>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
                {/* Tọa độ đón */}
                <div>
                  <label style={labelStyle}>📍 Pickup Latitude</label>
                  <input style={inputStyle} type="number" step="0.0001" value={form.pickup_lat}
                    onChange={e => setForm({ ...form, pickup_lat: +e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>📍 Pickup Longitude</label>
                  <input style={inputStyle} type="number" step="0.0001" value={form.pickup_lon}
                    onChange={e => setForm({ ...form, pickup_lon: +e.target.value })} />
                </div>

                {/* Tọa độ trả */}
                <div>
                  <label style={labelStyle}>🏁 Dropoff Latitude</label>
                  <input style={inputStyle} type="number" step="0.0001" value={form.dropoff_lat}
                    onChange={e => setForm({ ...form, dropoff_lat: +e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>🏁 Dropoff Longitude</label>
                  <input style={inputStyle} type="number" step="0.0001" value={form.dropoff_lon}
                    onChange={e => setForm({ ...form, dropoff_lon: +e.target.value })} />
                </div>

                {/* Thời gian */}
                <div>
                  <label style={labelStyle}>🕐 Giờ (0–23)</label>
                  <input style={inputStyle} type="number" min={0} max={23} value={form.hour}
                    onChange={e => setForm({ ...form, hour: +e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>📅 Thứ (0=Mon, 6=Sun)</label>
                  <input style={inputStyle} type="number" min={0} max={6} value={form.day_of_week}
                    onChange={e => setForm({ ...form, day_of_week: +e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>📆 Tháng (1–12)</label>
                  <input style={inputStyle} type="number" min={1} max={12} value={form.month}
                    onChange={e => setForm({ ...form, month: +e.target.value })} />
                </div>

                {/* Hành khách */}
                <div>
                  <label style={labelStyle}>👥 Số hành khách</label>
                  <input style={inputStyle} type="number" min={1} max={6} value={form.passenger_count}
                    onChange={e => setForm({ ...form, passenger_count: +e.target.value })} />
                </div>

                {/* Thời tiết */}
                <div>
                  <label style={labelStyle}>🌡️ Nhiệt độ (°C)</label>
                  <input style={inputStyle} type="number" step="0.1" value={form.temperature_2m}
                    onChange={e => setForm({ ...form, temperature_2m: +e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>🌤️ Weather Code</label>
                  <select style={inputStyle} value={form.weather_code}
                    onChange={e => setForm({ ...form, weather_code: +e.target.value })}>
                    <option value={0}>0 — Quang (Clear)</option>
                    <option value={3}>3 — Nhiều mây (Cloudy)</option>
                    <option value={61}>61 — Mưa nhẹ (Rain)</option>
                    <option value={71}>71 — Tuyết (Snow)</option>
                  </select>
                </div>

                {/* Ngày lễ & Vendor */}
                <div>
                  <label style={labelStyle}>🎉 Ngày lễ</label>
                  <select style={inputStyle} value={form.is_holiday}
                    onChange={e => setForm({ ...form, is_holiday: +e.target.value })}>
                    <option value={0}>Không (0)</option>
                    <option value={1}>Có (1)</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>🚖 Vendor</label>
                  <select style={inputStyle} value={form.vendor_id}
                    onChange={e => setForm({ ...form, vendor_id: +e.target.value })}>
                    <option value={1}>Vendor 1</option>
                    <option value={2}>Vendor 2</option>
                  </select>
                </div>
              </div>

              <button onClick={handleSingle} disabled={loading} style={{
                marginTop: 24, background: loading ? "#aaa" : COLORS.orange, color: "#fff",
                border: "none", borderRadius: 10, padding: "14px 40px",
                fontSize: 15, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer",
                boxShadow: "0 4px 12px rgba(230,126,34,0.3)", transition: "all 0.2s",
              }}>
                {loading ? "⏳ Đang dự đoán..." : "🔮 Dự đoán ngay"}
              </button>
            </div>

            {/* Kết quả single */}
            {singleResult && (
              <div style={{ background: "#fff", borderRadius: 14, padding: 28, boxShadow: "0 2px 12px rgba(0,0,0,0.07)" }}>
                <h2 style={{ margin: "0 0 8px", color: COLORS.navy, fontSize: 18 }}>🎯 Kết quả dự đoán</h2>
                <p style={{ margin: "0 0 20px", color: "#888", fontSize: 14 }}>
                  Khoảng cách: <strong>{singleResult.distance_km} km</strong>
                  {singleResult.is_rush_hour ? " · ⚠️ Giờ cao điểm" : ""}
                  {singleResult.is_weekend ? " · 🎉 Cuối tuần" : ""}
                </p>

                <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
                  {Object.entries(singleResult.predictions).map(([name, data]) => (
                    <ModelCard key={name} name={name} data={data} />
                  ))}
                </div>

                <div style={{ background: "#F4F6F8", borderRadius: 10, padding: "14px 20px", fontSize: 14, color: "#555" }}>
                  💡 <strong>Lưu ý:</strong> Kết quả dự đoán dựa trên dữ liệu taxi NYC năm 2016.
                  Sai số trung bình khoảng ±3.7 phút.
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── FOOTER ─────────────────────────────────────── */}
      <div style={{ textAlign: "center", padding: "24px", color: "#aaa", fontSize: 13, marginTop: 20 }}>
        NYC Taxi Trip Duration · Machine Learning Demo · Random Forest & LightGBM
      </div>
    </div>
  );
}