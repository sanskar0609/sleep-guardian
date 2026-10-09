import cv2
import time
import logging
from config import ANDROID_CAMERA_URL
from camera_stream import AndroidCameraStream

# Set up logging for the test script
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")

def main():
    print("=============================================")
    print("   SleepGuardian - Android Camera Test")
    print("=============================================")
    
    if not ANDROID_CAMERA_URL:
        logging.error("ANDROID_CAMERA_URL is not set. Please copy .env.example to .env and input your phone's Wi-Fi IP address.")
        return

    print(f"Target URL: {ANDROID_CAMERA_URL}")
    print("Press 'q' inside the video window to quit.")
    
    try:
        streamer = AndroidCameraStream(ANDROID_CAMERA_URL)
    except ValueError as e:
        logging.error(f"Initialization Failed: {e}")
        return
        
    prev_time = 0
    
    try:
        if not streamer.connect():
            logging.error("Could not capture initial stream. Ensure the Android app is running and your laptop shares the network.")
            return
            
        for frame in streamer.stream():
            # Calculate dynamic FPS
            curr_time = time.time()
            fps = 1 / (curr_time - prev_time) if prev_time > 0 else 0
            prev_time = curr_time
            
            # Print FPS on Window
            cv2.putText(frame, f"FPS: {int(fps)}", (20, 50), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (0, 255, 0), 3)
            cv2.putText(frame, "LIVE ANDROID CAM", (20, 100), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
            
            cv2.imshow("Android Live Stream Demo", frame)
            
            # Press Q on keyboard to exit execution block securely
            if cv2.waitKey(1) & 0xFF == ord('q'):
                logging.info("User requested exit ('q' pressed).")
                break
                
    except KeyboardInterrupt:
        logging.info("Interrupted from terminal.")
    finally:
        # Guarantee OpenCV handles kill appropriately avoiding freeze
        streamer.release()
        cv2.destroyAllWindows()
        print("Test concluded safely.")

if __name__ == "__main__":
    main()
