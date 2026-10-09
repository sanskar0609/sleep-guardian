import os
import glob
import json
import yaml
import csv
import random
try:
    import cv2
except ImportError:
    pass
from collections import defaultdict
import math

def load_yaml(path):
    with open(path, 'r') as f:
        return yaml.safe_load(f)

def run_analysis(dataset_dir="e:/collabe project/mega_project/sleep-guardian/ai-service/weapon-detection",
                 output_dir="e:/collabe project/mega_project/sleep-guardian/ai-service/weapon_detection/results/dataset_analysis"):
    
    os.makedirs(output_dir, exist_ok=True)
    samples_dir = os.path.join(output_dir, "annotated_samples")
    os.makedirs(samples_dir, exist_ok=True)
    
    data_yaml_path = os.path.join(dataset_dir, "data.yaml")
    data_yaml = load_yaml(data_yaml_path)
    class_names = data_yaml.get("names", [])
    nc = len(class_names)
    
    splits = ["train", "val", "test"]
    
    stats = {
        "images_per_split": defaultdict(int),
        "missing_labels": [],
        "empty_labels": [],
        "malformed_annotations": [],
        "duplicate_images_across_splits": [],
        "images_with_multiple_classes": [],
        "images_with_multiple_same_class": [],
        "very_small_bboxes": [],
        "very_large_bboxes": []
    }
    
    class_stats = {name: {
        "total_annotations": 0,
        "images_containing": set(),
        "bbox_areas": [],
        "bbox_aspect_ratios": []
    } for name in class_names}
    
    objects_per_image = []
    
    seen_images = {}
    
    small_area_thresh = 0.001
    large_area_thresh = 0.90
    
    sample_images = {
        "train": [], "val": [], "test": []
    }
    class_sample_images = {name: [] for name in class_names}
    
    total_annotations = 0
    
    for split in splits:
        img_dir = os.path.join(dataset_dir, split, "images")
        lbl_dir = os.path.join(dataset_dir, split, "labels")
        
        if not os.path.exists(img_dir):
            continue
            
        images = glob.glob(os.path.join(img_dir, "*.*"))
        stats["images_per_split"][split] = len(images)
        random.shuffle(images)
        
        sample_images[split] = images[:5] # keep a few for visual samples
        
        for img_path in images:
            img_name = os.path.basename(img_path)
            
            if img_name in seen_images:
                stats["duplicate_images_across_splits"].append(img_name)
            seen_images[img_name] = split
            
            lbl_name = os.path.splitext(img_name)[0] + ".txt"
            lbl_path = os.path.join(lbl_dir, lbl_name)
            
            if not os.path.exists(lbl_path):
                stats["missing_labels"].append(img_path)
                objects_per_image.append(0)
                continue
                
            if os.path.getsize(lbl_path) == 0:
                stats["empty_labels"].append(lbl_path)
                objects_per_image.append(0)
                continue
                
            with open(lbl_path, 'r') as f:
                lines = f.readlines()
                
            objects_per_image.append(len(lines))
            classes_in_image = set()
            class_counts_in_image = defaultdict(int)
            
            for line_idx, line in enumerate(lines):
                parts = line.strip().split()
                if len(parts) != 5:
                    stats["malformed_annotations"].append({"file": lbl_path, "line": line_idx+1})
                    continue
                
                try:
                    cls_id = int(parts[0])
                    x, y, w, h = map(float, parts[1:])
                    
                    if cls_id < 0 or cls_id >= nc:
                        stats["malformed_annotations"].append({"file": lbl_path, "reason": "invalid class_id"})
                        continue
                        
                    cls_name = class_names[cls_id]
                    area = w * h
                    aspect_ratio = w / h if h > 0 else 0
                    
                    if area < small_area_thresh:
                        stats["very_small_bboxes"].append({"file": lbl_path, "area": area})
                    if area > large_area_thresh:
                        stats["very_large_bboxes"].append({"file": lbl_path, "area": area})
                        
                    class_stats[cls_name]["total_annotations"] += 1
                    class_stats[cls_name]["images_containing"].add(img_path)
                    class_stats[cls_name]["bbox_areas"].append(area)
                    class_stats[cls_name]["bbox_aspect_ratios"].append(aspect_ratio)
                    
                    classes_in_image.add(cls_id)
                    class_counts_in_image[cls_id] += 1
                    total_annotations += 1
                    
                    if len(class_sample_images[cls_name]) < 5:
                        class_sample_images[cls_name].append((img_path, lbl_path))

                except ValueError:
                    stats["malformed_annotations"].append({"file": lbl_path, "line": line_idx+1})
                    
            if len(classes_in_image) > 1:
                stats["images_with_multiple_classes"].append(lbl_path)
                
            for c_id, count in class_counts_in_image.items():
                if count > 1:
                    stats["images_with_multiple_same_class"].append(lbl_path)
                    break
                    
    # Compile CSVs and JSON
    class_dist_rows = [["class_name", "total_annotations", "images_containing", "percentage_of_total"]]
    bbox_stat_rows = [["class_name", "avg_area", "min_area", "max_area", "avg_aspect_ratio"]]
    
    for name in class_names:
        c_stats = class_stats[name]
        tot = c_stats["total_annotations"]
        images_count = len(c_stats["images_containing"])
        perc = (tot / total_annotations * 100) if total_annotations > 0 else 0
        
        areas = c_stats["bbox_areas"]
        ars = c_stats["bbox_aspect_ratios"]
        
        avg_area = sum(areas) / len(areas) if len(areas) > 0 else 0
        min_area = min(areas) if len(areas) > 0 else 0
        max_area = max(areas) if len(areas) > 0 else 0
        avg_ar = sum(ars) / len(ars) if len(ars) > 0 else 0
        
        class_dist_rows.append([name, tot, images_count, f"{perc:.2f}%"])
        bbox_stat_rows.append([name, avg_area, min_area, max_area, avg_ar])
        
    with open(os.path.join(output_dir, "class_distribution.csv"), "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerows(class_dist_rows)
        
    with open(os.path.join(output_dir, "bbox_statistics.csv"), "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerows(bbox_stat_rows)
        
    json_stats = {
        "images_per_split": dict(stats["images_per_split"]),
        "total_annotations": total_annotations,
        "missing_labels_count": len(stats["missing_labels"]),
        "empty_labels_count": len(stats["empty_labels"]),
        "malformed_annotations_count": len(stats["malformed_annotations"]),
        "duplicate_images_across_splits_count": len(stats["duplicate_images_across_splits"]),
        "images_with_multiple_classes_count": len(stats["images_with_multiple_classes"]),
        "images_with_multiple_same_class_count": len(stats["images_with_multiple_same_class"]),
        "very_small_bboxes_count": len(stats["very_small_bboxes"]),
        "very_large_bboxes_count": len(stats["very_large_bboxes"]),
        "average_objects_per_image": sum(objects_per_image)/len(objects_per_image) if objects_per_image else 0
    }
    
    with open(os.path.join(output_dir, "dataset_statistics.json"), "w") as f:
        json.dump(json_stats, f, indent=4)
        
    # Generate Visual Samples
    try:
        import cv2
        def draw_sample(img_p, out_name):
            try:
                img = cv2.imread(img_p)
                if img is None: return
                h_img, w_img = img.shape[:2]
                lbl_p = os.path.splitext(img_p)[0].replace('images', 'labels') + ".txt"
                if os.path.exists(lbl_p):
                    with open(lbl_p, 'r') as f:
                        for line in f:
                            parts = line.strip().split()
                            if len(parts) == 5:
                                cid = int(parts[0])
                                cname = class_names[cid] if cid < nc else str(cid)
                                x, y, w, h = map(float, parts[1:])
                                start_x = int((x - w/2) * w_img)
                                start_y = int((y - h/2) * h_img)
                                end_x = int((x + w/2) * w_img)
                                end_y = int((y + h/2) * h_img)
                                cv2.rectangle(img, (start_x, start_y), (end_x, end_y), (0, 255, 0), 2)
                                cv2.putText(img, cname, (start_x, max(start_y-5, 10)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
                cv2.imwrite(os.path.join(samples_dir, out_name), img)
            except Exception as e:
                print(f"Error drawing {img_p}: {e}")

        # draw some random split samples
        for split_name, imgs in sample_images.items():
            for i, p in enumerate(imgs[:3]):
                draw_sample(p, f"{split_name}_sample_{i}.jpg")
                
        # draw some class samples
        for cname, items in class_sample_images.items():
            for i, (img_p, p_l) in enumerate(items[:2]):
                draw_sample(img_p, f"class_{cname}_{i}.jpg")
                
    except ImportError:
        print("cv2 not found, skipping visual samples")
        
    # Generate quality_report.md
    with open(os.path.join(output_dir, "quality_report.md"), "w") as f:
        f.write("# Dataset Quality Analysis Report\n\n")
        
        f.write("## 1. Overview\n")
        f.write(f"- **Total Annotations:** {total_annotations}\n")
        for spl, cnf in stats["images_per_split"].items():
            f.write(f"- **{spl.capitalize()} Images:** {cnf}\n")
        f.write(f"- **Average Objects per Image:** {json_stats['average_objects_per_image']:.2f}\n\n")
        
        f.write("## 2. Issues & Anomalies\n")
        f.write(f"- **Missing labels:** {json_stats['missing_labels_count']}\n")
        f.write(f"- **Empty labels:** {json_stats['empty_labels_count']}\n")
        f.write(f"- **Malformed annotations:** {json_stats['malformed_annotations_count']}\n")
        f.write(f"- **Duplicate images:** {json_stats['duplicate_images_across_splits_count']}\n")
        f.write(f"- **Very small bboxes (<0.1% area):** {json_stats['very_small_bboxes_count']}\n")
        f.write(f"- **Very large bboxes (>90% area):** {json_stats['very_large_bboxes_count']}\n\n")
        
        f.write("## 3. Co-occurrence\n")
        f.write(f"- **Images with multiple classes:** {json_stats['images_with_multiple_classes_count']}\n")
        f.write(f"- **Images with >1 instance of same class:** {json_stats['images_with_multiple_same_class_count']}\n\n")
        
        f.write("## 4. Class Distribution\n")
        f.write("| Class | Total Annotations | Images Containing | Percentage |\n")
        f.write("|-------|-------------------|-------------------|------------|\n")
        for row in class_dist_rows[1:]:
            f.write(f"| {row[0]} | {row[1]} | {row[2]} | {row[3]} |\n")
            
        f.write("\n## 5. Bounding Box Statistics\n")
        f.write("| Class | Avg Area | Min Area | Max Area | Avg Aspect Ratio |\n")
        f.write("|-------|----------|----------|----------|------------------|\n")
        for row in bbox_stat_rows[1:]:
            f.write(f"| {row[0]} | {row[1]:.4f} | {row[2]:.6f} | {row[3]:.4f} | {row[4]:.2f} |\n")

if __name__ == "__main__":
    run_analysis()
    print("Analysis complete")
