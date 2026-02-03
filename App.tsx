import React, { useState, useEffect, useRef } from 'react';
import ChaosCanvas from './components/ChaosCanvas';
import { AppPhase } from './types';
import { audioService } from './services/audioService';

interface SceneProps {
  onReset: () => void;
}

const Scene: React.FC<SceneProps> = ({ onReset }) => {
  const [phase, setPhase] = useState<AppPhase>(AppPhase.CALM);
  
  // Text visibility states
  const [showBreakText, setShowBreakText] = useState(false);
  const [showFixInstruction, setShowFixInstruction] = useState(false);
  const [finalTextVisible, setFinalTextVisible] = useState(false);
  
  const [isInteracting, setIsInteracting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  useEffect(() => {
    // Init Audio
    audioService.init();
  }, []);

  // 1. Triggered by first tap (The Break)
  const handleInitialBreak = () => {
    if (phase === AppPhase.CALM) {
      setPhase(AppPhase.BREAK);
      setShowBreakText(true);
      audioService.triggerBreak();
      
      // Hide "KSARTA" after 2s
      setTimeout(() => {
        setShowBreakText(false);
        
        // Show "Fix it" instruction
        setTimeout(() => {
          setShowFixInstruction(true);
        }, 500);
      }, 2000);

      // Switch to Chaos mode
      setTimeout(() => {
        setPhase(AppPhase.CHAOS);
      }, 500);
    }
  };

  // 2. Triggered by ChaosCanvas when fully repaired (The Re-Break)
  const handleReBreak = () => {
    // Hide the instruction immediately
    setShowFixInstruction(false);
    
    // Show final text after a slight delay to let the chaos register
    setTimeout(() => {
        setPhase(AppPhase.ENDING);
        setFinalTextVisible(true);
    }, 1500);
  };

  const handleShare = async () => {
    if (isSharing) return;

    const url = window.location.href;
    const isValidUrl = url.startsWith('http://') || url.startsWith('https://');

    const shareData: ShareData = {
      title: 'The Break',
      text: 'مش كل الي اتكسر بيتصلح',
    };

    if (isValidUrl) shareData.url = url;

    if (navigator.share) {
      try {
        setIsSharing(true);
        await navigator.share(shareData);
      } catch (err) {
        console.error('Share failed', err);
      } finally {
        setIsSharing(false);
      }
    } else {
      if (isValidUrl) {
        navigator.clipboard.writeText(url);
        alert('تم نسخ الرابط');
      }
    }
  };

  return (
    <div 
      className="relative w-full h-screen overflow-hidden select-none text-white cursor-crosshair font-light"
      onMouseDown={() => setIsInteracting(true)}
      onMouseUp={() => setIsInteracting(false)}
      onTouchStart={() => setIsInteracting(true)}
      onTouchEnd={() => setIsInteracting(false)}
    >
      
      {/* Texture & Vignette */}
      <div className="scanlines"></div>
      <div className="noise-overlay"></div>
      <div className="vignette"></div>

      <ChaosCanvas 
        phase={phase} 
        onBreak={handleInitialBreak} 
        onReBreak={handleReBreak}
        isInteracting={isInteracting}
      />

      {/* BRANDING / SIGNATURE - Premium Chic Design */}
      <a 
        href="https://wa.me/201005209667" 
        target="_blank" 
        rel="noopener noreferrer"
        className="fixed top-8 right-8 z-50 group pointer-events-auto"
      >
        <div className="relative flex items-center gap-4 px-6 py-3 bg-zinc-900/40 backdrop-blur-xl border border-white/5 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.3)] transition-all duration-500 hover:bg-zinc-800/60 hover:border-cyan-500/20 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)] overflow-hidden">
          
          {/* Subtle Shine Effect on Hover */}
          <div className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none"></div>

          {/* Icon Container with Online Status */}
          <div className="relative">
             <div className="relative flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-zinc-800 to-black border border-white/10 group-hover:border-cyan-500/50 transition-colors duration-300">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white/80 group-hover:text-cyan-400 transition-colors">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                </svg>
             </div>
             {/* Status Dot */}
             <div className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
               <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
               <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500 border-2 border-black"></span>
             </div>
          </div>

          {/* Vertical Divider */}
          <div className="w-[1px] h-8 bg-white/10 group-hover:bg-cyan-500/30 transition-colors"></div>

          {/* Text Info */}
          <div className="flex flex-col items-start justify-center">
            <span className="text-[9px] font-medium text-zinc-400 uppercase tracking-[0.25em] group-hover:text-cyan-400 transition-colors">
              Contact Me
            </span>
            <span className="text-lg font-bold text-white tracking-wide leading-none mt-0.5 group-hover:text-cyan-50 transition-colors">
              أحمد محرم
            </span>
          </div>
        </div>
      </a>

      <div className="absolute inset-0 z-20 pointer-events-none flex items-center justify-center p-6">
        
        {/* PHASE 1: INITIAL INTERACTION PROMPT */}
        {phase === AppPhase.CALM && (
           <div className="absolute inset-0 flex flex-col items-center justify-center animate-pulse">
             <div className="relative w-24 h-24 flex items-center justify-center mb-6">
                <div className="absolute inset-0 rounded-full border border-white/20 animate-ping opacity-20"></div>
                <div className="relative w-20 h-20 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.05)]">
                   <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={0.8}>
                     <path strokeLinecap="round" strokeLinejoin="round" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4" />
                   </svg>
                </div>
             </div>
             <div className="text-white/30 text-xl tracking-[0.5em] font-extralight">
               اضغط
             </div>
           </div>
        )}

        {/* PHASE 2: YOU BROKE IT */}
        {showBreakText && (
          <div className="glitch-text text-6xl md:text-8xl font-black text-center leading-none z-50" data-text="كسرتهااا">
            كسرتهااا
          </div>
        )}

        {/* PHASE 3: FIX IT INSTRUCTION */}
        <div className={`transition-all duration-700 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full text-center ${showFixInstruction ? 'opacity-100 scale-100' : 'opacity-0 scale-90 pointer-events-none'}`}>
             <h2 className="text-4xl md:text-6xl font-bold text-white mb-4 animate-pulse drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">
               صلح الي كسرتو
             </h2>
             <p className="text-sm md:text-base text-cyan-400 tracking-[0.2em] font-light uppercase animate-bounce mt-4">
               ( اضغط مطولاً للإصلاح )
             </p>
        </div>

        {/* PHASE 4: FINAL MESSAGE */}
        <div className={`transition-all duration-1000 transform ${finalTextVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
          <div className="flex flex-col items-center gap-12 backdrop-blur-xl bg-black/60 p-10 rounded-3xl border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)]">
            <h1 className="text-3xl md:text-5xl text-center leading-relaxed font-thin tracking-wide">
              مش كل الي اتكسر<br/>
              <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-purple-400 drop-shadow-lg">بيتصلح</span>
            </h1>

            <div className="flex gap-6 pointer-events-auto">
              <button 
                onClick={handleShare}
                disabled={isSharing}
                className="group relative px-8 py-3 overflow-hidden rounded-full bg-white/5 border border-white/10 hover:border-cyan-400/50 hover:bg-cyan-900/20 transition-all duration-300 backdrop-blur-md disabled:opacity-50"
              >
                <span className="relative text-xs tracking-widest uppercase font-medium group-hover:text-cyan-200">
                  {isSharing ? 'Sharing...' : 'Share'}
                </span>
              </button>
              
              <button 
                onClick={onReset}
                className="px-8 py-3 rounded-full border border-transparent hover:border-white/20 text-white/40 hover:text-white transition-all text-xs tracking-widest uppercase"
              >
                Replay
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [sceneKey, setSceneKey] = useState(0);

  const handleRestart = () => {
    audioService.reset();
    setSceneKey(prev => prev + 1);
  };

  return <Scene key={sceneKey} onReset={handleRestart} />;
};

export default App;