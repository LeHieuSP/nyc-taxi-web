from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import io

from model import predict_single, predict_batch, get_feature_importance

# ── Khởi tạo FastAPI app ───────────────────────────────────────
app = FastAPI(
    title       = "NYC Taxi Trip Duration API",
    description = "Dự đoán thời gian chuyến đi taxi NYC bằng 3 model ML",
    version     = "1.0.0"
)

# ── Cho phép React frontend gọi API (CORS) ────────────────────
# Khi chạy local: React chạy port 5173, FastAPI chạy port 8000
app.add_middleware(
    CORSMiddleware,
    allow_origins     = [
        "http://localhost:5173",
        "http://localhost:3000",
        "https://nyc-taxi-web.vercel.app",  # ← Thêm dòng này
    ],
    allow_credentials = True,
    allow_methods     = ["*"],
    allow_headers     = ["*"],
)

# ══════════════════════════════════════════════════════════════
# SCHEMA — Định nghĩa dữ liệu đầu vào cho Tab 2 (nhập tay)
# ══════════════════════════════════════════════════════════════
class TripInput(BaseModel):
    pickup_lat     : float
    pickup_lon     : float
    dropoff_lat    : float
    dropoff_lon    : float
    hour           : int    # 0–23
    day_of_week    : int    # 0=Monday, 6=Sunday
    month          : int    # 1–12
    passenger_count: int    # 1–6
    is_holiday     : int    # 0 hoặc 1
    temperature_2m : float  # Nhiệt độ °C
    weather_code   : int    # 0=quang, 61=mưa...
    vendor_id      : int    # 1 hoặc 2

    class Config:
        json_schema_extra = {
            "example": {
                "pickup_lat"     : 40.7589,
                "pickup_lon"     : -73.9851,
                "dropoff_lat"    : 40.6413,
                "dropoff_lon"    : -73.7781,
                "hour"           : 8,
                "day_of_week"    : 0,
                "month"          : 6,
                "passenger_count": 1,
                "is_holiday"     : 0,
                "temperature_2m" : 25.0,
                "weather_code"   : 0,
                "vendor_id"      : 1
            }
        }


# ══════════════════════════════════════════════════════════════
# ENDPOINTS
# ══════════════════════════════════════════════════════════════

@app.get("/")
def root():
    """Kiểm tra server có chạy không"""
    return {
        "status" : "running",
        "message": "NYC Taxi Trip Duration API đang hoạt động!",
        "docs"   : "Vào http://localhost:8000/docs để test API"
    }


@app.get("/health")
def health():
    """Health check — frontend dùng để kiểm tra server"""
    return {"status": "ok"}


@app.get("/feature-importance")
def feature_importance():
    """
    Lấy feature importance của cả 3 model.
    Frontend dùng để vẽ chart.
    """
    return {
        "status": "ok",
        "data"  : get_feature_importance()
    }


@app.post("/predict/single")
def predict_single_trip(trip: TripInput):
    """
    Tab 2 — Dự đoán 1 chuyến đi từ thông tin nhập tay.

    Input : thông tin chuyến đi (tọa độ, giờ, thời tiết...)
    Output: dự đoán của cả 3 model (giây + phút)
    """
    try:
        result = predict_single(
            pickup_lat      = trip.pickup_lat,
            pickup_lon      = trip.pickup_lon,
            dropoff_lat     = trip.dropoff_lat,
            dropoff_lon     = trip.dropoff_lon,
            hour            = trip.hour,
            day_of_week     = trip.day_of_week,
            month           = trip.month,
            passenger_count = trip.passenger_count,
            is_holiday      = trip.is_holiday,
            temperature_2m  = trip.temperature_2m,
            weather_code    = trip.weather_code,
            vendor_id       = trip.vendor_id,
        )
        return {"status": "ok", "data": result}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/predict/batch")
async def predict_batch_csv(file: UploadFile = File(...)):
    """
    Tab 1 — Dự đoán hàng loạt từ file CSV upload.

    Input : file CSV (nyc_taxi_trip_duration.csv hoặc tương tự)
    Output: metrics của 3 model + bảng dự đoán 100 dòng đầu
    """
    # Kiểm tra đúng định dạng CSV
    if not file.filename.endswith(".csv"):
        raise HTTPException(
            status_code = 400,
            detail      = "Chỉ chấp nhận file .csv"
        )

    try:
        # Đọc file CSV từ request
        contents = await file.read()
        df = pd.read_csv(io.StringIO(contents.decode("utf-8")))

        # Kiểm tra các cột bắt buộc
        required_cols = [
            'pickup_latitude', 'pickup_longitude',
            'dropoff_latitude', 'dropoff_longitude',
        ]
        missing = [c for c in required_cols if c not in df.columns]
        if missing:
            raise HTTPException(
                status_code = 400,
                detail      = f"File CSV thiếu các cột: {missing}"
            )

        # Giới hạn 50,000 dòng để tránh quá tải server local
        if len(df) > 50000:
            df = df.sample(50000, random_state=42)

        result = predict_batch(df)
        return {"status": "ok", "data": result}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Chạy server ───────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)