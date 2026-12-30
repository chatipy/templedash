
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Sky, Stars, Float, Environment, ContactShadows } from '@react-three/drei';
import { GameState, Lane, PlayerAction, CharacterType } from './types';
import { INITIAL_SPEED, SPEED_INCREMENT, SLIDE_DURATION } from './constants';
import Player from './components/Game/Player';
import World from './components/Game/World';
import MenuOverlay from './components/UI/MenuOverlay';
import { getDeathQuote } from './services/contentService';
import { initAudio, playSmashSound, playCollectSound } from './services/audioService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [totalCoins, setTotalCoins] = useState(() => {
    const saved = localStorage.getItem('totalCoins');
    return saved ? parseInt(saved) : 0;
  });
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  const [lane, setLane] = useState<Lane>(Lane.CENTER);
  const [playerAction, setPlayerAction] = useState<PlayerAction>(PlayerAction.RUNNING);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterType>(() => {
      const saved = localStorage.getItem('selectedCharacter');
      return (saved as CharacterType) || CharacterType.STANDARD;
  });
  const [deathQuote, setDeathQuote] = useState("");
  const [shake, setShake] = useState(false);
  const [flash, setFlash] = useState(false);
  const [touchPoint, setTouchPoint] = useState<{ x: number, y: number } | null>(null);
  
  const touchStart = useRef<{ x: number, y: number, time: number, currentX: number } | null>(null);

  useEffect(() => {
    localStorage.setItem('totalCoins', totalCoins.toString());
  }, [totalCoins]);

  useEffect(() => {
    localStorage.setItem('selectedCharacter', selectedCharacter);
  }, [selectedCharacter]);

  const handleSwipe = useCallback((direction: 'LEFT' | 'RIGHT' | 'UP' | 'DOWN') => {
    if (gameState !== GameState.PLAYING) return;

    if (direction === 'LEFT' || direction === 'RIGHT') {
      if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(10);
    }

    if (direction === 'LEFT') {
      setLane(prev => prev === Lane.LEFT ? Lane.LEFT : (prev === Lane.CENTER ? Lane.LEFT : Lane.CENTER));
    } else if (direction === 'RIGHT') {
      setLane(prev => prev === Lane.RIGHT ? Lane.RIGHT : (prev === Lane.CENTER ? Lane.RIGHT : Lane.CENTER));
    } else if (direction === 'UP' && (playerAction === PlayerAction.RUNNING || playerAction === PlayerAction.SLIDING)) {
      setPlayerAction(PlayerAction.JUMPING);
      if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(15);
    } else if (direction === 'DOWN' && playerAction === PlayerAction.RUNNING) {
      setPlayerAction(PlayerAction.SLIDING);
      if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([10, 50, 10]);
      setTimeout(() => setPlayerAction(prev => prev === PlayerAction.SLIDING ? PlayerAction.RUNNING : prev), SLIDE_DURATION);
    }
  }, [gameState, playerAction]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handleSwipe('LEFT');
      if (e.key === 'ArrowRight') handleSwipe('RIGHT');
      if (e.key === 'ArrowUp') handleSwipe('UP');
      if (e.key === 'ArrowDown') handleSwipe('DOWN');
      if (e.key === ' ' && gameState === GameState.MENU) startGame();
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStart.current = { 
        x: e.touches[0].clientX, 
        y: e.touches[0].clientY,
        currentX: e.touches[0].clientX,
        time: Date.now()
      };
      setTouchPoint({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    };

    const onTouchMove = (e: TouchEvent) => {
        if (!touchStart.current || gameState !== GameState.PLAYING) return;
        
        const touchX = e.touches[0].clientX;
        const touchY = e.touches[0].clientY;
        setTouchPoint({ x: touchX, y: touchY });

        const xDiff = touchStart.current.currentX - touchX;
        const yDiff = touchStart.current.y - touchY;
        
        const screenWidth = window.innerWidth;
        const dragThreshold = screenWidth * 0.1; 

        if (Math.abs(xDiff) > dragThreshold && Math.abs(xDiff) > Math.abs(yDiff) * 0.6) {
            if (xDiff > 0) {
                handleSwipe('LEFT');
            } else {
                handleSwipe('RIGHT');
            }
            touchStart.current.currentX = touchX;
        }
    };

    const onTouchEnd = (e: TouchEvent) => {
      setTouchPoint(null);
      if (!touchStart.current) return;
      
      const xDiff = touchStart.current.x - e.changedTouches[0].clientX;
      const yDiff = touchStart.current.y - e.changedTouches[0].clientY;
      const timeDiff = Date.now() - touchStart.current.time;
      
      const threshold = 40; 
      const tapThreshold = 250; 

      if (Math.abs(xDiff) < threshold && Math.abs(yDiff) < threshold && timeDiff < tapThreshold) {
        const screenWidth = window.innerWidth;
        const tapX = touchStart.current.x;
        
        if (tapX < screenWidth * 0.45) {
          handleSwipe('LEFT');
        } else if (tapX > screenWidth * 0.55) {
          handleSwipe('RIGHT');
        } else {
          handleSwipe('UP');
        }
      } else if (Math.abs(yDiff) > Math.abs(xDiff) && Math.abs(yDiff) > threshold) {
          if (yDiff > 0) handleSwipe('UP');
          else handleSwipe('DOWN');
      }
      
      touchStart.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: false });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [handleSwipe, gameState]);

  useEffect(() => {
    let interval: any;
    if (gameState === GameState.PLAYING) {
      interval = setInterval(() => {
        setScore(prev => prev + speed * 15);
        setSpeed(prev => Math.min(prev + SPEED_INCREMENT, 2.5));
      }, 100);
    }
    return () => clearInterval(interval);
  }, [gameState, speed]);

  const startGame = () => {
    initAudio(); 
    setGameState(GameState.PLAYING);
    setScore(0);
    setCoins(0);
    setSpeed(INITIAL_SPEED);
    setLane(Lane.CENTER);
    setPlayerAction(PlayerAction.RUNNING);
  };

  const handleGameOver = async () => {
    setGameState(GameState.GAMEOVER);
    setTotalCoins(prev => prev + coins);
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(200);
    const quote = await getDeathQuote(Math.floor(score));
    setDeathQuote(quote);
  };

  const triggerSmashEffect = () => {
    setShake(true);
    setFlash(true);
    playSmashSound(); 
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(30);
    setTimeout(() => {
      setShake(false);
      setFlash(false);
    }, 300);
  };

  const handleCoinCollect = () => {
    setCoins(prev => prev + 1);
    playCollectSound();
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(5);
  };

  return (
    <div className={`w-full h-screen bg-slate-950 relative overflow-hidden select-none touch-none ${shake ? 'animate-shake' : ''}`}>
      {/* Screen Flash Overlay */}
      {flash && <div className="absolute inset-0 z-[100] bg-white/20 pointer-events-none transition-opacity duration-300" />}

      {/* Touch Visualizer Glow */}
      {touchPoint && (
          <div 
            className="absolute rounded-full bg-emerald-400/20 blur-xl pointer-events-none z-[110] -translate-x-1/2 -translate-y-1/2 transition-opacity"
            style={{ 
                left: touchPoint.x, 
                top: touchPoint.y, 
                width: '120px', 
                height: '120px' 
            }}
          />
      )}

      <Canvas 
        shadows 
        gl={{ 
            antialias: true, 
            powerPreference: "high-performance",
            stencil: false,
            alpha: false
        }}
        dpr={[1, 2]} // Limit DPR on very high res mobile screens for performance
      >
        <PerspectiveCamera makeDefault position={[0, 4.5, 7]} fov={55} />
        <OrbitControls 
          enableZoom={false} 
          enablePan={false} 
          enableRotate={false} 
          target={[0, 1.5, -3]} 
        />
        
        <Sky sunPosition={[10, 15, 10]} turbidity={0.1} rayleigh={3} />
        <Stars radius={100} depth={50} count={2000} factor={4} saturation={0} fade speed={1} />
        <Environment preset="sunset" />
        <ambientLight intensity={0.7} />
        <directionalLight 
          position={[10, 20, 10]} 
          intensity={1.5} 
          castShadow 
          shadow-mapSize={[1024, 1024]}
        />

        {gameState !== GameState.MENU && (
          <World 
            speed={speed} 
            playerLane={lane} 
            playerAction={playerAction}
            playerY={0}
            characterType={selectedCharacter}
            onCollision={handleGameOver}
            onCoinCollect={handleCoinCollect}
            onSmash={triggerSmashEffect}
          />
        )}

        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.2}>
          <Player 
            lane={lane} 
            action={playerAction} 
            characterType={selectedCharacter}
            onActionComplete={() => setPlayerAction(PlayerAction.RUNNING)}
            onTap={() => handleSwipe('UP')}
          />
        </Float>

        <ContactShadows 
          position={[0, -0.49, 0]} 
          opacity={0.4} 
          scale={20} 
          blur={2} 
          far={4.5} 
        />

        <fog attach="fog" args={['#0f172a', 10, 50]} />
      </Canvas>

      <MenuOverlay 
        gameState={gameState} 
        score={score} 
        coins={coins}
        totalCoins={totalCoins}
        selectedCharacter={selectedCharacter}
        onSelectCharacter={setSelectedCharacter}
        onStart={startGame} 
        onRestart={startGame}
        deathQuote={deathQuote}
      />

      {gameState === GameState.PLAYING && speed > 0.8 && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[...Array(20)].map((_, i) => (
                <div 
                    key={i}
                    className="absolute bg-white/10"
                    style={{
                        width: '2px',
                        height: Math.random() * 200 + 100 + 'px',
                        left: Math.random() * 100 + '%',
                        top: '-300px',
                        animation: `speedLines ${Math.random() * 0.5 + 0.2}s linear infinite`,
                        opacity: (speed - 0.8) * 0.5
                    }}
                />
            ))}
        </div>
      )}

      {gameState === GameState.PLAYING && (
        <div className="absolute bottom-4 left-0 w-full px-4 text-center text-zinc-400 text-[10px] sm:text-xs font-bold uppercase tracking-[0.35em] pointer-events-none">
          Swipe / Arrows to move • Up to jump • Down to slide
        </div>
      )}
    </div>
  );
};

export default App;
