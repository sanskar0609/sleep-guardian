import os
import glob

def verify():
    yolo_dir = '../dataset/yolo_stratified'
    subjects = {'train': set(), 'val': set(), 'test': set()}
    videos = {'train': set(), 'val': set(), 'test': set()}
    frames = {'train': set(), 'val': set(), 'test': set()}
    
    for split in ['train', 'val', 'test']:
        for cls in ['AWAKE', 'SLEEPING']:
            folder = os.path.join(yolo_dir, split, cls)
            if not os.path.exists(folder): continue
            
            for img in glob.glob(os.path.join(folder, '*.jpg')):
                basename = os.path.basename(img)
                subj = basename.split('_')[0]
                vid = basename.split('_f')[0]
                
                subjects[split].add(subj)
                videos[split].add(vid)
                frames[split].add(basename)
                
    leak_subj = subjects['train'].intersection(subjects['val']) or subjects['train'].intersection(subjects['test']) or subjects['val'].intersection(subjects['test'])
    leak_vid = videos['train'].intersection(videos['val']) or videos['train'].intersection(videos['test']) or videos['val'].intersection(videos['test'])
    leak_frame = frames['train'].intersection(frames['val']) or frames['train'].intersection(frames['test']) or frames['val'].intersection(frames['test'])
    
    import json
    with open('../results/split_analysis/duplicate_check.json', 'w') as f:
        json.dump({
            "subject_leakage": bool(leak_subj),
            "video_leakage": bool(leak_vid),
            "frame_leakage": bool(leak_frame)
        }, f)
        
    print(f"Subject leakage: {bool(leak_subj)}")
    print(f"Video leakage: {bool(leak_vid)}")
    print(f"Frame duplicate leakage: {bool(leak_frame)}")

if __name__ == '__main__':
    verify()
