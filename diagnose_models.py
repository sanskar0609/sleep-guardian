import torch

path = "ai-service/sg_shout.pt"
try:
    data = torch.load(path, map_location="cpu")
    with open("shout_state_dict.txt", "w") as f:
        if "model_state_dict" in data:
            state = data["model_state_dict"]
            for k, v in state.items():
                f.write(f"Key: {k:<30} | Shape: {list(v.shape)}\n")
        else:
            f.write("No model_state_dict found\n")
except Exception as e:
    with open("shout_state_dict.txt", "w") as f:
        f.write(f"Failed: {str(e)}")
