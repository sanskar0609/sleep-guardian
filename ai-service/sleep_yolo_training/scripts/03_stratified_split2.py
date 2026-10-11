import os
import shutil
import pandas as pd
import numpy as np

def main():
    crops_dir = '../dataset/person_crops'
    labels_csv = os.path.join(crops_dir, 'pseudo_labels.csv')
    quality_csv = '../dataset/quality_report.csv'
    
    df = pd.read_csv(labels_csv)
    df = df[df['pseudo_label'].isin(['AWAKE', 'SLEEPING'])]
    
    q_df = pd.read_csv(quality_csv)
    valid_paths = set(q_df[q_df['status'] != 'Reject']['image'].apply(lambda x: os.path.basename(x.replace('\\\\', '/'))))
    
    def get_fname(row):
        return f"{row['subject']}_{row['video'].replace('.avi','')}_f{row['frame_idx']}.jpg"
    
    df['fname'] = df.apply(get_fname, axis=1)
    df = df[df['fname'].isin(valid_paths)]
    
    subj_stats = []
    subjects = df['subject'].unique()
    for subj in subjects:
        sub_df = df[df['subject'] == subj]
        aw = len(sub_df[sub_df['pseudo_label'] == 'AWAKE'])
        sl = len(sub_df[sub_df['pseudo_label'] == 'SLEEPING'])
        tot = aw + sl
        pct = (sl / tot * 100) if tot > 0 else 0
        subj_stats.append({
            'subject_id': subj, 'total_samples': tot, 'awake_samples': aw, 'sleeping_samples': sl, 'uncertain_samples': 0, 'sleeping_percentage': round(pct, 2)
        })
        
    subj_df = pd.DataFrame(subj_stats).sort_values('sleeping_samples', ascending=False)
    
    n_splits = 20000
    np.random.seed(42)
    best_score = float('inf')
    best_split = None
    best_counts = None
    
    tot_aw = len(df[df['pseudo_label'] == 'AWAKE'])
    tot_sl = len(df[df['pseudo_label'] == 'SLEEPING'])
    tot_samples = tot_aw + tot_sl
    
    # Pre-cache subject counts in a dict for fast lookup
    subj_dict = {}
    for _, row in subj_df.iterrows():
        subj_dict[row['subject_id']] = {'AWAKE': row['awake_samples'], 'SLEEPING': row['sleeping_samples']}
        
    for i in range(n_splits):
        shuffled = np.random.permutation(subjects)
        n = len(shuffled)
        
        n_tr = int(n * 0.70) + np.random.randint(-2, 3)
        n_v = int(n * 0.15) + np.random.randint(-1, 2)
        n_tr = max(1, min(n - 2, n_tr))
        n_v = max(1, min(n - n_tr - 1, n_v))
        
        tr_sub = list(shuffled[:n_tr])
        v_sub = list(shuffled[n_tr:n_tr+n_v])
        te_sub = list(shuffled[n_tr+n_v:])
        
        counts = {'train': {'AWAKE': 0, 'SLEEPING': 0}, 'val': {'AWAKE': 0, 'SLEEPING': 0}, 'test': {'AWAKE': 0, 'SLEEPING': 0}}
        for s in tr_sub:
            counts['train']['AWAKE'] += subj_dict[s]['AWAKE']
            counts['train']['SLEEPING'] += subj_dict[s]['SLEEPING']
        for s in v_sub:
            counts['val']['AWAKE'] += subj_dict[s]['AWAKE']
            counts['val']['SLEEPING'] += subj_dict[s]['SLEEPING']
        for s in te_sub:
            counts['test']['AWAKE'] += subj_dict[s]['AWAKE']
            counts['test']['SLEEPING'] += subj_dict[s]['SLEEPING']
            
        valid = True
        for s in ['train', 'val', 'test']:
            if counts[s]['AWAKE'] < 20 or counts[s]['SLEEPING'] < 20: 
                valid = False; break
        if not valid: continue
            
        sz_tr = sum(counts['train'].values()) / tot_samples
        sz_v = sum(counts['val'].values()) / tot_samples
        sz_te = sum(counts['test'].values()) / tot_samples
        sz_penalty = abs(sz_tr - 0.70) + abs(sz_v - 0.15) + abs(sz_te - 0.15)
        
        base_aw = tot_aw / tot_samples
        c_aw_tr = counts['train']['AWAKE'] / max(1, sum(counts['train'].values()))
        c_aw_v = counts['val']['AWAKE'] / max(1, sum(counts['val'].values()))
        c_aw_te = counts['test']['AWAKE'] / max(1, sum(counts['test'].values()))
        cls_penalty = abs(c_aw_tr - base_aw) + abs(c_aw_v - base_aw) + abs(c_aw_te - base_aw)
        
        score = sz_penalty + cls_penalty * 2.0
        
        if score < best_score:
            best_score = score
            best_split = {'train': tr_sub, 'val': v_sub, 'test': te_sub}
            best_counts = counts
            
    if best_split is None:
        print('NO FEASIBLE SUBJECT-INDEPENDENT SPLIT FOUND')
    else:
        print('Best split found:')
        print(best_counts)
        print(best_split)
        manifest = []
        for s, subs in best_split.items():
            for sub in subs: manifest.append({'subject_id': sub, 'split': s})
        pd.DataFrame(manifest).to_csv('../results/split_analysis/final_split_manifest.csv', index=False)
        
        out_dir = '../dataset/yolo_stratified'
        if os.path.exists(out_dir): shutil.rmtree(out_dir)
        for s in ['train', 'val', 'test']:
            for c in ['AWAKE', 'SLEEPING']: os.makedirs(os.path.join(out_dir, s, c), exist_ok=True)
            
        man_df = pd.DataFrame(manifest)
        for _, row in df.iterrows():
            sub_split = man_df[man_df['subject_id'] == row['subject']].iloc[0]['split']
            src = row['crop_path']
            if os.path.exists(src): shutil.copy2(src, os.path.join(out_dir, sub_split, row['pseudo_label'], get_fname(row)))
        print('Stratified dataset generated successfully.')

if __name__ == '__main__': main()
