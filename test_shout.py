import torch
import torch.nn as nn
import numpy as np
import librosa
import traceback

class ShoutClassifier(nn.Module):
    def __init__(self):
        super().__init__()
        self.conv1 = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.MaxPool2d(2)
        )
        self.conv2 = nn.Sequential(
            nn.Conv2d(32, 64, kernel_size=3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(),
            nn.MaxPool2d(2)
        )
        self.conv3 = nn.Sequential(
            nn.Conv2d(64, 128, kernel_size=3, padding=1),
            nn.BatchNorm2d(128),
            nn.ReLU(),
            nn.MaxPool2d(2)
        )
        self.pool = nn.AdaptiveAvgPool2d((4, 4))
        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Linear(2048, 256),
            nn.ReLU(),
            nn.Dropout(0.5),
            nn.Linear(256, 64),
            nn.ReLU(),
            nn.Dropout(0.5),
            nn.Linear(64, 2)
        )
        
    def forward(self, x):
        x = self.conv1(x)
        x = self.conv2(x)
        x = self.conv3(x)
        x = self.pool(x)
        x = self.classifier(x)
        return x

try:
    state_data = torch.load("ai-service/sg_shout.pt", map_location="cpu")
    model = ShoutClassifier()
    model.load_state_dict(state_data["model_state_dict"])
    model.eval()
    
    # Generate dummy audio
    audio_window = np.zeros(66150)
    mel_spec = librosa.feature.melspectrogram(
        y=audio_window,
        sr=22050,
        n_fft=2048,
        hop_length=512,
        n_mels=128
    )
    mel_spec_db = librosa.power_to_db(mel_spec, ref=np.max)
    
    # Pad/crop to FIXED_LENGTH (130)
    if mel_spec_db.shape[1] > 130:
        mel_spec_db = mel_spec_db[:, :130]
    elif mel_spec_db.shape[1] < 130:
        mel_spec_db = np.pad(mel_spec_db, ((0, 0), (0, 130 - mel_spec_db.shape[1])))
        
    input_tensor = torch.tensor(mel_spec_db, dtype=torch.float32).unsqueeze(0).unsqueeze(0)
    
    with torch.no_grad():
        out = model(input_tensor)
        probs = torch.softmax(out, dim=1)
        
    with open("shout_results.txt", "w") as f:
        f.write("Success!\n")
        f.write(f"Outputs: {probs.numpy()}\n")
except Exception as e:
    with open("shout_results.txt", "w") as f:
        f.write(f"Error: {str(e)}\n")
        f.write(traceback.format_exc())
