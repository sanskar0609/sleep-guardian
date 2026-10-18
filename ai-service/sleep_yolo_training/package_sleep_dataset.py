import os
import sys
import zipfile
import argparse
import csv
import io

def package_sleep_dataset(multiclass_zip=None, stratified_dir=None, output_zip="sleep_dataset.zip", combine=True):
    print("=" * 65, flush=True)
    print("[INFO] SleepGuardian: Packaging Sleep Dataset for Google Colab", flush=True)
    print("=" * 65, flush=True)

    output_zip = os.path.abspath(output_zip)
    output_dir = os.path.dirname(output_zip)
    if output_dir:
        os.makedirs(output_dir, exist_ok=True)

    counts = {
        "train": {"AWAKE": 0, "SLEEPING": 0},
        "val":   {"AWAKE": 0, "SLEEPING": 0},
        "test":  {"AWAKE": 0, "SLEEPING": 0}
    }

    print(f"Target Zip: {output_zip}", flush=True)

    with zipfile.ZipFile(output_zip, "w", zipfile.ZIP_DEFLATED) as out_z:
        # 1. Process Roboflow multiclass zip (streamed directly without temp files)
        if multiclass_zip and os.path.exists(multiclass_zip):
            print(f"\n[INFO] Streaming Roboflow Multiclass Zip: {os.path.basename(multiclass_zip)} ...", flush=True)
            split_map = {"train": "train", "valid": "val", "test": "test"}
            with zipfile.ZipFile(multiclass_zip, "r") as in_z:
                namelist_set = set(in_z.namelist())
                for split_in, split_out in split_map.items():
                    csv_path = f"{split_in}/_classes.csv"
                    if csv_path not in namelist_set:
                        continue
                    csv_data = in_z.read(csv_path).decode("utf-8", errors="ignore")
                    reader = csv.DictReader(io.StringIO(csv_data))
                    for row in reader:
                        cleaned = {k.strip(): v.strip() for k, v in row.items() if k}
                        fname = cleaned.get("filename")
                        if not fname:
                            continue

                        if cleaned.get("awake") == "1":
                            cls_name = "AWAKE"
                        elif cleaned.get("sleep") == "1":
                            cls_name = "SLEEPING"
                        else:
                            continue

                        src_item = f"{split_in}/{fname}"
                        if src_item in namelist_set:
                            img_bytes = in_z.read(src_item)
                            archive_dest = f"{split_out}/{cls_name}/rf_{fname}"
                            out_z.writestr(archive_dest, img_bytes)
                            counts[split_out][cls_name] += 1

            print("Extracted from Roboflow Multiclass:", flush=True)
            for s in ["train", "val", "test"]:
                print(f"  - {s.upper():<5} -> AWAKE: {counts[s]['AWAKE']:>4} | SLEEPING: {counts[s]['SLEEPING']:>4}", flush=True)

        # 2. Process local stratified dataset if combine requested
        if combine and stratified_dir and os.path.exists(stratified_dir):
            print(f"\n[INFO] Appending Local Stratified Dataset from {stratified_dir} ...", flush=True)
            local_added = 0
            for split in ["train", "val", "test"]:
                for cls in ["AWAKE", "SLEEPING"]:
                    src_cls_dir = os.path.join(stratified_dir, split, cls)
                    if not os.path.exists(src_cls_dir):
                        continue
                    for img_name in os.listdir(src_cls_dir):
                        if img_name.lower().endswith(('.jpg', '.jpeg', '.png')):
                            src_path = os.path.join(src_cls_dir, img_name)
                            archive_dest = f"{split}/{cls}/local_{img_name}"
                            out_z.write(src_path, archive_dest)
                            counts[split][cls] += 1
                            local_added += 1
            print(f"Added {local_added} local images.", flush=True)

    total_images = sum(counts[s]["AWAKE"] + counts[s]["SLEEPING"] for s in ["train", "val", "test"])
    zip_size_mb = os.path.getsize(output_zip) / (1024 * 1024)

    print("\n" + "=" * 65, flush=True)
    print(f"[SUCCESS] Packaged {total_images} total images into {output_zip} ({zip_size_mb:.2f} MB)", flush=True)
    print("Final Split Summary:", flush=True)
    for s in ["train", "val", "test"]:
        tot = counts[s]["AWAKE"] + counts[s]["SLEEPING"]
        print(f"  - {s.upper():<5} -> AWAKE: {counts[s]['AWAKE']:>4} | SLEEPING: {counts[s]['SLEEPING']:>4} (Total: {tot:>4})", flush=True)
    print("=" * 65, flush=True)
    return True

if __name__ == "__main__":
    current_dir = os.path.dirname(os.path.abspath(__file__))
    default_stratified = os.path.join(current_dir, "dataset", "yolo_stratified")
    default_multiclass = os.path.join(current_dir, "dataset", "Awake or Sleep.v1i.multiclass.zip")
    default_out = os.path.join(os.path.dirname(current_dir), "sleep_dataset.zip")

    parser = argparse.ArgumentParser(description="Package Sleep Dataset for Google Colab")
    parser.add_argument("--multiclass-zip", default=default_multiclass, help="Path to Awake or Sleep.v1i.multiclass.zip")
    parser.add_argument("--stratified-dir", default=default_stratified, help="Path to yolo_stratified dataset directory")
    parser.add_argument("--output", default=default_out, help="Path to output zip archive")
    parser.add_argument("--no-combine", action="store_true", help="Package only the multiclass zip without combining local images")
    args = parser.parse_args()

    combine_mode = not args.no_combine
    package_sleep_dataset(
        multiclass_zip=args.multiclass_zip,
        stratified_dir=args.stratified_dir,
        output_zip=args.output,
        combine=combine_mode
    )
