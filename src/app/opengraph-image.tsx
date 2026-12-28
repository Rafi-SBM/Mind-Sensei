import { ImageResponse } from 'next/og';

export const alt = 'Mind Sensei — sharpen focus, memory, reaction, and logic. Private and local-first.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Generated at build time. Uses the default font because the bundled app fonts
// are woff2, which ImageResponse (Satori) cannot parse.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '96px',
          background:
            'radial-gradient(ellipse at 22% 0%, rgba(215,189,140,0.10), transparent 55%), #0b0e0c',
          color: '#eeeae0',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            fontSize: 26,
            letterSpacing: 2,
            textTransform: 'uppercase',
            color: '#949b8e',
          }}
        >
          <div style={{ width: 12, height: 12, borderRadius: 12, background: '#d7bd8c', marginRight: 18 }} />
          Private · Local-first · No tracking
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 132, fontWeight: 700, lineHeight: 1, letterSpacing: -4 }}>
            <span>Mind&nbsp;</span>
            <span style={{ color: '#d7bd8c' }}>Sensei</span>
          </div>
          <div style={{ marginTop: 28, fontSize: 40, color: '#a6aca0' }}>
            Train focus, memory, reaction & logic.
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 30, color: '#8a9284' }}>
          Focus&nbsp;&nbsp;·&nbsp;&nbsp;Memory&nbsp;&nbsp;·&nbsp;&nbsp;Reaction&nbsp;&nbsp;·&nbsp;&nbsp;Logic
        </div>
      </div>
    ),
    { ...size },
  );
}
