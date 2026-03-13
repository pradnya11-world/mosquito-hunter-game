
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Mosquito, Point } from '../types';
import { audio } from '../utils/audio';

interface Props {
  onEnd: (score: number) => void;
}

const GAME_DURATION = 30;
const INITIAL_MIN_MOSQUITOES = 25;
const ABSOLUTE_MAX_MOSQUITOES = 100;

const MOSQUITO_VARIATIONS = [
  "assets/mosquito_1.png",
  "assets/mosquito_2.png",
];

const SPLAT_IMG = "assets/splat.png";
const SPRAY_IMG = "assets/spray.png";

const GameScreen: React.FC<Props> = ({ onEnd }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const sprayRef = useRef<HTMLDivElement>(null);
  const mosquitoesContainerRef = useRef<HTMLDivElement>(null);
  
  // Refs for high-speed tracking without React re-renders
  const handPosRef = useRef<Point | null>(null);
  const mosquitoesRef = useRef<Mosquito[]>([]);
  const scoreRef = useRef(0);
  
  const [displayScore, setDisplayScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSpraying, setIsSpraying] = useState(false);

  // Helper to create mosquito data
  const createMosquitoData = useCallback((offscreen = false, currentScore: number): Mosquito => {
    const size = 90 + Math.random() * 60; 
    let x, y;
    
    if (offscreen) {
      const side = Math.floor(Math.random() * 4);
      if (side === 0) { x = -150; y = Math.random() * window.innerHeight; }
      else if (side === 1) { x = window.innerWidth + 150; y = Math.random() * window.innerHeight; }
      else if (side === 2) { x = Math.random() * window.innerWidth; y = -150; }
      else { x = Math.random() * window.innerWidth; y = window.innerHeight + 150; }
    } else {
      x = Math.random() * window.innerWidth;
      y = Math.random() * window.innerHeight;
    }

    const speedBase = 9 + (currentScore / 20);
    return {
      id: Math.random().toString(36).substr(2, 9),
      x, y,
      vx: (Math.random() - 0.5) * speedBase,
      vy: (Math.random() - 0.5) * speedBase,
      size,
      rotation: 0,
      imageIndex: Math.floor(Math.random() * MOSQUITO_VARIATIONS.length),
      isDying: false
    };
  }, []);

  // Timer effect
  useEffect(() => {
    if (isInitializing) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          onEnd(scoreRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isInitializing, onEnd]);

  // Main high-performance game loop
  useEffect(() => {
    // Initial population
    const initial = [];
    for(let i=0; i<INITIAL_MIN_MOSQUITOES; i++) initial.push(createMosquitoData(false, 0));
    mosquitoesRef.current = initial;

    let frameId: number;
    const update = () => {
      const mosquitoes = mosquitoesRef.current;
      const handPos = handPosRef.current;
      
       // AGGRESSIVE SCALING: Target limit increases by 2 for every kill
      const targetLimit = Math.min(ABSOLUTE_MAX_MOSQUITOES, INITIAL_MIN_MOSQUITOES + (scoreRef.current * 2));

      // Repopulate - Check every frame and fill the swarm immediately
      const activeCount = mosquitoes.filter(m => !m.isDying).length;
      if (activeCount < targetLimit) {
        const toAdd = Math.min(5, targetLimit - activeCount); // Max 5 new spawns per frame to avoid lag spikes
        for(let i=0; i < toAdd; i++) {
          mosquitoes.push(createMosquitoData(true, scoreRef.current));
        }
      }

      // Physics & Collision
      mosquitoes.forEach(m => {
        if (m.isDying) return;

        // Slow jitter for movement stability
        m.vx += (Math.random() - 0.5) * 2.2;
        m.vy += (Math.random() - 0.5) * 2.2;

        // Friction/Speed Cap
        const maxSpeed = 18 + (scoreRef.current / 25);
        const speed = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
        if (speed > maxSpeed) {
          m.vx = (m.vx / speed) * maxSpeed;
          m.vy = (m.vy / speed) * maxSpeed;
        }


        // Boundary bounce
        m.x += m.vx;
        m.y += m.vy;
         if (m.x < -80 || m.x > window.innerWidth + 80) m.vx *= -1;
        if (m.y < -80 || m.y > window.innerHeight + 80) m.vy *= -1;
        
        m.rotation = Math.atan2(m.vy, m.vx) * (180 / Math.PI) + 90;

        // Collision Check
        if (handPos) {
          const sprayX = handPos.x;
          const sprayY = handPos.y - 180; // Nozzle offset
          const dist = Math.sqrt(Math.pow(m.x - sprayX, 2) + Math.pow(m.y - sprayY, 2));
          
          if (dist < m.size * 0.85) {
            m.isDying = true;
            scoreRef.current += 1;
            setDisplayScore(scoreRef.current);
            audio.playSpray();
            audio.playKill();
            setIsSpraying(true);
            setTimeout(() => setIsSpraying(false), 80);
            
            // Auto cleanup after splat animation
            setTimeout(() => {
              mosquitoesRef.current = mosquitoesRef.current.filter(item => item.id !== m.id);
            }, 600);
          }
        }
      });

      // UPDATE DOM DIRECTLY (Bypass React)
      if (sprayRef.current && handPos) {
        sprayRef.current.style.transform = `translate(${handPos.x}px, ${handPos.y}px) translate(-50%, -20%)`;
        sprayRef.current.style.opacity = '1';
      } else if (sprayRef.current) {
        sprayRef.current.style.opacity = '0';
      }

      // Render Mosquitoes via direct DOM manipulation
      if (mosquitoesContainerRef.current) {
        // Simple DOM reconciliation for performance
        const container = mosquitoesContainerRef.current;
        
        mosquitoes.forEach(m => {
          let el = document.getElementById(m.id);
          if (!el) {
            el = document.createElement('div');
            el.id = m.id;
            el.className = 'absolute pointer-events-none transition-transform duration-75 ease-out';
            el.style.width = `${m.size}px`;
            el.style.height = `${m.size}px`;
            
            const img = document.createElement('img');
            img.src = m.isDying ? SPLAT_IMG : MOSQUITO_VARIATIONS[m.imageIndex];
            img.className = m.isDying ? 'w-full h-full object-contain mosquito-dying' : 'w-full h-full object-contain animate-mosquito-wings';
            el.appendChild(img);
            container.appendChild(el);
          }
          
          el.style.left = '0px';
          el.style.top = '0px';
          el.style.transform = `translate(${m.x}px, ${m.y}px) translate(-50%, -50%) rotate(${m.rotation}deg)`;
          
          // If just died, swap image
          // Fix for line 182: Cast el.firstChild to HTMLElement to access className
          if (m.isDying && el.firstChild && !(el.firstChild as HTMLImageElement).src.includes('splat')) {
            (el.firstChild as HTMLImageElement).src = SPLAT_IMG;
            (el.firstChild as HTMLElement).className = 'w-full h-full object-contain mosquito-dying';
          }
        });

        // Cleanup DOM for removed mosquitoes
        const mosquitoIds = new Set(mosquitoes.map(m => m.id));
        // Fix for line 189: Cast child to any or Element/HTMLElement to access id
        Array.from(container.children).forEach((child) => {
          const element = child as HTMLElement;
          if (!mosquitoIds.has(element.id)) {
            container.removeChild(element);
          }
        });
      }

      frameId = requestAnimationFrame(update);
    };

    update();
    return () => cancelAnimationFrame(frameId);
  }, [createMosquitoData]);

  // AI Setup - Optimized for Speed
  useEffect(() => {
    if (!videoRef.current) return;

    const hands = new (window as any).Hands({
      locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 0, // Lite model for speed
      minDetectionConfidence: 0.4,
      minTrackingConfidence: 0.4,
    });

    hands.onResults((results: any) => {
      setIsInitializing(false);
      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const point = results.multiHandLandmarks[0][9];
        // Mirroring and Scaling
        handPosRef.current = {
          x: (1 - point.x) * window.innerWidth,
          y: point.y * window.innerHeight
        };
      } else {
        handPosRef.current = null;
      }
    });

    const camera = new (window as any).Camera(videoRef.current, {
      onFrame: async () => {
        if (videoRef.current) await hands.send({ image: videoRef.current });
      },
      width: 320, // Low res input = fast tracking
      height: 240,
    });

    camera.start().catch(() => {
      setCameraError("Camera permission required.");
      setIsInitializing(false);
    });

    return () => {
      camera.stop();
      hands.close();
    };
  }, []);

  return (
    <div ref={containerRef} className="relative w-full h-full bg-slate-900 overflow-hidden">
      {/* Background Camera */}
      <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover scale-x-[-1] opacity-40" playsInline />

      {/* Optimized Layers */}
      <div ref={mosquitoesContainerRef} className="absolute inset-0 z-20 pointer-events-none"></div>

      {/* Spray Can Ref-based Layer */}
      <div ref={sprayRef} className="absolute top-0 left-0 z-40 pointer-events-none transition-opacity duration-300" style={{ opacity: 0 }}>
        <div className="relative">
          {isSpraying && (
            <div className="absolute top-[-260px] left-[-130px] w-96 h-96 z-10 pointer-events-none">
              <div className="absolute inset-0 bg-green-400/20 blur-3xl animate-pulse rounded-full"></div>
              <div className="absolute inset-0 bg-white/10 blur-xl animate-ping rounded-full scale-50"></div>
            </div>
          )}
          <img 
            src={SPRAY_IMG} 
            alt="Spray" 
            className={`h-[480px] w-auto drop-shadow-[20px_20px_40px_rgba(0,0,0,0.7)] transition-transform ${isSpraying ? 'scale-110 -rotate-6' : ''}`} 
          />
        </div>
      </div>

      {/* Initialization & Errors */}
      {isInitializing && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900 z-50">
          <div className="text-center">
             <div className="w-16 h-16 border-t-4 border-green-500 rounded-full animate-spin mx-auto mb-6"></div>
             <h2 className="text-2xl font-bungee text-white tracking-widest">SUMMONING THE SWARM...</h2>
             <p className="text-slate-500 text-xs mt-2 font-bungee">OPTIMIZING TRACKING SPEED</p>
          </div>
        </div>
      )}

      {cameraError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/90 z-50 p-6 text-center">
           <div>
             <h2 className="text-3xl font-bungee text-red-500 mb-4">{cameraError}</h2>
             <button onClick={() => window.location.reload()} className="px-10 py-4 bg-green-500 text-white font-bungee rounded-2xl shadow-xl">TRY AGAIN</button>
           </div>
        </div>
      )}

      {/* HUD - Remains React-driven for simplicity */}
      <div className="absolute top-0 left-0 right-0 p-8 flex justify-between items-start pointer-events-none z-50">
        <div className="bg-black/50 backdrop-blur-xl px-10 py-5 rounded-3xl border border-white/10 shadow-2xl">
          <p className="text-[10px] font-bungee text-green-400 uppercase mb-1 tracking-widest">Kills</p>
          <h2 className="text-6xl font-bungee text-white leading-none">{displayScore}</h2>
        </div>
        
        <div className="text-center bg-black/50 backdrop-blur-xl px-14 py-5 rounded-3xl border border-white/10 shadow-2xl">
          <p className="text-[10px] font-bungee text-red-400 uppercase mb-1 tracking-widest">Time Left</p>
          <h2 className={`text-6xl font-bungee leading-none ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-white'}`}>{timeLeft}s</h2>
        </div>

        <div className="bg-black/50 backdrop-blur-xl px-8 py-5 rounded-3xl border border-white/10 shadow-2xl flex flex-col items-center">
           <div className={`w-3 h-3 rounded-full mb-2 ${isInitializing ? 'bg-yellow-500 animate-pulse' : 'bg-green-500 shadow-[0_0_15px_#22c55e]'}`}></div>
           <p className="text-[8px] font-bungee text-white/50 uppercase tracking-tighter">AI READY</p>
        </div>
      </div>
    </div>
  );
};

export default GameScreen;
