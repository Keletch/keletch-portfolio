import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { GameState } from './QwertyShotTypes';
import { 
    getAudioDiagnostic, 
    setTrackGain, 
    toggleTrackManual, 
    debugForceWave 
} from './QwertyShotSound';

interface DebugOverlayProps {
    state: GameState;
    onToggleDebug: () => void;
}

const QwertyShotDebugOverlay: React.FC<DebugOverlayProps> = ({ state, onToggleDebug }) => {
    const [diag, setDiag] = useState(getAudioDiagnostic());
    const [expanded, setExpanded] = useState(true);
    const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);

    useEffect(() => {
        setPortalHost(document.body);
    }, []);

    // Refresh diagnostic data on a timer
    useEffect(() => {
        const interval = setInterval(() => {
            setDiag(getAudioDiagnostic());
        }, 100);
        return () => clearInterval(interval);
    }, []);

    const handleTrackToggle = (track: string) => {
        toggleTrackManual(track);
    };

    if (!portalHost) return null;

    const content = (
        <div style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 999999,
            width: expanded ? '340px' : 'auto',
            maxHeight: expanded ? '90vh' : 'auto',
            background: expanded ? 'rgba(0,10,5,0.98)' : 'rgba(0,0,0,0.85)',
            border: `2px solid #0f0`,
            boxShadow: '0 0 30px rgba(0,255,0,0.3)',
            padding: expanded ? '16px' : '8px 14px',
            color: '#0f0',
            fontSize: '11px',
            fontFamily: '"Courier New", Courier, monospace',
            overflowY: 'auto',
            pointerEvents: 'auto',
            borderRadius: '2px',
            transition: 'all 0.15s ease-out',
            borderLeft: '4px solid #0f0'
        }}>
            {!expanded ? (
                <div style={{ cursor: 'pointer', fontWeight: 'bold', letterSpacing: '1px' }} onClick={() => setExpanded(true)}>
                    [+] SOUND LABORATORY (CALIBRATION MODE)
                </div>
            ) : (
                <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '2px solid #0f0', paddingBottom: '8px' }}>
                        <span style={{ fontWeight: 'bold', letterSpacing: '2px' }}>📡 SOUND LABORATORY v2.0</span>
                        <span style={{ cursor: 'pointer', background: '#0f0', color: '#000', padding: '0 6px', fontWeight: 'bold' }} onClick={() => setExpanded(false)}>_</span>
                    </div>

                    {/* STATUS & WAVE LOCK */}
                    <div style={{ marginBottom: '20px', background: 'rgba(0,255,0,0.05)', padding: '10px', border: '1px dashed #0f0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <span style={{ color: '#0f0', fontWeight: 'bold' }}>WAVE LOCK: ACTIVE</span>
                            <span style={{ color: '#fff' }}>WAVE {diag.wave}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            {[1, 3, 5, 7, 10].map(w => (
                                <button key={w} onClick={() => debugForceWave(w)} style={{
                                    background: diag.wave === w ? '#0f0' : 'transparent',
                                    color: diag.wave === w ? '#000' : '#0f0',
                                    border: '1px solid #0f0',
                                    fontSize: '10px',
                                    cursor: 'pointer',
                                    padding: '3px 6px',
                                    fontWeight: 'bold'
                                }}>W{w}</button>
                            ))}
                        </div>
                        <div style={{ fontSize: '9px', marginTop: '8px', opacity: 0.7 }}>* Automation disabled in God Mode.</div>
                    </div>

                    <div style={{ marginBottom: '10px', opacity: 0.6, fontSize: '9px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        Track Calibration Grid
                    </div>

                    {/* TRACK MIXER */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {diag.instruments.map((inst: any) => (
                            <div key={inst.id} style={{ 
                                paddingBottom: '8px', 
                                borderBottom: '1px solid rgba(0,255,0,0.15)',
                                opacity: diag.activeTracks.includes(inst.id) ? 1 : 0.4
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <input 
                                            type="checkbox" 
                                            checked={diag.activeTracks.includes(inst.id)} 
                                            onChange={() => handleTrackToggle(inst.id)}
                                            style={{ cursor: 'pointer', accentColor: '#0f0' }}
                                        />
                                        <span style={{ fontWeight: 'bold', color: '#fff' }}>{inst.name.toUpperCase()}</span>
                                    </div>
                                    <span style={{ fontSize: '9px', color: '#0f0', background: 'rgba(0,255,0,0.1)', padding: '2px 4px' }}>
                                        {inst.recipe}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <input 
                                        type="number" 
                                        value={inst.gain} 
                                        step="0.01"
                                        min="0"
                                        onChange={(e) => setTrackGain(inst.id, parseFloat(e.target.value) || 0)}
                                        style={{ 
                                            width: '50px', 
                                            background: '#000', 
                                            border: '1px solid #0f0', 
                                            color: '#0f0', 
                                            fontSize: '10px',
                                            padding: '2px'
                                        }}
                                    />
                                    <input 
                                        type="range" 
                                        min="0" max="2" step="0.01" 
                                        value={inst.gain}
                                        onChange={(e) => setTrackGain(inst.id, parseFloat(e.target.value))}
                                        style={{ flex: 1, accentColor: '#0f0', height: '4px', cursor: 'pointer' }}
                                    />
                                    <span style={{ width: '25px', fontSize: '9px', textAlign: 'right' }}>
                                        {inst.gain.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div style={{ marginTop: '20px', padding: '8px', background: '#0f0', color: '#000', fontSize: '10px', textAlign: 'center', fontWeight: 'bold' }}>
                        SYSTEM STABLE
                    </div>
                </>
            )}
        </div>
    );

    return ReactDOM.createPortal(content, portalHost);
};

export default QwertyShotDebugOverlay;
