import os
import sys
import zipfile
import shutil
import argparse

def create_colab_data_yaml(target_path):
    yaml_content = """# Colab Dataset Configuration for SleepGuardian Weapon Detection
path: /content/dataset
train: train/images
val: val/images
test: test/images

names:
  0: pistol
  1: smartphone
  2: knife
  3: monedero
  4: billete
  5: tarjeta

nc: 6
"""
    with open(target_path, "w", encoding="utf-8") as f:
        f.write(yaml_content)
    print(f"[OK] Generated Colab data.yaml at: {target_path}")

def zip_dataset(source_dir, output_zip, max_train_samples=None):
    source_dir = os.path.abspath(source_dir)
    output_zip = os.path.abspath(output_zip)
    
    if not os.path.exists(source_dir):
        print(f"[ERROR] Source dataset directory not found: {source_dir}")
        return False

    print(f"--- Packaging Dataset for Google Colab ---")
    print(f"Source: {source_dir}")
    print(f"Target Zip: {output_zip}")
    if max_train_samples:
        print(f"Mode: Compact ({max_train_samples} training samples)")
    else:
        print(f"Mode: Full Dataset")

    # Temporary directory to stage files with Colab data.yaml
    temp_stage = os.path.join(os.path.dirname(output_zip), "_temp_colab_stage")
    if os.path.exists(temp_stage):
        shutil.rmtree(temp_stage)
    os.makedirs(temp_stage, exist_ok=True)

    try:
        # Create colab data.yaml
        create_colab_data_yaml(os.path.join(temp_stage, "data.yaml"))

        # Copy splits
        for split in ["train", "val", "test"]:
            src_split_img = os.path.join(source_dir, split, "images")
            src_split_lbl = os.path.join(source_dir, split, "labels")
            
            dst_split_img = os.path.join(temp_stage, split, "images")
            dst_split_lbl = os.path.join(temp_stage, split, "labels")
            
            os.makedirs(dst_split_img, exist_ok=True)
            os.makedirs(dst_split_lbl, exist_ok=True)

            if not os.path.exists(src_split_img):
                print(f"[WARN] Split images not found: {src_split_img}")
                continue

            all_imgs = [f for f in os.listdir(src_split_img) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp'))]
            
            # If compact mode applied to train
            if split == "train" and max_train_samples and len(all_imgs) > max_train_samples:
                all_imgs = all_imgs[:max_train_samples]

            print(f"Copying {len(all_imgs)} images for {split} split...")
            for img_name in all_imgs:
                base_name = os.path.splitext(img_name)[0]
                lbl_name = base_name + ".txt"

                # Copy image
                src_i = os.path.join(src_split_img, img_name)
                dst_i = os.path.join(dst_split_img, img_name)
                shutil.copy2(src_i, dst_i)

                # Copy label if exists
                src_l = os.path.join(src_split_lbl, lbl_name)
                dst_l = os.path.join(dst_split_lbl, lbl_name)
                if os.path.exists(src_l):
                    shutil.copy2(src_l, dst_l)

        # Create Zip archive
        print(f"\nCompressing into {output_zip} ...")
        with zipfile.ZipFile(output_zip, 'w', zipfile.ZIP_DEFLATED) as zipf:
            for root, dirs, files in os.walk(temp_stage):
                for file in files:
                    full_path = os.path.join(root, file)
                    rel_path = os.path.relpath(full_path, temp_stage)
                    zipf.write(full_path, rel_path)

        zip_size_mb = os.path.getsize(output_zip) / (1024 * 1024)
        print(f"[SUCCESS] Dataset packaged successfully!")
        print(f"Archive file: {output_zip} ({zip_size_mb:.2f} MB)")
        print(f"\nNext Steps:")
        print(f"1. Upload '{os.path.basename(output_zip)}' to Google Drive or directly to Google Colab.")
        print(f"2. Open 'Train_Weapon_Detection_YOLO11_Colab.ipynb' in Google Colab.")
        print(f"3. Run all cells on free T4 GPU to train the model!")
        return True

    finally:
        if os.path.exists(temp_stage):
            shutil.rmtree(temp_stage)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Package Weapon Dataset for Google Colab")
    parser.add_argument("--source", default=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "weapon-detection"), help="Path to weapon-detection dataset")
    parser.add_argument("--output", default=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "weapon_dataset.zip"), help="Path to output zip archive")
    parser.add_argument("--compact", action="store_true", help="Package a compact dataset (~1,000 train samples) for quick upload on low-speed internet")
    args = parser.parse_args()

    max_samples = 1200 if args.compact else None
    zip_dataset(args.source, args.output, max_train_samples=max_samples)

