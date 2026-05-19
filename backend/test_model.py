import joblib
import pickle
import numpy as np
import pandas as pd

# Load model
rf_model  = joblib.load('rf_model.pkl')
lgb_model = joblib.load('lgb_model.pkl')

with open('xgb_model_v2.pkl', 'rb') as f:
    xgb_model = pickle.load(f)

# Test với 1 chuyến đi mẫu (21.81 km, 8h sáng thứ 2, tháng 6)
X_test = pd.DataFrame([{
    'distance_km'    : 21.81,
    'hour'           : 8,
    'day_of_week'    : 0,
    'month'          : 6,
    'passenger_count': 1,
    'is_rush_hour'   : 1,
    'is_weekend'     : 0,
    'is_holiday'     : 0,
    'temperature_2m' : 25.0,
    'weather_code'   : 0,
    'vendor_id'      : 1,
}])

for name, model in [("Random Forest", rf_model), ("XGBoost", xgb_model), ("LightGBM", lgb_model)]:
    pred_log = model.predict(X_test)[0]
    pred_sec = np.expm1(pred_log)
    print(f"{name}: log={pred_log:.4f} | {pred_sec:.0f} giây | {pred_sec/60:.1f} phút")