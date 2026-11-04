
import os
import sys
import time
import cv2
from ultralytics import YOLO

AI_SERVICE_ROOT = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)
TEST_DIR = os.path.dirname(os.path.abspath(__file__))

sys.path.append(AI_SERVICE_ROOT)

from app.services.sleep_detector import SleepRuleEngine, SleepState

try:
    import mediapipe as mp
except ImportError:
    mp = None


IMAGE_PATH = os.path.join(TEST_DIR, "knife12.png")
OUTPUT_DIR = os.path.join(TEST_DIR, "detection_results")

CONFIDENCE_THRESHOLD = 0.35
WEAPON_CONFIDENCE_THRESHOLD = 0.10

PERSON_MODEL = os.path.join(AI_SERVICE_ROOT, "yolo11n.pt")

MODELS = [
    (
        "Fall Detection",
        os.path.join(AI_SERVICE_ROOT, "sg_fall.pt")
    ),
    (
        "Fight Detection",
        os.path.join(AI_SERVICE_ROOT, "sg_fight.pt")
    ),
    (
        "Weapon Detection",
        os.path.join(AI_SERVICE_ROOT, "weapon_detection", "models", "best.pt")
        if os.path.exists(os.path.join(AI_SERVICE_ROOT, "weapon_detection", "models", "best.pt"))
        else os.path.join(
            AI_SERVICE_ROOT,
            "weapon_detection",
            "runs",
            "baseline",
            "weights",
            "best.pt"
        )
    )
]

WEAPON_CLASSES = {
    "knife",
    "scissors",
    "baseball bat"
}


def load_detections(model, image, conf=CONFIDENCE_THRESHOLD):
    result = model.predict(
        source=image,
        conf=conf,
        verbose=False
    )[0]

    detections = []

    for box in result.boxes:
        class_id = int(box.cls[0].item())
        confidence = float(box.conf[0].item())

        x1, y1, x2, y2 = map(
            int, box.xyxy[0].tolist()
        )

        detections.append({
            "class": result.names[class_id].lower(),
            "confidence": confidence,
            "box": (x1, y1, x2, y2)
        })

    return result, detections


def overlap_ratio(person_box, bed_box):
    px1, py1, px2, py2 = person_box
    bx1, by1, bx2, by2 = bed_box

    ix1 = max(px1, bx1)
    iy1 = max(py1, by1)
    ix2 = min(px2, bx2)
    iy2 = min(py2, by2)

    intersection = max(0, ix2 - ix1) * max(0, iy2 - iy1)
    person_area = max(1, px2 - px1) * max(1, py2 - py1)

    return intersection / person_area


def get_pose_landmarks(pose, image, person_box):
    x1, y1, x2, y2 = person_box
    height, width = image.shape[:2]

    x1 = max(0, min(x1, width - 1))
    y1 = max(0, min(y1, height - 1))
    x2 = max(x1 + 1, min(x2, width))
    y2 = max(y1 + 1, min(y2, height))

    crop = image[y1:y2, x1:x2]

    if crop.size == 0:
        return None, 0, 0

    crop_height, crop_width = crop.shape[:2]
    rgb_crop = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
    result = pose.process(rgb_crop)

    if not result.pose_landmarks:
        return None, crop_width, crop_height

    lm = result.pose_landmarks.landmark

    def point(index):
        p = lm[index]
        return (p.x, p.y, p.visibility)

    landmarks = {
        "left_shoulder": point(11),
        "right_shoulder": point(12),
        "left_hip": point(23),
        "right_hip": point(24)
    }

    return landmarks, crop_width, crop_height


