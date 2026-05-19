import joblib
import pickle
import numpy as np
import pandas as pd
from pathlib import Path

# ── Đường dẫn đến các file model ──────────────────────────────
BASE_DIR = Path(__file__).parent

# ── Load 3 model khi server khởi động ─────────────────────────
print("🔄 Đang load models...")
rf_model  = joblib.load(BASE_DIR / "rf_model.pkl")
lgb_model = joblib.load(BASE_DIR / "lgb_model.pkl")

with open(BASE_DIR / "xgb_model_v2.pkl", 'rb') as f:
    xgb_model = pickle.load(f)

print("✅ Load models thành công!")

# ── Danh sách features theo đúng thứ tự khi train ────────────
FEATURES = [
    'distance_km',
    'hour',
    'day_of_week',
    'month',
    'passenger_count',
    'is_rush_hour',
    'is_weekend',
    'is_holiday',
    'temperature_2m',
    'weather_code',
    'vendor_id',
]

# ── Tên hiển thị của từng model ───────────────────────────────
MODELS = {
    "Random Forest": rf_model,
    "XGBoost"      : xgb_model,
    "LightGBM"     : lgb_model,
}

# ── Model tốt nhất (dựa trên R² từ notebook) ──────────────────
BEST_MODEL = "XGBoost"


def haversine_distance(lat1, lon1, lat2, lon2):
    """
    Tính khoảng cách giữa 2 điểm GPS theo công thức Haversine.
    Trả về khoảng cách tính bằng km.
    """
    r = 6371
    phi1, phi2 = np.radians(lat1), np.radians(lat2)
    dphi       = np.radians(lat2 - lat1)
    dlambda    = np.radians(lon2 - lon1)
    a = np.sin(dphi / 2) ** 2 + np.cos(phi1) * np.cos(phi2) * np.sin(dlambda / 2) ** 2
    return 2 * r * np.arcsin(np.sqrt(a))


def check_rush_hour(hour, is_weekend):
    """
    Kiểm tra giờ cao điểm NYC:
    - Sáng: 7h–9h ngày thường
    - Chiều: 16h–19h ngày thường
    """
    if is_weekend == 0:
        if (7 <= hour <= 9) or (16 <= hour <= 19):
            return 1
    return 0


def predict_single(
    pickup_lat, pickup_lon,
    dropoff_lat, dropoff_lon,
    hour, day_of_week, month,
    passenger_count,
    is_holiday,
    temperature_2m,
    weather_code,
    vendor_id
):
    """
    Dự đoán trip_duration cho 1 chuyến đi.
    Returns: dict chứa kết quả dự đoán của 3 model (phút)
    """
    distance_km  = haversine_distance(pickup_lat, pickup_lon, dropoff_lat, dropoff_lon)
    is_weekend   = 1 if day_of_week in [5, 6] else 0
    is_rush_hour = check_rush_hour(hour, is_weekend)

    X = pd.DataFrame([{
        'distance_km'    : distance_km,
        'hour'           : hour,
        'day_of_week'    : day_of_week,
        'month'          : month,
        'passenger_count': passenger_count,
        'is_rush_hour'   : is_rush_hour,
        'is_weekend'     : is_weekend,
        'is_holiday'     : is_holiday,
        'temperature_2m' : temperature_2m,
        'weather_code'   : weather_code,
        'vendor_id'      : vendor_id,
    }])[FEATURES]

    results = {}
    for model_name, model in MODELS.items():
        pred_log = model.predict(X)[0]
        pred_sec = float(np.expm1(pred_log))
        pred_min = round(pred_sec / 60, 1)
        results[model_name] = {
            "seconds": round(pred_sec, 0),
            "minutes": pred_min,
            "is_best": model_name == BEST_MODEL,
        }

    return {
        "predictions" : results,
        "best_model"  : BEST_MODEL,
        "distance_km" : round(distance_km, 2),
        "is_rush_hour": is_rush_hour,
        "is_weekend"  : is_weekend,
    }


