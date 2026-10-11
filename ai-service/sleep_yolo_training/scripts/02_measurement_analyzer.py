import os
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt

def main():
    meas_path = os.path.join("..", "results", "label_analysis", "heuristic_measurements.csv")
    if not os.path.exists(meas_path):
        return
        
    df = pd.read_csv(meas_path)
    
    # Filter valid
    angles = df["spine_angle"].dropna()
    movs = df["movement_score"].dropna()
    
    print("--- SPINE ANGLE ---")
    if len(angles) > 0:
        print(f"Minimum spine angle: {angles.min():.2f}")
        print(f"Maximum spine angle: {angles.max():.2f}")
        print(f"Mean: {angles.mean():.2f}")
        print(f"Median: {angles.median():.2f}")
        print(f"25th percentile: {np.percentile(angles, 25):.2f}")
        print(f"50th percentile: {np.percentile(angles, 50):.2f}")
        print(f"75th percentile: {np.percentile(angles, 75):.2f}")
        print(f"90th percentile: {np.percentile(angles, 90):.2f}")
        
    print("\n--- MOVEMENT ---")
    if len(movs) > 0:
        print(f"Minimum movement: {movs.min():.2f}")
        print(f"Maximum movement: {movs.max():.2f}")
        print(f"Mean: {movs.mean():.2f}")
        print(f"Median: {movs.median():.2f}")

    plt.figure()
    plt.hist(angles, bins=30, color='blue', alpha=0.7)
    plt.title("Spine Angle Distribution")
    plt.savefig(os.path.join("..", "results", "label_analysis", "spine_angle_distribution.png"))
    
    plt.figure()
    plt.hist(movs, bins=30, color='red', alpha=0.7)
    plt.title("Movement Distribution")
    plt.savefig(os.path.join("..", "results", "label_analysis", "movement_distribution.png"))

if __name__ == "__main__":
    main()
