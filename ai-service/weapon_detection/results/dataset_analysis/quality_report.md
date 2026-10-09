# Dataset Quality Analysis Report

## 1. Overview
- **Total Annotations:** 5859
- **Train Images:** 5002
- **Val Images:** 450
- **Test Images:** 407
- **Average Objects per Image:** 1.00

## 2. Issues & Anomalies
- **Missing labels:** 0
- **Empty labels:** 0
- **Malformed annotations:** 0
- **Duplicate images:** 0
- **Very small bboxes (<0.1% area):** 0
- **Very large bboxes (>90% area):** 242

## 3. Co-occurrence
- **Images with multiple classes:** 0
- **Images with >1 instance of same class:** 0

## 4. Class Distribution
| Class | Total Annotations | Images Containing | Percentage |
|-------|-------------------|-------------------|------------|
| pistol | 1510 | 1510 | 25.77% |
| smartphone | 715 | 715 | 12.20% |
| knife | 2277 | 2277 | 38.86% |
| monedero | 601 | 601 | 10.26% |
| billete | 477 | 477 | 8.14% |
| tarjeta | 279 | 279 | 4.76% |

## 5. Bounding Box Statistics
| Class | Avg Area | Min Area | Max Area | Avg Aspect Ratio |
|-------|----------|----------|----------|------------------|
| pistol | 0.4362 | 0.003002 | 0.9943 | 0.98 |
| smartphone | 0.2466 | 0.003124 | 0.9909 | 0.60 |
| knife | 0.0964 | 0.001673 | 0.8797 | 0.84 |
| monedero | 0.2684 | 0.004421 | 0.9814 | 0.93 |
| billete | 0.2409 | 0.003524 | 0.9955 | 0.86 |
| tarjeta | 0.1993 | 0.001655 | 0.9909 | 0.85 |
