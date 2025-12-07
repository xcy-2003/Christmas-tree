import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import Webcam from 'react-webcam';
import { TreeScene } from './components/TreeScene';
import { MotionDetector } from './services/motionService';
import { MotionData, TreeState } from './types';

// Constants for interaction
const MOTION_THRESHOLD = 0.15; // How much motion triggers 'Unleash' if in manual mode

export default function App() {
  const [treeState, setTreeState] = useState<TreeState>(TreeState.FORMED);
  const [motionData, setMotionData] = useState<MotionData>({ x: 0, y: 0, intensity: 0 });
  const [webcamEnabled, setWebcamEnabled] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  
  const webcamRef = useRef<Webcam>(null);
  const motionDetectorRef = useRef(new MotionDetector());
  // Fixed: Initialize useRef with null to satisfy argument requirement
  const requestRef = useRef<number | null>(null);

  // Main Loop for Webcam Analysis
  const update = useCallback(() => {
    if (webcamRef.current && webcamRef.current.video) {
      const data = motionDetectorRef.current.process(webcamRef.current.video);
      
      // Smooth the data a bit
      setMotionData(prev => ({
        x: prev.x * 0.8 + data.x * 0.2,
        y: prev.y * 0.8 + data.y * 0.2,
        intensity: prev.intensity * 0.7 + data.intensity * 0.3
      }));

      // Interaction Logic:
      // "Hand Open" (Unleash) simulation via Brightness/Coverage or pure Motion intensity
      // If a lot of motion is detected, we can assume "Unleash" if we were in a specific mode.
      // However, for UX stability, we stick to Parallax control primarily, 
      // but if intensity is VERY high (waving hands), we define that as "Unleash" momentarily.
      
      if (data.intensity > 0.4) {
          // High energy -> Chaos likely
          // Uncomment below to enable motion-based chaos triggering automatically
          // setTreeState(TreeState.CHAOS);
      }
    }
    requestRef.current = requestAnimationFrame(update);
  }, []);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [update]);

  // Derived progress value for the tree (0 = Chaos, 1 = Formed)
  // We use this to feed the lerp in the scene
  const [visualProgress, setVisualProgress] = useState(1);
  
  useEffect(() => {
    let target = treeState === TreeState.CHAOS ? 0 : 1;
    
    // Animate the visual progress state variable for UI reference or extra logic if needed
    // The actual smooth lerp happens in the shaders/components, but we keep this consistent.
    const interval = setInterval(() => {
        setVisualProgress(prev => {
            const diff = target - prev;
            if (Math.abs(diff) < 0.01) return target;
            return prev + diff * 0.1;
        });
    }, 16);
    return () => clearInterval(interval);
  }, [treeState]);


  const handleUnleash = () => setTreeState(TreeState.CHAOS);
  const handleForm = () => setTreeState(TreeState.FORMED);

  // Gesture simulation:
  // If user covers camera (Low light) -> Form?
  // If user opens hand (High light/motion) -> Chaos?
  // We'll stick to manual toggle for the "Grand" experience unless user enables webcam.

  return (
    <div className="w-full h-screen bg-black relative overflow-hidden font-serif text-white select-none">
      
      {/* 3D Scene */}
      <div className="absolute inset-0 z-0">
        <Canvas gl={{ antialias: false, stencil: false, depth: true }}>
          <TreeScene progress={visualProgress} motionData={motionData} />
        </Canvas>
      </div>

      {/* Overlay UI */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-8">
        
        {/* Header */}
        <div className="flex justify-between items-start">
          <div className="bg-black/40 backdrop-blur-md p-6 rounded-sm border border-yellow-600/50 shadow-[0_0_30px_rgba(255,215,0,0.2)]">
            <h1 className="text-4xl md:text-6xl font-['Cinzel'] text-[#ffd700] drop-shadow-lg tracking-wider">
              GRAND LUXURY
            </h1>
            <h2 className="text-xl md:text-2xl font-['Playfair_Display'] text-emerald-200 italic mt-2 tracking-widest">
              INTERACTIVE CHRISTMAS
            </h2>
          </div>
          
          {/* Webcam Preview (Small) */}
          <div className="relative group pointer-events-auto">
             <div className={`w-32 h-24 border-2 ${webcamEnabled ? 'border-yellow-500' : 'border-gray-600'} rounded overflow-hidden bg-black`}>
                {webcamEnabled && (
                    <Webcam
                        ref={webcamRef}
                        audio={false}
                        width={128}
                        height={96}
                        screenshotFormat="image/jpeg"
                        videoConstraints={{ facingMode: "user" }}
                        className="w-full h-full object-cover transform scale-x-[-1]"
                    />
                )}
                {!webcamEnabled && (
                    <div className="w-full h-full flex items-center justify-center text-xs text-gray-500 text-center px-2">
                        Camera Off
                    </div>
                )}
             </div>
             <button 
                onClick={() => setWebcamEnabled(!webcamEnabled)}
                className="absolute bottom-0 right-0 bg-yellow-600 text-xs px-2 py-1 text-black font-bold uppercase hover:bg-yellow-400 transition-colors"
             >
                {webcamEnabled ? 'Disable' : 'Enable'}
             </button>
             {webcamEnabled && (
                 <div className="absolute -bottom-6 left-0 right-0 text-[10px] text-center text-yellow-500 opacity-70">
                     Move hand to rotate view
                 </div>
             )}
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col items-center gap-6 mb-12 pointer-events-auto">
            {/* Gesture Hint */}
            {webcamEnabled && (
                <div className="text-emerald-300/80 text-sm font-light tracking-widest mb-2 animate-pulse">
                    {motionData.intensity > 0.3 ? "MOTION DETECTED" : "AWAITING GESTURE"}
                </div>
            )}

            <div className="flex items-center gap-8">
                <button
                    onMouseDown={handleUnleash}
                    onTouchStart={handleUnleash}
                    onMouseUp={handleForm}
                    onTouchEnd={handleForm}
                    className="
                        relative group overflow-hidden px-12 py-4 
                        bg-gradient-to-r from-[#004b2e] to-[#012b1d] 
                        border-2 border-[#ffd700] 
                        text-[#ffd700] font-['Cinzel'] text-xl tracking-[0.2em] font-bold
                        shadow-[0_0_20px_rgba(255,215,0,0.3)]
                        transition-all duration-300
                        hover:scale-105 hover:shadow-[0_0_40px_rgba(255,215,0,0.6)] active:scale-95
                    "
                >
                    <span className="relative z-10">HOLD TO UNLEASH</span>
                    <div className="absolute inset-0 bg-[#ffd700] transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300 opacity-20"></div>
                </button>
            </div>
            
            <p className="text-emerald-400/60 font-serif italic text-sm">
                "The most beautiful tree. Everyone says so."
            </p>
        </div>
      </div>

      {/* Debug Info (Optional) */}
      {debugMode && (
          <div className="absolute bottom-2 left-2 z-50 text-xs font-mono text-green-500 bg-black/80 p-2">
              X: {motionData.x.toFixed(2)} Y: {motionData.y.toFixed(2)} INT: {motionData.intensity.toFixed(2)}
          </div>
      )}
    </div>
  );
}