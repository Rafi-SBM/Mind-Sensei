'use client';
import { useId } from 'react';
import type { EngineType } from '@/types/engines';

function project(u: number, v: number) {
    const x = (166 + 49 * Math.cos(v)) * Math.cos(u);
    const y = (166 + 49 * Math.cos(v)) * Math.sin(u);
    const z = 49 * Math.sin(v);
    const tiltedY = y * .53 - z * .85;
    return [300 + x * .91 + tiltedY * .42, 300 - x * .42 + tiltedY * .91];
}
function curve(fixed: number, crossSection: boolean) {
    return Array.from({ length: 97 }, (_, i) => {
        const angle = i / 96 * Math.PI * 2;
        const [x, y] = project(crossSection ? fixed : angle, crossSection ? angle : fixed);
        return `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`;
    }).join(' ');
}
const torusLines = [
    ...Array.from({ length: 26 }, (_, i) => curve(i / 26 * Math.PI * 2, false)),
    ...Array.from({ length: 58 }, (_, i) => curve(i / 58 * Math.PI * 2, true)),
];

export function SenseiMark({ size = 34 }: { size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M29.3 7.8A15.5 15.5 0 1 0 34.8 19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><path d="M25.8 12.8a9.5 9.5 0 1 0 3.7 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /><circle cx="20" cy="20" r="3" fill="currentColor" /><circle cx="33" cy="10" r="2" fill="currentColor" /></svg>;
}

export default function DisciplineArt({ engine = 'focus', className = '' }: { engine?: EngineType; className?: string }) {
    const id = useId().replaceAll(':', '');
    return <svg className={`discipline-art discipline-art-${engine} ${className}`} viewBox="0 0 600 600" fill="none" aria-hidden="true" focusable="false">
        <defs><radialGradient id={`${id}-halo`}><stop stopColor="currentColor" stopOpacity=".13" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></radialGradient><linearGradient id={`${id}-line`} x1="120" y1="80" x2="440" y2="520" gradientUnits="userSpaceOnUse"><stop stopColor="currentColor" stopOpacity=".18" /><stop offset=".45" stopColor="currentColor" /><stop offset="1" stopColor="currentColor" stopOpacity=".25" /></linearGradient><pattern id={`${id}-dots`} width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="currentColor" opacity=".15" /></pattern></defs>
        <circle cx="300" cy="300" r="290" fill={`url(#${id}-halo)`} />
        <circle cx="300" cy="300" r="255" fill={`url(#${id}-dots)`} />
        <g stroke="currentColor" opacity=".15"><circle cx="300" cy="300" r="255" /><path d="M300 26v25M300 549v25M26 300h25M549 300h25" /><circle cx="300" cy="300" r="231" strokeDasharray="1 17" /></g>
        {engine === 'focus' && <g className="sculpture-torus" stroke={`url(#${id}-line)`} strokeWidth=".9">{torusLines.map((path, i) => <path d={path} key={i} opacity={i < 26 ? '.64' : '.54'} />)}<circle cx="466" cy="223" r="4" fill="currentColor" stroke="none" /></g>}
        {engine === 'memory' && <g className="sculpture-memory" stroke={`url(#${id}-line)`}>{[0, 1, 2].map(layer => <g key={layer} transform={`translate(${layer * 32 - 32} ${layer * 24 - 24})`}>{Array.from({ length: 9 }, (_, i) => <rect key={i} x={177 + i % 3 * 86} y={177 + Math.floor(i / 3) * 86} width="72" height="72" rx="11" fill="currentColor" fillOpacity={layer === 1 && [0, 4, 8].includes(i) ? '.17' : '.015'} strokeWidth={layer === 1 ? '1.3' : '.6'} opacity={layer === 1 ? '1' : '.35'} />)}</g>)}</g>}
        {engine === 'reaction' && <g className="sculpture-reaction" stroke={`url(#${id}-line)`}>{[80, 110, 145, 185, 213].map((r, i) => <circle key={r} cx="300" cy="300" r={r} strokeWidth={i === 2 ? '3' : '.8'} strokeDasharray={i % 2 ? '2 15' : undefined} opacity={1 - i * .12} />)}<path d="m326 166-87 143h62l-28 126 94-166h-66l25-103Z" fill="currentColor" fillOpacity=".18" strokeWidth="1.5" /><circle cx="451" cy="204" r="5" fill="currentColor" /></g>}
        {engine === 'logic' && <g className="sculpture-logic" stroke={`url(#${id}-line)`} strokeWidth="1.2">{[1, .72, .43].map((scale, i) => <g key={scale} transform={`translate(${300 * (1 - scale)} ${300 * (1 - scale)}) scale(${scale})`} opacity={1 - i * .2}><path d="m300 95 180 103v204L300 505 120 402V198L300 95Z" fill="currentColor" fillOpacity=".025" /><path d="m120 198 180 104 180-104M300 302v203M300 95v207M120 402l180-100 180 100" /></g>)}{[[300,95],[480,198],[480,402],[300,505],[120,402],[120,198],[300,302]].map(([x,y],i) => <circle key={i} cx={x} cy={y} r="4" fill="currentColor" stroke="none" />)}</g>}
        <g fill="currentColor" opacity=".6"><circle cx="300" cy="45" r="2" /><circle cx="555" cy="300" r="2" /><circle cx="45" cy="300" r="2" /></g>
    </svg>;
}
