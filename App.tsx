import React, { useState, useRef, useEffect, Suspense, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Stars, Sparkles, Float, Line } from '@react-three/drei';
import * as THREE from 'three';
import { TreeParticles } from './components/TreeParticles';

// --- Background Music Component ---
const MusicPlayer = () => {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = 0.6;
      // Attempt autoplay
      audioRef.current.play().catch(() => {
        console.log("Autoplay blocked. Waiting for interaction.");
      });
    }
  }, []);

  // Render a hidden audio element so it exists in the DOM
  // This allows document.getElementsByTagName('audio') in the main App component to find it
  // and trigger play() on user interaction if autoplay failed.
  return (
    <audio 
      ref={audioRef}
      src="https://cdn.pixabay.com/download/audio/2022/10/25/audio_5b35790d6e.mp3?filename=stranger-things-124008.mp3"
      loop
    />
  );
};

// --- Lightning Effect Component ---
const LightningStorm = () => {
  const [strike, setStrike] = useState<{ points: THREE.Vector3[]; position: THREE.Vector3; colors: THREE.Color[] } | null>(null);
  const [flashIntensity, setFlashIntensity] = useState(0);
  const timeoutRef = useRef<number | null>(null);

  // Generate a random jagged lightning path
  const generateBolt = () => {
    const startX = (Math.random() - 0.5) * 50; 
    const startZ = -25 - Math.random() * 20;   
    const startY = 35; 
    
    const points: THREE.Vector3[] = [];
    const colors: THREE.Color[] = [];
    let currentPos = new THREE.Vector3(startX, startY, startZ);
    points.push(currentPos.clone());
    colors.push(new THREE.Color(1, 1, 1)); // Start White

    const segments = 25; // Increased segments for more "refined" jagged look
    for (let i = 0; i < segments; i++) {
      currentPos.y -= (35 + Math.random() * 5) / segments; // Move down
      
      const jaggedness = 1.2;
      currentPos.x += (Math.random() - 0.5) * jaggedness * 2; 
      currentPos.z += (Math.random() - 0.5) * jaggedness * 2; 
      
      points.push(currentPos.clone());

      // Create a gradient for the tail (tapering effect via opacity/color)
      // Top is white/hot, bottom fades to red/transparent
      const progress = i / segments;
      const color = new THREE.Color().setHSL(0.95, 1, 0.5 + (1-progress)*0.5); // Red hue
      colors.push(color);
    }
    
    // Determine center for the light source
    const centerPos = points[Math.floor(points.length / 3)].clone();
    
    return { points, position: centerPos, colors };
  };

  useFrame((state) => {
    // Randomly trigger lightning
    // Increased Probability: 0.05 (~3 strikes per second possible)
    if (!strike && Math.random() < 0.05) { 
       const newStrike = generateBolt();
       setStrike(newStrike);
       setFlashIntensity(40); // High intensity flash

       // Clear strike faster for "snappy" feel (50-150ms)
       if (timeoutRef.current) clearTimeout(timeoutRef.current);
       timeoutRef.current = window.setTimeout(() => {
         setStrike(null);
         setFlashIntensity(0);
       }, 50 + Math.random() * 100); 
    }

    // Flicker effect
    if (strike) {
      if (Math.random() > 0.2) {
        setFlashIntensity(Math.random() * 50 + 10); 
      } else {
        setFlashIntensity(0); 
      }
    }
  });

  return (
    <>
      {/* Global Ambient Flash - synchronizes with bolt */}
      <ambientLight intensity={strike ? 0.8 : 0} color="#ff0000" />
      
      {strike && (
        <group>
           {/* Glow/Bloom Line - Wider and transparent */}
           {/* Set depthWrite={false} to prevent z-fighting with the core line */}
           <Line 
            points={strike.points} 
            color="#ff0033" 
            lineWidth={10} 
            dashed={false}
            transparent
            opacity={0.3}
            depthWrite={false} 
            toneMapped={false}
          />

           {/* Core Bolt Line - Thin and Sharp (Refined) */}
           {/* Set depthWrite={false} and renderOrder to ensure it draws on top without z-fighting */}
          <Line 
            points={strike.points} 
            vertexColors={strike.colors}
            lineWidth={2.5} 
            dashed={false}
            transparent={false} // Make core solid to avoid dashing artifacts
            depthWrite={false}
            toneMapped={false} 
            renderOrder={1}
          />
          
          {/* Main Flash Light Source */}
          <pointLight 
            position={strike.position} 
            intensity={flashIntensity} 
            distance={200} 
            color="#ff3333" 
            decay={2}
          />
        </group>
      )}
    </>
  );
};


