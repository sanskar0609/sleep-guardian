import cv2
import numpy as np
import wave
import struct

def create_test_assets():
    print("Generating dummy test image...")
    # Create a 640x640 dummy image with RGB noise
    img = np.random.randint(0, 255, (640, 640, 3), dtype=np.uint8)
    cv2.imwrite("test_image.jpg", img)
    
    print("Generating dummy test audio (1 second of 22050Hz noise)...")
    sample_rate = 22050
    duration = 1.0
    num_samples = int(sample_rate * duration)
    
    # Generate random audio data between -32767 and 32767
    audio_data = np.random.randint(-32767, 32767, num_samples)
    
    with wave.open("test_audio.wav", 'w') as wav_file:
        wav_file.setnchannels(1) # Mono
        wav_file.setsampwidth(2) # 2 bytes per sample
        wav_file.setframerate(sample_rate)
        for s in audio_data:
            wav_file.writeframes(struct.pack('h', s))

if __name__ == "__main__":
    create_test_assets()
    print("Assets created successfully.")