def predict_batch(df: pd.DataFrame):
    """
    Dự đoán trip_duration cho nhiều chuyến đi từ file CSV upload.
    Returns: dict chứa kết quả dự đoán và metrics (nếu có trip_duration)
    """
    if 'distance_km' not in df.columns:
        df['distance_km'] = haversine_distance(
            df['pickup_latitude'],  df['pickup_longitude'],
            df['dropoff_latitude'], df['dropoff_longitude']
        )

    if 'pickup_datetime' in df.columns:
        df['pickup_datetime'] = pd.to_datetime(df['pickup_datetime'])
        df['hour']        = df['pickup_datetime'].dt.hour
        df['day_of_week'] = df['pickup_datetime'].dt.dayofweek
        df['month']       = df['pickup_datetime'].dt.month

    if 'is_weekend' not in df.columns:
        df['is_weekend'] = df['day_of_week'].apply(lambda x: 1 if x in [5, 6] else 0)

    if 'is_rush_hour' not in df.columns:
        df['is_rush_hour'] = df.apply(
            lambda row: check_rush_hour(row['hour'], row['is_weekend']), axis=1
        )

    if 'is_holiday' not in df.columns:
        df['is_holiday'] = 0

    if 'temperature_2m' not in df.columns:
        df['temperature_2m'] = 15.0

    if 'weather_code' not in df.columns:
        df['weather_code'] = 0

    if 'avg_speed_kmh' in df.columns:
        df = df[df['avg_speed_kmh'] < 100].copy()

    X = df[FEATURES].dropna()

    predictions = {}
    for model_name, model in MODELS.items():
        pred_log = model.predict(X)
        pred_sec = np.expm1(pred_log)
        predictions[model_name] = (pred_sec / 60).round(1).tolist()

    metrics = {}
    if 'trip_duration' in df.columns:
        y_true = df.loc[X.index, 'trip_duration'].values

        for model_name, model in MODELS.items():
            pred_log = model.predict(X)
            pred_sec = np.expm1(pred_log)

            mae    = float(np.mean(np.abs(y_true - pred_sec)))
            rmse   = float(np.sqrt(np.mean((y_true - pred_sec) ** 2)))
            ss_res = np.sum((y_true - pred_sec) ** 2)
            ss_tot = np.sum((y_true - np.mean(y_true)) ** 2)
            r2     = float(1 - ss_res / ss_tot)

            metrics[model_name] = {
                "mae_seconds" : round(mae, 1),
                "mae_minutes" : round(mae / 60, 2),
                "rmse_seconds": round(rmse, 1),
                "rmse_minutes": round(rmse / 60, 2),
                "r2"          : round(r2 * 100, 2),
                "is_best"     : model_name == BEST_MODEL,
            }

    preview = df[FEATURES].head(100).copy()
    for model_name in MODELS:
        col_name = f"pred_{model_name.replace(' ', '_')}_min"
        preview[col_name] = predictions[model_name][:100]

    return {
        "total_rows"        : len(X),
        "metrics"           : metrics,
        "has_metrics"       : len(metrics) > 0,
        "best_model"        : BEST_MODEL,
        "preview"           : preview.head(100).to_dict(orient='records'),
        "feature_importance": get_feature_importance(),
    }


def get_feature_importance():
    """
    Lấy feature importance của cả 3 model để hiển thị chart trên web.
    """
    importance = {}

    importance["Random Forest"] = dict(zip(FEATURES, rf_model.feature_importances_.round(4).tolist()))
    importance["XGBoost"]       = dict(zip(FEATURES, xgb_model.feature_importances_.round(4).tolist()))

    lgb_imp      = lgb_model.feature_importances_
    lgb_imp_norm = (lgb_imp / lgb_imp.sum()).round(4)
    importance["LightGBM"] = dict(zip(FEATURES, lgb_imp_norm.tolist()))

    return importance