// --- Scene Setup ---
const TreeScene = ({ isExploded, onInteract }: { isExploded: boolean, onInteract: () => void }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    // Rotate the whole tree slowly
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.1;
    }
  });

  return (
    <group 
      ref={groupRef} 
      onClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
    >
      <TreeParticles isExploded={isExploded} />
      
      {/* Tree Topper - The Red Star/Rift */}
      {/* Position the group at the top, then float relative to that */}
      <group position={[0, 6.5, 0]}>
        <Float speed={4} rotationIntensity={1} floatIntensity={1}>
          <mesh castShadow>
            <octahedronGeometry args={[1.2, 0]} />
            <meshStandardMaterial 
              color="#FF0000" 
              emissive="#FF0000"
              emissiveIntensity={4}
              metalness={0.8} 
              roughness={0.2} 
              toneMapped={false}
            />
            <pointLight distance={15} intensity={4} color="#FF0000" decay={2} />
          </mesh>
        </Float>
      </group>
    </group>
  );
};

// --- Main App ---
export default function App() {
  const [isExploded, setIsExploded] = useState(false);
  const [interacted, setInteracted] = useState(false);
  
  // Logic to distinguish click vs drag
  const clickStartTime = useRef(0);

  const handlePointerDown = () => {
    clickStartTime.current = Date.now();
  };

  const handlePointerUp = () => {
    const duration = Date.now() - clickStartTime.current;
    if (duration < 200) {
      setIsExploded(prev => !prev);
      
      if (!interacted) {
        setInteracted(true);
        const audioElements = document.getElementsByTagName('audio');
        if (audioElements.length > 0 && audioElements[0].paused) {
          audioElements[0].play().catch(e => console.error("Audio still blocked", e));
        }
      }
    }
  };

  return (
    <div className="w-full h-screen bg-[#0b101b] relative selection:bg-none overflow-hidden">
      
      {/* Overlay Text - Stranger Things Style */}
      <div className="absolute top-0 left-0 w-full z-10 pointer-events-none p-12 flex flex-col items-center justify-center">
        {/* Main Title with Neon Glow and Outline effect via CSS classes/Shadows */}
        <h1 className="text-5xl md:text-7xl lg:text-8xl text-transparent text-stroke-red font-serif-display font-bold tracking-widest text-center"
            style={{
              WebkitTextStroke: '2px #ff0033', // Fallback outline
              color: 'transparent', // Hollow text
              textShadow: '0 0 20px rgba(255, 0, 51, 0.8), 0 0 40px rgba(255, 0, 51, 0.4)'
            }}
        >
          MERRY CHRISTMAS
        </h1>
        <div className="h-[2px] w-64 bg-red-600 mt-2 shadow-[0_0_15px_#ff0033]"></div>
        <p className="mt-4 text-red-500 text-opacity-80 font-serif-display text-lg md:text-xl tracking-[0.2em] uppercase glow-text">
          The Upside Down Edition
        </p>
      </div>

      <MusicPlayer />

      {/* 3D Canvas */}
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0, 25], fov: 45 }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        gl={{ toneMapping: THREE.ReinhardToneMapping }}
      >
        <Suspense fallback={null}>
          {/* Distinct Upside Down Blue Background */}
          <color attach="background" args={['#0b101b']} />
          
          {/* Fog for the Upside Down Atmosphere */}
          <fog attach="fog" args={['#0b101b', 10, 60]} />

          {/* Environment & Lighting */}
          <Environment preset="night" blur={0.8} />
          
          {/* Lightning Effect - Background Storm */}
          <LightningStorm />
          
          {/* Dim Ambient Light */}
          <ambientLight intensity={0.2} color="#111122" />
          
          {/* Eerie Blue Backlight */}
          <spotLight 
            position={[-10, 10, -10]} 
            angle={0.5} 
            penumbra={1} 
            intensity={2} 
            color="#0066ff" 
          />
          
          {/* Red Highlight Light - Static */}
          <pointLight position={[10, 5, 10]} intensity={1} color="#ff0033" distance={30} />

          {/* Background Elements */}
          <Stars radius={100} depth={50} count={3000} factor={3} saturation={0} fade speed={1} />
          
          {/* "Spores" / Ash particles - Upside Down characteristic */}
          <Sparkles 
            count={500} 
            scale={20} 
            size={2} 
            speed={0.2} 
            opacity={0.6} 
            color="#8899aa" 
          />

          {/* The Tree */}
          <TreeScene 
            isExploded={isExploded} 
            onInteract={() => {}} 
          />

          {/* Interaction Controls */}
          <OrbitControls 
            enablePan={false}
            enableZoom={true}
            minPolarAngle={Math.PI / 4}
            maxPolarAngle={Math.PI / 1.5}
            minDistance={10}
            maxDistance={40}
            autoRotate={false}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
