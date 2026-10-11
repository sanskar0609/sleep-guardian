import os
import pandas as pd

def main():
    expA = os.path.join("..", "dataset", "person_crops", "pseudo_labels_expA.csv")
    expB = os.path.join("..", "dataset", "person_crops", "pseudo_labels_expB.csv")
    
    comparisons = []
    
    for name, path, dur in [("A", expA, 5), ("B", expB, 3)]:
        if not os.path.exists(path):
            continue
        df = pd.read_csv(path)
        counts = df["pseudo_label"].value_counts().to_dict()
        awake = counts.get("AWAKE", 0)
        sleeping = counts.get("SLEEPING", 0)
        uncertain = counts.get("UNCERTAIN", 0)
        total = awake + sleeping + uncertain
        pct = (sleeping / total * 100) if total > 0 else 0
        
        comparisons.append({
            "experiment": name,
            "min_sleep_duration": dur,
            "spine_angle_threshold": 60,
            "awake": awake,
            "sleeping": sleeping,
            "uncertain": uncertain,
            "sleeping_percentage": f"{pct:.2f}%"
        })
        
    res_df = pd.DataFrame(comparisons)
    res_df.to_csv(os.path.join("..", "results", "label_experiments", "comparison.csv"), index=False)
    print(res_df.to_string())

if __name__ == "__main__":
    main()
