'use client';
import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/icons';
import DisciplineArt from '@/components/visuals/DisciplineArt';
import { useAppState } from '@/hooks/useStorage';
import { updatePreferences } from '@/infrastructure/state/store';
import { ENGINE_INFO } from '@/lib/constants';
import { computeRollingAverages } from '@/domain/analytics/metrics';
import { computeSkillImbalance, suggestTraining } from '@/domain/analytics/suggestions';
const tasks = { focus: 'A little less distraction. A little more here and now.', memory: 'Make connections. Hold on to the little things.', reaction: 'Meet the moment. Find your timing.', logic: 'Look closer. Find a different perspective.' };
const domains = { focus: 'SUSTAINED ATTENTION', memory: 'WORKING MEMORY', reaction: 'SPEED & RESTRAINT', logic: 'PATTERN REASONING' };
export default function TrainingHub() {
    const { sessions, difficulty, preferences, loaded } = useAppState();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const suggestion = suggestTraining(sessions, computeSkillImbalance(computeRollingAverages(sessions)));
    async function chooseLength(rounds: 8 | 16) {
        setSaving(true); setError('');
        try { await updatePreferences({ sessionRounds: rounds }); }
        catch { setError('We couldn’t save that preference. You can choose a session length before training.'); }
        finally { setSaving(false); }
    }
    return <div className="training-hub animate-fade-in"><header className="studio-heading"><div><p className="eyebrow"><span className="status-dot" /> YOUR PERSONAL MENTAL DOJO</p><h1>A little practice.<br /><em>A sharper you.</em></h1><p>Four disciplines. A few quiet minutes.<br />Choose what your mind needs today.</p></div><div className="studio-side-note"><span>THE ART OF SHOWING UP</span><p>{sessions.length ? `${sessions.length} sessions of small, steady progress.` : 'Every practice begins with a first step.'}</p><Icon name="brain" size={24} /></div></header><div className="studio-toolbar"><span>FIND YOUR DISCIPLINE <small>04 practices</small></span><div className="session-length-picker" role="group" aria-label="Default session length"><span>Your pace</span>{([8,16] as const).map(rounds => <button key={rounds} aria-pressed={(preferences.sessionRounds ?? 8) === rounds} disabled={!loaded || saving} onClick={() => void chooseLength(rounds)}>{rounds === 8 ? 'Quick · 8 rounds' : 'Standard · 16 rounds'}</button>)}</div></div>{error && <p className="inline-error" role="alert">{error}</p>}<div className="studio-grid">{(['focus','memory','reaction','logic'] as const).map((engine, i) => <Link key={engine} href={`/train/${engine}`} className="studio-card" style={{ '--engine-color': ENGINE_INFO[engine].color } as CSSProperties}><div className="studio-card-top"><span className="engine-number">0{i + 1} / DISCIPLINE</span><span className="studio-card-arrow" aria-hidden="true">↗</span></div><div className="studio-art"><DisciplineArt engine={engine} /></div><span className="studio-domain">{domains[engine]}</span><h2>{ENGINE_INFO[engine].label}</h2><p>{tasks[engine]}</p><div className="studio-card-bottom"><span>LEVEL {Math.round(difficulty[engine])}</span><span>{preferences.sessionRounds ?? 8} ROUNDS <span aria-hidden="true">·</span> 1–5 MIN</span></div></Link>)}</div><aside className="card studio-suggestion"><div className="suggestion-mark"><Icon name="brain" size={25} /></div><div><span className="eyebrow">A LITTLE DIRECTION</span><h2>Your next good move.</h2><p>{suggestion.reason}</p></div><Link href={`/train/${suggestion.engineType}`} className="btn btn-secondary">Train {ENGINE_INFO[suggestion.engineType].label} <span aria-hidden="true">↗</span></Link></aside><p className="studio-note"><Icon name="shield" size={14} /> No account needed. Your sessions and progress stay on this device.</p></div>;
}
