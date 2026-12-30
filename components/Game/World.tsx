
import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Mesh, Vector3 } from 'three';
import { SEGMENT_LENGTH, LANE_WIDTH } from '../../constants';
import { Lane, ObstacleData, CoinData, CharacterType, PlayerAction } from '../../types';

interface Particle {
  id: string;
  position: Vector3;
  velocity: Vector3;
  size: number;
  life: number;
  color: string;
  type?: 'SMASH' | 'FIRE';
}

interface ImpactLight {
  id: string;
  position: Vector3;
  intensity: number;
}

interface WorldProps {
  speed: number;
  playerLane: Lane;
  playerY: number;
  playerAction: string;
  characterType: CharacterType;
  onCollision: () => void;
  onCoinCollect: () => void;
  onSmash?: () => void;
}

const World: React.FC<WorldProps> = ({ 
  speed, 
  playerLane, 
  playerY, 
  playerAction, 
  characterType, 
  onCollision, 
  onCoinCollect,
  onSmash
}) => {
  const groupRef = useRef<Group>(null);
  const [obstacles, setObstacles] = useState<ObstacleData[]>([]);
  const [coins, setCoins] = useState<CoinData[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [impactLights, setImpactLights] = useState<ImpactLight[]>([]);
  
  // distanceRef tracks total distance traveled.
  const distanceRef = useRef(0);
  const [lastSegmentGenerated, setLastSegmentGenerated] = useState(0);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    distanceRef.current += speed;
    const dist = distanceRef.current;

    // Advance World Segments - Generate new objects every SEGMENT_LENGTH
    if (dist - lastSegmentGenerated > SEGMENT_LENGTH) {
      setLastSegmentGenerated(Math.floor(dist / SEGMENT_LENGTH) * SEGMENT_LENGTH);

      // Spawn Obstacles far ahead
      if (Math.random() > 0.4) {
        const lane = [Lane.LEFT, Lane.CENTER, Lane.RIGHT][Math.floor(Math.random() * 3)];
        const types = ['JUMP', 'SLIDE', 'WALL', 'FIRE_TRAP', 'SWINGING_OBJECT'];
        const type = types[Math.floor(Math.random() * types.length)] as any;
        
        const heightScale = 0.8 + Math.random() * 0.5;
        const rotation = (Math.random() - 0.5) * 0.2;

        setObstacles(prev => [
          ...prev.filter(o => o.z - dist > -10), // Cleanup passed obstacles
          {
            id: Math.random().toString(),
            type,
            lane,
            z: dist + 150,
            heightScale,
            rotation
          }
        ]);
      }

      // Spawn Coins far ahead
      if (Math.random() > 0.3) {
        const lane = [Lane.LEFT, Lane.CENTER, Lane.RIGHT][Math.floor(Math.random() * 3)];
        setCoins(prev => [
          ...prev.filter(c => c.z - dist > -10),
          {
            id: Math.random().toString(),
            lane,
            z: dist + 150
          }
        ]);
      }
    }

    // Impact Light Physics (fading)
    setImpactLights(prev => 
      prev
        .map(l => ({ ...l, intensity: l.intensity * 0.85 }))
        .filter(l => l.intensity > 0.01)
    );

    // Obstacle specific effects (Fire particles)
    obstacles.forEach(obs => {
      if (obs.type === 'FIRE_TRAP' && Math.random() > 0.8) {
        const relativeZ = -(obs.z - dist);
        if (relativeZ > -25 && relativeZ < 5) {
          setParticles(prev => [...prev, {
            id: Math.random().toString(),
            type: 'FIRE',
            position: new Vector3(
              obs.lane + (Math.random() - 0.5) * 1.5,
              -0.4,
              relativeZ + (Math.random() - 0.5) * 1.5
            ),
            velocity: new Vector3(
              (Math.random() - 0.5) * 0.05,
              Math.random() * 0.1 + 0.05,
              speed * 0.5
            ),
            size: Math.random() * 0.2 + 0.1,
            life: 0.5 + Math.random() * 0.5,
            color: Math.random() > 0.5 ? '#f59e0b' : '#ef4444'
          }]);
        }
      }
    });

    // Particles Physics
    setParticles(prev => 
      prev
        .map(p => ({
          ...p,
          position: p.position.clone().add(p.velocity),
          velocity: new Vector3(
            p.velocity.x, 
            p.type === 'FIRE' ? p.velocity.y * 1.05 : p.velocity.y - 0.01, 
            p.velocity.z + (p.type === 'FIRE' ? 0 : speed * 0.02)
          ),
          life: p.life - delta * 1.5
        }))
        .filter(p => p.life > 0)
    );

    // --- Collision Detection ---
    let hitSomething = false;
    let collectedCoins: string[] = [];

    // Obstacle Collisions
    obstacles.forEach(obs => {
      const relativeZ = obs.z - dist;
      if (Math.abs(relativeZ) < 1.0 && obs.lane === playerLane) {
        if (obs.type === 'WALL' && characterType === CharacterType.HEAVY) {
          // Smashable by heavy
        } else {
          let hit = false;
          if (obs.type === 'WALL') hit = true;
          if (obs.type === 'JUMP' && playerAction !== PlayerAction.JUMPING) hit = true;
          if (obs.type === 'FIRE_TRAP' && playerAction !== PlayerAction.JUMPING) hit = true;
          if (obs.type === 'SLIDE' && playerAction !== PlayerAction.SLIDING) hit = true;
          if (obs.type === 'SWINGING_OBJECT' && playerAction !== PlayerAction.SLIDING) hit = true;
          
          if (hit) hitSomething = true;
        }
      }
    });

    if (hitSomething) {
      onCollision();
      return;
    }

    // Coin Collection
    coins.forEach(coin => {
      const relativeZ = coin.z - dist;
      if (Math.abs(relativeZ) < 1.2 && coin.lane === playerLane && playerY < 1.5) {
        collectedCoins.push(coin.id);
      }
    });

    if (collectedCoins.length > 0) {
      collectedCoins.forEach(() => onCoinCollect());
      setCoins(prev => prev.filter(c => !collectedCoins.includes(c.id)));
    }

    // Heavy Smash Logic
    if (characterType === CharacterType.HEAVY) {
      const smashedIds: string[] = [];
      const smashLocations: { lane: number, z: number }[] = [];

      obstacles.forEach(obs => {
        if (obs.type === 'WALL' && Math.abs(obs.z - dist) < 1.2 && obs.lane === playerLane) {
          smashedIds.push(obs.id);
          smashLocations.push({ lane: obs.lane, z: -(obs.z - dist) });
        }
      });

      if (smashedIds.length > 0) {
        smashedIds.forEach((_, idx) => {
          if (onSmash) onSmash();
          
          // Trigger Smash Visuals: Light Burst
          setImpactLights(prev => [...prev, {
            id: Math.random().toString(),
            position: new Vector3(smashLocations[idx].lane, 1, smashLocations[idx].z),
            intensity: 3.0
          }]);

          // Trigger Smash Visuals: Particle Burst
          const burstSize = 20;
          const newParticles: Particle[] = [];
          for (let i = 0; i < burstSize; i++) {
            newParticles.push({
              id: Math.random().toString(),
              type: 'SMASH',
              position: new Vector3(
                smashLocations[idx].lane + (Math.random() - 0.5),
                1 + (Math.random() - 0.5),
                smashLocations[idx].z
              ),
              velocity: new Vector3(
                (Math.random() - 0.5) * 0.3,
                Math.random() * 0.3,
                (Math.random() - 0.5) * 0.2
              ),
              size: Math.random() * 0.15 + 0.05,
              life: 0.6 + Math.random() * 0.4,
              color: Math.random() > 0.5 ? '#f43f5e' : '#450a0a' // Wall debris colors
            });
          }
          setParticles(prev => [...prev, ...newParticles]);
        });
        setObstacles(prev => prev.filter(o => !smashedIds.includes(o.id)));
      }
    }
  });

  const currentSegmentIndex = Math.floor(distanceRef.current / SEGMENT_LENGTH);
  const segmentsToRender = Array.from({ length: 8 }, (_, i) => currentSegmentIndex + i);

  return (
    <group ref={groupRef}>
      {/* Ground Segments */}
      {segmentsToRender.map((segIdx) => (
        <group key={segIdx} position={[0, -0.5, -(segIdx * SEGMENT_LENGTH - distanceRef.current)]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[LANE_WIDTH * 3.5, SEGMENT_LENGTH]} />
            <meshStandardMaterial color={segIdx % 2 === 0 ? "#334155" : "#1e293b"} roughness={0.8} />
          </mesh>
          <gridHelper args={[LANE_WIDTH * 3, 10, "#475569", "#475569"]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} />
          
          <group position={[-4, 0, 0]}>
            <mesh position={[0, 2.5, 0]}>
              <boxGeometry args={[1, 5, 1]} />
              <meshStandardMaterial color="#475569" />
            </mesh>
            <mesh position={[0.6, 3, 0]}>
              <sphereGeometry args={[0.2, 8, 8]} />
              <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={2} />
            </mesh>
          </group>
          <group position={[4, 0, 0]}>
            <mesh position={[0, 2.5, 0]}>
              <boxGeometry args={[1, 5, 1]} />
              <meshStandardMaterial color="#475569" />
            </mesh>
            <mesh position={[-0.6, 3, 0]}>
              <sphereGeometry args={[0.2, 8, 8]} />
              <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={2} />
            </mesh>
          </group>
          
          {segIdx % 3 === 0 && (
            <mesh position={[0, 5, 0]}>
              <boxGeometry args={[10, 1, 1.5]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
          )}
        </group>
      ))}

      {/* Obstacles */}
      {obstacles.map(obs => {
        // Unique animation parameters per obstacle ID
        const seed = parseFloat(obs.id.split('.')[1] || '0');
        const swingSpeed = 2 + (seed % 5) * 0.2;
        const phase = seed % 100;
        const currentTime = Date.now() * 0.001;
        const swingAngle = Math.sin(currentTime * swingSpeed + phase) * (0.6 + (seed % 3) * 0.1);

        return (
          <group 
            key={obs.id} 
            position={[obs.lane, -0.5, -(obs.z - distanceRef.current)]}
            rotation={[0, obs.rotation, 0]}
          >
            {obs.type === 'WALL' && (
              <mesh position={[0, 1 * obs.heightScale, 0]} scale={[1, obs.heightScale, 1]}>
                <boxGeometry args={[LANE_WIDTH - 0.2, 2, 0.8]} />
                <meshStandardMaterial color="#f43f5e" roughness={0.4} emissive="#991b1b" emissiveIntensity={0.3} />
              </mesh>
            )}
            {obs.type === 'JUMP' && (
              <group scale={[1, obs.heightScale, 1]}>
                <mesh position={[0, 0.1, 0]}>
                  <boxGeometry args={[LANE_WIDTH - 0.2, 0.2, 1]} />
                  <meshStandardMaterial color="#3b82f6" />
                </mesh>
                <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 4, 0, 0]}>
                  <boxGeometry args={[LANE_WIDTH - 0.4, 0.1, 0.5]} />
                  <meshStandardMaterial color="#60a5fa" />
                </mesh>
              </group>
            )}
            {obs.type === 'FIRE_TRAP' && (
              <group>
                <mesh position={[0, 0.05, 0]} scale={[1, 1, obs.heightScale * 1.5]}>
                  <boxGeometry args={[LANE_WIDTH - 0.2, 0.1, 2]} />
                  <meshStandardMaterial color="#ef4444" emissive="#f87171" emissiveIntensity={2} />
                </mesh>
                <pointLight color="#ef4444" intensity={1 * obs.heightScale} distance={4} position={[0, 0.5, 0]} />
              </group>
            )}
            {obs.type === 'SLIDE' && (
              <group position={[0, 2 * obs.heightScale, 0]}>
                <mesh>
                  <boxGeometry args={[LANE_WIDTH + 0.5, 1.5 * obs.heightScale, 0.8]} />
                  <meshStandardMaterial color="#facc15" />
                </mesh>
                <mesh position={[0, -0.7 * obs.heightScale, 0]}>
                  <boxGeometry args={[LANE_WIDTH + 0.5, 0.1, 0.8]} />
                  <meshBasicMaterial color="#000" />
                </mesh>
              </group>
            )}
            {obs.type === 'SWINGING_OBJECT' && (
               <group position={[0, 4.5, 0]}>
                  {/* Predictable Swing Animation */}
                  <group rotation={[0, 0, swingAngle]}>
                     {/* Chain */}
                     <mesh position={[0, -2, 0]}>
                        <cylinderGeometry args={[0.03, 0.03, 4]} />
                        <meshStandardMaterial color="#475569" />
                     </mesh>
                     {/* Spiked Ball */}
                     <group position={[0, -4, 0]} scale={[obs.heightScale, obs.heightScale, obs.heightScale]}>
                        <mesh rotation={[currentTime * 2, currentTime * 3, 0]}>
                          <sphereGeometry args={[0.5, 16, 16]} />
                          <meshStandardMaterial color="#f43f5e" metalness={0.8} roughness={0.2} />
                        </mesh>
                        {[...Array(8)].map((_, i) => (
                          <mesh key={i} rotation={[Math.PI * i / 4, Math.PI * (i % 2), currentTime]} position={[0, 0, 0]}>
                            <coneGeometry args={[0.12, 0.7, 8]} position={[0, 0.4, 0]} />
                            <meshStandardMaterial color="#94a3b8" metalness={1} />
                          </mesh>
                        ))}
                     </group>
                  </group>
                  {/* Ceiling Mount */}
                  <mesh position={[0, 0, 0]}>
                    <boxGeometry args={[0.5, 0.2, 0.5]} />
                    <meshStandardMaterial color="#1e293b" />
                  </mesh>
               </group>
            )}
          </group>
        );
      })}

      {/* Coins */}
      {coins.map(coin => (
        <group key={coin.id} position={[coin.lane, 0.6, -(coin.z - distanceRef.current)]}>
          <mesh rotation={[0, Date.now() * 0.005, 0]}>
            <cylinderGeometry args={[0.35, 0.35, 0.12, 16]} rotation={[Math.PI / 2, 0, 0]} />
            <meshStandardMaterial color="#fbbf24" metalness={1} roughness={0.1} emissive="#b45309" emissiveIntensity={0.5} />
          </mesh>
          <pointLight color="#fbbf24" intensity={0.5} distance={3} />
        </group>
      ))}

      {/* Particles */}
      {particles.map(p => (
        <mesh key={p.id} position={p.position}>
          <boxGeometry args={[p.size, p.size, p.size]} />
          <meshStandardMaterial 
            color={p.color} 
            transparent 
            opacity={Math.min(p.life, 1.0)} 
            emissive={p.color} 
            emissiveIntensity={p.type === 'FIRE' || p.type === 'SMASH' ? 2 : 0.5} 
          />
        </mesh>
      ))}

      {/* Impact Lights */}
      {impactLights.map(l => (
        <pointLight 
          key={l.id} 
          position={l.position} 
          intensity={l.intensity} 
          color="#f43f5e" 
          distance={10} 
        />
      ))}
    </group>
  );
};

export default World;
