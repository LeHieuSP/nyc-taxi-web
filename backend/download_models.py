import gdown
import os

# Thay YOUR_FILE_ID bằng ID từ link Google Drive
# Link dạng: https://drive.google.com/file/d/FILE_ID/view
# Chỉ lấy phần FILE_ID

MODELS = {
    "rf_model.pkl"      : "1XZJ1rIWBYmeH154xjh1fTefdfQ_Agt81",
    "xgb_model_v2.pkl"  : "1E1WM1f4kw4pzn_mTt-e8I9HMquoy9sh_",
    "lgb_model.pkl"     : "1D5xngYNWiPKhUShSxESbw78i9m5xR6Mu",
    "scaler.pkl"        : "14hVF9m0a7QfbIUPNlJTRPvjnBMExh8qh",
}

for filename, file_id in MODELS.items():
    if not os.path.exists(filename):
        print(f"Downloading {filename}...")
        gdown.download(f"https://drive.google.com/uc?id={file_id}", filename, quiet=False)
        print(f"✅ {filename} downloaded!")
    else:
        print(f"✅ {filename} already exists!")