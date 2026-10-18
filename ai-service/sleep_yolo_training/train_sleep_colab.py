"""
SleepGuardian: Standalone Sleep State Classifier Training Script for Google Colab
Trains YOLO11n-cls on GPU for 35 epochs.
Supports:
  - Awake or Sleep.v1i.multiclass.zip (Roboflow Multiclass format with _classes.csv)
  - sleep_dataset.zip (Pre-packaged YOLO classification format)
"""

import os
import sys
import glob
import zipfile
import csv
import io
from ultralytics import YOLO

def setup_dataset():
    dataset_dir = "/content/dataset"
    os.makedirs(dataset_dir, exist_ok=True)

    # Check if already extracted
    if os.path.exists(os.path.join(dataset_dir, "train", "AWAKE")):
        print(f"[OK] Dataset already present at: {dataset_dir}")
        return dataset_dir

    zip_files = glob.glob("/content/*.zip")
    if not zip_files:
        print("[ERROR] No zip archives found in /content.")
        print("Please upload 'Awake or Sleep.v1i.multiclass.zip' or 'sleep_dataset.zip'.")
        sys.exit(1)

    found_any = False
    for zpath in zip_files:
        fname = os.path.basename(zpath)
        try:
            with zipfile.ZipFile(zpath, "r") as z:
                namelist = z.namelist()
                is_multiclass = any("_classes.csv" in item for item in namelist)

                if is_multiclass:
                    print(f"\n[INFO] Detected Roboflow Multiclass Zip: '{fname}'. Organizing into YOLO class folders...")
                    split_map = {"train": "train", "valid": "val", "test": "test"}
                    extracted_count = 0
                    for split_in, split_out in split_map.items():
                        csv_path = f"{split_in}/_classes.csv"
                        if csv_path not in namelist:
                            continue
                        csv_data = z.read(csv_path).decode("utf-8", errors="ignore")
                        reader = csv.DictReader(io.StringIO(csv_data))
                        for row in reader:
                            cleaned = {k.strip(): v.strip() for k, v in row.items() if k}
                            img_name = cleaned.get("filename")
                            if not img_name:
                                continue
                            if cleaned.get("awake") == "1":
                                cls_name = "AWAKE"
                            elif cleaned.get("sleep") == "1":
                                cls_name = "SLEEPING"
                            else:
                                continue

                            target_folder = os.path.join(dataset_dir, split_out, cls_name)
                            os.makedirs(target_folder, exist_ok=True)

                            src_item = f"{split_in}/{img_name}"
                            if src_item in namelist:
                                with open(os.path.join(target_folder, f"rf_{img_name}"), "wb") as out_f:
                                    out_f.write(z.read(src_item))
                                extracted_count += 1
                    print(f"[SUCCESS] Extracted and sorted {extracted_count} images from '{fname}'!")
                    found_any = True
                else:
                    print(f"\n[INFO] Extracting structured dataset archive: '{fname}' ...")
                    z.extractall(dataset_dir)
                    print(f"[SUCCESS] Extracted '{fname}' to {dataset_dir}!")
                    found_any = True
        except Exception as e:
            print(f"[WARN] Failed to process {fname}: {e}")

    if not found_any:
        print("[ERROR] Could not extract any valid dataset images.")
        sys.exit(1)

    return dataset_dir

def main():
    print("=" * 65)
    print("🚀 SleepGuardian: Training YOLO11 Sleep Classifier on Colab")
    print("=" * 65)

    dataset_dir = setup_dataset()

    print("\n[INFO] Initializing YOLO11n-cls architecture...")
    model = YOLO("yolo11n-cls.pt")

    print("[INFO] Starting training...")
    results = model.train(
        data=dataset_dir,
        epochs=35,
        imgsz=224,
        batch=32,
        device=0,
        patience=10,
        project="/content/runs",
        name="sleep_classifier",
        seed=42,
        save=True,
        plots=True,
        exist_ok=True
    )

    print("\n" + "=" * 65)
    print("✅ Training Complete!")
    best_weights = "/content/runs/sleep_classifier/weights/best.pt"
    print(f"Best model weights saved to: {best_weights}")
    print("=" * 65)

if __name__ == "__main__":
    main()
