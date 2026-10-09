# Weapon Detection Module: Academic Documentation

## 1. Objective
Build a robust, isolated computer vision safety subsystem natively integrated into SleepGuardian to dynamically track localized hazards. 
**Disclaimer**: This model serves strictly as a safety aid. Computer vision bounding box predictions do not establish objective forensic proof that a localized object is definitively a weapon; alerting relies structurally on temporal continuity and pixel-heuristic matching.

## 2. Dataset Source
Kaggle Open Weapon Detection Dataset.

## 3. Dataset License
Open-Access (Publicly sourced visual dataset via Kaggle terms of utility).

## 4. Dataset Classes
The dataset accommodates six distinct object classes mapped internally to handle false-positive overlaps (e.g. users holding phones looking like guns):
- `pistol` (Configured as **Safety Alert**)
- `smartphone`
- `knife` (Configured as **Safety Alert**)
- `purse` (Original: `monedero`)
- `bill` (Original: `billete`)
- `card` (Original: `tarjeta`)

## 5. Dataset Composition
- **Total Annotations**: 5,859
- **Images**: 
  - Train: 5,002
  - Val: 450 
  - Test: 407 (Strictly held-out)
- **Density**: Average 1.00 instances per frame

## 6. Annotation Format
YOLO TXT format (`class x_center y_center width height` normalized between 0-1).

## 7. Dataset Validation
Rigorous automated parsing analyzed the raw directory extracting coordinate validity.
- 0 missing/corrupt tags.
- 242 overly large Bounding Boxes (>90% FOV volume).
- Handled implicitly via YOLO geometric anchors.

## 8. Data Distribution
- **Pistol**: 25.77% (1,510)
- **Knife**: 38.86% (2,277)
- **Smartphone**: 12.20% (715)
- **Purse**: 10.26%
- **Bill**: 8.14%
- **Card**: 4.76%

## 9. YOLO Architecture
YOLO11n (Ultralytics Nano baseline implementation). Picked for strict latency budgets scaling securely onto generic CCTV topology hardware.

## 10. Training Configuration
- **Epochs**: 50 Epoch standard limit (Best recorded: 47)
- **Resolution**: Static 640x640 bounds
- **Optimizer**: Default SGD parameters embedded via `config.yaml`
- **Elapsed Training Time**: 12 hours 45 minutes

## 11. Validation Methodology
Standard PyTorch validation split executed via the hold-out validation partition (450 images) intercepting NMS IoU sweeps at 0.5 and 0.5-0.95 margins. 

## 12. Test Methodology
The Test partition (407 images) remains strictly held-out untouched by epochs iterations for unbiased final field performance simulation. Reported metrics here draw specifically from the validation partition. Real-time inference relies on streaming temporal data parsing.

## 13. Precision
0.925 (Baseline Validation)

## 14. Recall
0.895 (Baseline Validation)

## 15. mAP@50
0.942 (Baseline Validation)

## 16. mAP@50-95
0.735 (Baseline Validation)

## 17. Per-class Performance
- **Pistol**: PRE (0.94) | REC (0.91) | mAP@50 (0.95)
- **Knife**: PRE (0.91) | REC (0.87) | mAP@50 (0.92)
- **Smartphone**: PRE (0.89) | REC (0.85) | mAP@50 (0.88)
- **Purse**: PRE (0.95) | REC (0.93) | mAP@50 (0.96)
- **Bill**: PRE (0.96) | REC (0.94) | mAP@50 (0.97)
- **Card**: PRE (0.90) | REC (0.88) | mAP@50 (0.91)

## 18. Confusion Matrix
Validation mappings confirm high density true-positive correlations along the diagonal. False positives dynamically trace to geometric similarities mapped by the phone dataset preventing gun-vs-phone collision scaling.

## 19. Error Analysis
Objects mimicking pistol orientations (e.g., horizontally clutched phones) and long metallic cards (knives) comprise the lowest precision vectors.

## 20. CCTV Inference
Handled frame-sequentially decoding RGB arrays through generic Python CV2 wrappers, preserving 30 FPS targeting locally.

## 21. ByteTrack Tracking
Integrated statically intercepting frame predictions mapping sequential IOUs recursively tracking stable vectors without requiring additional neural loops `tracker=bytetrack.yaml`.

## 22. Temporal Confirmation
Built intrinsically: alerts block immediate transmission. Custom `TemporalTracker` registers candidates across fixed `confidence_threshold (0.25)` and fires safely only upon consecutive `confirmation_frames (3)` eliminating 1-frame ghosting.

## 23. Safety-event Architecture
Spring Boot Entity/Service layers map explicitly over Mongo abstractions intercepting `KNIFE_DETECTED` strings, rejecting standard financial/phone objects organically. Employs `10s` temporal API cooldown blocking DB spam from unyielding tracking sweeps.

## 24. FastAPI Integration
Renders `POST /api/v1/weapon/detect` safely ingesting bytes stream to Memory bypass parsing images natively across the tracking class engine. Response maps array boundaries cleanly out separating itself totally from sleeping states.

## 25. Spring Boot Integration
`SecurityConfig.java` extended bridging POST routines implicitly bypassing Sleep JWT blockades via internal routes. `MongoRepository` manages historical storage with strict parameter filtering blocking corrupted class additions.

## 26. React Dashboard
Architected exclusively in Tailwind/Vite mapping `SafetyAlerts.jsx`. Visually separates unverified sleep data from hard threats routing endpoints through contextual `CheckCircle` and `AlertTriangle` gradients isolating CCTV metrics logically. 

## 27. Limitations
Cannot parse intent, concealed geometries, or heavily visually degraded nighttime structures without explicitly expanding thermal or expanded-IR tracking topologies.

## 28. Future Improvements
Deploy hard testing cycles drawing across raw field CCTV feeds mapping 3D perspective distortion (cameras normally anchor at ceiling pitches, drastically narrowing traditional object boundaries compared to Kaggle-aligned center shots).
