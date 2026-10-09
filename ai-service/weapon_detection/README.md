# Weapon Detection Subsystem - SleepGuardian

This module provides an isolated, robust, and real-time computer vision subsystem for active weapon tracking within the SleepGuardian CCTV monitoring ecosystem. 

**Academic & Metrics Profile:** Please review `results/final_report.md` for our full 28-point documentation covering validation setups, precision constraints, and future scalability constraints.

## Disclaimer
> This artificial intelligence module strictly operates as an abstract machine vision utility tracking pixel arrays. High-confidence model classification output is expressly **not objective proof** that an individual target is definitively holding a weapon in the real world. Real-time visual tracking serves as an alert aid only.

## Features & Integration Points
- **Architecture**: Powered natively locally on lightweight **YOLO11n** architecture avoiding cloud latency bounds.
- **Classes Supported**: Detects six distinct objects natively: `Pistol`, `Knife`, `Smartphone`, `Purse`, `Bill`, `Card`.
- **Alert Generation**: Only targets classified conclusively as **Pistol** or **Knife** trigger automated safety events across the macro architecture.
- **ByteTrack & Temporal Confirmation**: Built-in logic inherently refuses ghosting false positives by forcing object IDs to sustain tracking blocks consecutively across a customized `TemporalTracker` prior to endpoint dispatch. 
- **Separation of Concerns**: Deployed inside an insulated Spring Boot Safety Controller bypassing standard sleep metrics without collision. Fully visualized on a bespoke React Alerting layout.

See the scripts directory natively to trigger training iterations or infer configurations dynamically.