def test_sleep_detection(image):
    print(f"\n{'=' * 55}")
    print("SLEEP STATE DETECTION")
    print("=" * 55)

    if mp is None:
        print("MediaPipe is missing. Install it in your AI venv.")
        return

    model = YOLO(PERSON_MODEL)
    _, detections = load_detections(model, image)

    people = [d for d in detections if d["class"] == "person"]
    beds = [d for d in detections if d["class"] == "bed"]

    print(f"People detected: {len(people)}")
    print(f"Beds detected: {len(beds)}")

    if not people:
        print("SLEEP STATE: UNKNOWN - no person detected")
        return

    if not beds:
        print("SLEEP STATE: UNKNOWN - no bed detected")
        return

    engine = SleepRuleEngine()
    annotated = image.copy()

    with mp.solutions.pose.Pose(
        static_image_mode=True,
        model_complexity=1,
        min_detection_confidence=0.5
    ) as pose:

        for index, person in enumerate(people):
            person_box = person["box"]

            best_bed = max(
                beds,
                key=lambda bed: overlap_ratio(
                    person_box, bed["box"]
                )
            )

            ratio = overlap_ratio(person_box, best_bed["box"])

            landmarks, crop_w, crop_h = get_pose_landmarks(
                pose, image, person_box
            )

            if landmarks is None:
                print(
                    f"Person {index + 1}: UNKNOWN - "
                    "body landmarks unavailable"
                )
                continue

            state, event = engine.update(
                track_id=index + 1,
                person_id=f"test-person-{index + 1}",
                overlap_ratio=ratio,
                pose_landmarks=landmarks,
                crop_width=crop_w,
                crop_height=crop_h,
                current_time=time.time()
            )

            print(f"\nPerson {index + 1}")
            print(f"Bed overlap: {ratio:.1%}")
            print(f"Sleep state: {state}")

            if state == SleepState.SLEEPING:
                label = "SLEEPING"
            elif state == SleepState.POSSIBLY_SLEEPING:
                label = "POSSIBLY SLEEPING"
            else:
                label = "AWAKE"

            x1, y1, x2, y2 = person_box

            cv2.rectangle(
                annotated, (x1, y1), (x2, y2),
                (0, 255, 0), 2
            )

            cv2.putText(
                annotated, label, (x1, max(25, y1 - 10)),
                cv2.FONT_HERSHEY_SIMPLEX, 0.7,
                (0, 255, 0), 2
            )

            if event:
                print(f"Sleep event: {event}")

    output_path = os.path.join(OUTPUT_DIR, "sleep_detection.jpg")
    cv2.imwrite(output_path, annotated)
    print(f"Annotated image: {output_path}")


def test_other_models(image):
    for name, model_path in MODELS:
        print(f"\n{'=' * 55}")
        print(name.upper())
        print("=" * 55)

        if not os.path.exists(model_path):
            print(f"MODEL NOT FOUND: {model_path}")
            continue

        try:
            model = YOLO(model_path, task="detect")

            # Weapon detection uses a lower threshold.
            threshold = (
                WEAPON_CONFIDENCE_THRESHOLD
                if name == "Weapon Detection"
                else CONFIDENCE_THRESHOLD
            )

            result, detections = load_detections(
                model, image, conf=threshold
            )

            if name == "Weapon Detection":
                weapons = [
                    item for item in detections
                    if item["class"] in WEAPON_CLASSES
                ]

                if weapons:
                    for item in weapons:
                        print(
                            f"WEAPON DETECTED: "
                            f"{item['class'].upper()} | "
                            f"Confidence: {item['confidence']:.1%} | "
                            f"Box: {item['box']}"
                        )
                else:
                    print("NO SUPPORTED WEAPON DETECTED")

                # Keep person and other detections visible in the image.
                for item in detections:
                    print(
                        f"MODEL PREDICTION: {item['class'].upper()} | "
                        f"Confidence: {item['confidence']:.1%}"
                    )

            elif not detections:
                print("NO OBJECT DETECTED")

            else:
                for item in detections:
                    print(
                        f"DETECTED: {item['class'].upper()} | "
                        f"Confidence: {item['confidence']:.1%} | "
                        f"Box: {item['box']}"
                    )

            filename = (
                name.lower()
                .replace(" ", "_")
                .replace("/", "_")
                + ".jpg"
            )

            output_path = os.path.join(OUTPUT_DIR, filename)

            if name == "Weapon Detection":
                # Draw the lower-threshold detections, including the knife.
                annotated = image.copy()

                for item in detections:
                    x1, y1, x2, y2 = item["box"]
                    is_weapon = item["class"] in WEAPON_CLASSES

                    color = (0, 0, 255) if is_weapon else (0, 255, 0)

                    cv2.rectangle(
                        annotated, (x1, y1), (x2, y2), color, 2
                    )

                    label = (
                        f"{'WEAPON: ' if is_weapon else ''}"
                        f"{item['class'].upper()} "
                        f"{item['confidence']:.1%}"
                    )

                    cv2.putText(
                        annotated,
                        label,
                        (x1, max(20, y1 - 8)),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.55,
                        color,
                        2
                    )

                cv2.imwrite(output_path, annotated)
            else:
                cv2.imwrite(output_path, result.plot())

            print(f"Annotated image: {output_path}")

        except Exception as error:
            print(f"ERROR: {error}")


def main():
    print("\nSLEEP GUARDIAN - AI DIAGNOSTICS")
    print("=" * 55)

    if not os.path.exists(IMAGE_PATH):
        print(f"Test image not found: {IMAGE_PATH}")
        return

    image = cv2.imread(IMAGE_PATH)

    if image is None:
        print("Could not read test image.")
        return

    os.makedirs(OUTPUT_DIR, exist_ok=True)

    test_sleep_detection(image)
    test_other_models(image)

    print("\nAll detection tests completed.")
    print(f"Results folder: {OUTPUT_DIR}")


if __name__ == "__main__":
    main()
