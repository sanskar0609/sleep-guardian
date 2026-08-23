import av

for filename in ["test1.mp4", "test.mp4", "output.mp4"]:
    try:
        container = av.open(f"ai-service/videos/{filename}")
        print(f"Streams found in 'ai-service/videos/{filename}':")
        for i, s in enumerate(container.streams):
            print(f"  Stream {i}: type={s.type}, name={s.name}, id={s.id}")
    except Exception as e:
        print(f"Error on {filename}: {e}")
