import React, { useRef, useEffect } from 'react';
import { AppPhase, Shard } from '../types';
import { audioService } from '../services/audioService';

interface ChaosCanvasProps {
  phase: AppPhase;
  onBreak: () => void;
  onReBreak: () => void; // New callback for the second break
  isInteracting: boolean;
}

const ChaosCanvas: React.FC<ChaosCanvasProps> = ({ phase, onBreak, onReBreak, isInteracting }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reqIdRef = useRef<number>();
  const shardsRef = useRef<Shard[]>([]);
  const explosionRef = useRef<{x: number, y: number} | null>(null);
  
  // Track how many shards are currently repaired
  const repairCursorRef = useRef<number>(0);
  
  const brokenRef = useRef(false);
  const hasTriggeredReBreakRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initShards(window.innerWidth, window.innerHeight);
    };

    const initShards = (w: number, h: number) => {
      const isMobile = w < 600;
      const cols = isMobile ? 10 : 20; 
      const rows = isMobile ? 15 : 25;
      
      const cellW = w / cols;
      const cellH = h / rows;
      const newShards: Shard[] = [];

      // Create a shuffled array of indices for random repair order
      const totalShards = cols * rows * 2;
      const indices = Array.from({ length: totalShards }, (_, i) => i);
      // Fisher-Yates shuffle
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }

      let shardCount = 0;

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = i * cellW;
          const y = j * cellH;
          
          const midX = x + cellW/2 + (Math.random() * cellW * 0.2 - cellW*0.1);
          const midY = y + cellH/2 + (Math.random() * cellH * 0.2 - cellH*0.1);
          const color = `240, 245, 250`; 

          // Triangle 1
          newShards.push({
            x: x, y: y,
            w: cellW, h: cellH,
            originX: x, originY: y,
            vx: 0, vy: 0,
            angle: 0, vAngle: 0,
            color: color,
            type: 'tri1',
            resting: false,
            repairIndex: indices[shardCount++]
          } as any);

          // Triangle 2
          newShards.push({
            x: x, y: y,
            w: cellW, h: cellH,
            originX: x, originY: y,
            vx: 0, vy: 0,
            angle: 0, vAngle: 0,
            color: color,
            type: 'tri2',
            resting: false,
            repairIndex: indices[shardCount++]
          } as any);
        }
      }
      shardsRef.current = newShards;
    };

    window.addEventListener('resize', resize);
    resize();

    return () => {
      window.removeEventListener('resize', resize);
      if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
    };
  }, []);

  // Input Handling
  useEffect(() => {
    const handleInput = (e: TouchEvent | MouseEvent) => {
      if (phase === AppPhase.CALM && !brokenRef.current) {
        const cx = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
        const cy = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;
        explosionRef.current = { x: cx, y: cy };
        brokenRef.current = true;
        onBreak();
      }
    };

    window.addEventListener('mousedown', handleInput);
    window.addEventListener('touchstart', handleInput, { passive: false });

    return () => {
      window.removeEventListener('mousedown', handleInput);
      window.removeEventListener('touchstart', handleInput);
    };
  }, [phase, onBreak]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false }); 
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const floorY = height - 5; 
    const gravity = 0.6; 

    const render = () => {
      reqIdRef.current = requestAnimationFrame(render);
      
      ctx.fillStyle = '#050505'; 
      ctx.fillRect(0, 0, width, height);

      if (phase === AppPhase.BREAK) {
         ctx.fillStyle = 'rgba(255,255,255,0.1)';
         ctx.fillRect(0,0,width,height);
      }

      const shards = shardsRef.current;
      const totalShards = shards.length;

      // --- LOGIC: CONTROL THE REPAIR CURSOR ---
      if (phase === AppPhase.CHAOS) {
          if (isInteracting) {
              // Increase cursor faster for better UX: 1.5 shards per frame
              repairCursorRef.current += 1.5; 

              // AUTO-BREAK LOGIC (The Narrative Twist)
              // If fully repaired (or very close), break it again
              if (repairCursorRef.current >= totalShards * 0.95) {
                  
                  // Notify Parent to change text
                  if (!hasTriggeredReBreakRef.current) {
                      onReBreak();
                      hasTriggeredReBreakRef.current = true;
                  }

                  // Reset repair progress
                  repairCursorRef.current = 0;
                  
                  // Trigger Sound
                  audioService.triggerBreak();
                  
                  // Explode from center
                  const centerX = width / 2;
                  const centerY = height / 2;
                  
                  for(let s of shards) {
                      const cx = s.x + s.w/2; 
                      const cy = s.y + s.h/2;
                      const dx = cx - centerX;
                      const dy = cy - centerY;
                      const dist = Math.sqrt(dx*dx + dy*dy);
                      // Stronger force for the re-break
                      const force = Math.max(0, 90 - (dist * 0.1)); 
                      s.vx = (dx / (dist + 1)) * force * (Math.random() + 0.5);
                      s.vy = (dy / (dist + 1)) * force * (Math.random() + 0.5);
                      s.vAngle = (Math.random() - 0.5) * 3.0; // More chaos
                      s.resting = false;
                  }
              }
          } else {
              // If user stops holding, let the pieces fall back down
              if (repairCursorRef.current > 0) {
                  repairCursorRef.current -= 2.0; // Decay faster
                  if (repairCursorRef.current < 0) repairCursorRef.current = 0;
              }
          }
      }

      ctx.lineWidth = 1;
      
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        let isSnapped = false;

        // --- PHYSICS UPDATE ---
        if (phase === AppPhase.CALM) {
          s.x = s.originX;
          s.y = s.originY;
          s.angle = 0;
        }
        else if (phase === AppPhase.BREAK) {
          // Initial break logic (User click)
          if (explosionRef.current && s.vx === 0 && s.vy === 0) {
            const ex = explosionRef.current.x;
            const ey = explosionRef.current.y;
            const cx = s.originX + s.w/2; 
            const cy = s.originY + s.h/2;
            const dx = cx - ex;
            const dy = cy - ey;
            const dist = Math.sqrt(dx*dx + dy*dy);
            const force = Math.max(0, 65 - (dist * 0.1)); 
            s.vx = (dx / (dist + 1)) * force * (Math.random() + 0.5);
            s.vy = (dy / (dist + 1)) * force * (Math.random() + 0.5);
            s.vAngle = (Math.random() - 0.5) * 1.5;
            s.resting = false;
          }
          s.x += s.vx;
          s.y += s.vy;
          s.angle += s.vAngle;
        }
        else if (phase === AppPhase.CHAOS) {
          
          // CHECK IF THIS SHARD IS SELECTED FOR REPAIR
          const isRepairing = isInteracting && (s.repairIndex < repairCursorRef.current);

          if (isRepairing) {
             s.resting = false;
             const dx = s.originX - s.x;
             const dy = s.originY - s.y;
             const distSq = dx*dx + dy*dy;

             if (distSq < 100) { 
                 // SNAP
                 s.x = s.originX;
                 s.y = s.originY;
                 s.angle = 0;
                 s.vx = 0; s.vy = 0; s.vAngle = 0;
                 isSnapped = true;
                 // Sound occasionally
                 if (Math.random() > 0.95) audioService.triggerRepairSound();
             } else {
                // MOVE TO HOME (Magnetic pull)
                const speed = 0.15; // Faster repair visual
                s.x += dx * speed;
                s.y += dy * speed;
                s.angle += (0 - s.angle) * 0.2;
                s.vx = 0; s.vy = 0; s.vAngle = 0;
             }
          } else {
             // GRAVITY / FALLING
             if (!s.resting) {
                 s.vy += gravity; 
                 s.vx *= 0.99;    
             }
             s.x += s.vx;
             s.y += s.vy;
             s.angle += s.vAngle;

             if (s.y > floorY - 10) { 
                 if (s.vy > 2) {
                     s.vy *= -0.3; 
                     s.vx *= 0.6;  
                     s.vAngle *= 0.5;
                     audioService.triggerFloorHit();
                 } else {
                     s.vy = 0;
                     s.vx = 0;
                     s.vAngle = 0;
                     s.resting = true;
                     s.y = Math.min(s.y, floorY); 
                 }
             }
             if (s.x < 0) { s.x = 0; s.vx *= -0.5; }
             if (s.x > width) { s.x = width; s.vx *= -0.5; }
          }
        }
        else if (phase === AppPhase.ENDING) {
             s.vy += 0.1;
             s.x += s.vx;
             s.y += s.vy;
        }

        // --- RENDER ---
        const c = Math.cos(s.angle);
        const sn = Math.sin(s.angle);
        ctx.setTransform(c, sn, -sn, c, s.x, s.y);

        ctx.beginPath();
        if (s.type === 'tri1') {
            ctx.moveTo(0, 0);
            ctx.lineTo(s.w, 0);
            ctx.lineTo(0, s.h);
        } else {
            ctx.moveTo(s.w, 0);
            ctx.lineTo(s.w, s.h);
            ctx.lineTo(0, s.h);
        }
        ctx.closePath();

        if (isSnapped) {
            ctx.fillStyle = `rgba(255, 255, 255, 0.1)`; 
            ctx.fill();
            ctx.strokeStyle = `rgba(255, 255, 255, 0.2)`;
            ctx.stroke();
        } else {
            const glint = Math.abs(Math.cos(s.angle * 2.5)); 
            ctx.fillStyle = `rgba(${s.color}, ${0.1 + glint * 0.2})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 + glint * 0.5})`;
            ctx.stroke();
            if (glint > 0.8) {
               ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
               ctx.fill();
            }
        }
      }
      
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    };

    render();

    return () => {
      if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
    };
  }, [phase, isInteracting, onReBreak]);

  return <canvas ref={canvasRef} className="absolute inset-0 z-0" />;
};

export default ChaosCanvas;