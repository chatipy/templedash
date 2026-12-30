
import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Mesh, MathUtils, Color } from 'three';
import { Lane, PlayerAction, CharacterType } from '../../types';
import { JUMP_FORCE, GRAVITY } from '../../constants';

interface PlayerProps {
  lane: Lane;
  action: PlayerAction;
  characterType: CharacterType;
  onActionComplete: () => void;
  onTap?: () => void;
}

const Player: React.FC<PlayerProps> = ({ lane, action, characterType, onActionComplete, onTap }) => {
  const groupRef = useRef<Group>(null);
  const bodyRef = useRef<Group>(null);
  const headRef = useRef<Mesh>(null);
  const leftLegRef = useRef<Mesh>(null);
  const rightLegRef = useRef<Mesh>(null);
  const leftArmRef = useRef<Mesh>(null);
  const rightArmRef = useRef<Mesh>(null);

  const [verticalVelocity, setVerticalVelocity] = useState(0);
  const [yPos, setYPos] = useState(0);

  // Character Styles & Tuning
  const isHeavy = characterType === CharacterType.HEAVY;
  
  /** 
   * Tuning Agility:
   * Standard: 0.25 (High responsiveness)
   * Heavy: 0.12 (Medium responsiveness)
   */
  const agility = isHeavy ? 0.12 : 0.25;
  const primaryColor = isHeavy ? "#475569" : "#3b82f6";
  const accentColor = isHeavy ? "#f43f5e" : "#facc15";
  const scale = isHeavy ? 1.3 : 1.0;

  useFrame((state, delta) => {
    if (!groupRef.current || !bodyRef.current) return;

    // --- Lane Transitions with Banking Effect ---
    const prevX = groupRef.current.position.x;
    
    // Smooth Lane Transitions
    // We use a slightly frame-rate independent approach for more consistent feel
    const lerpAlpha = 1 - Math.pow(1 - agility, delta * 60);
    groupRef.current.position.x = MathUtils.lerp(groupRef.current.position.x, lane, lerpAlpha);

    // Calculate velocity for banking (tilt)
    const velocityX = groupRef.current.position.x - prevX;
    
    // Apply banking/tilt to the body based on lateral movement speed
    // This makes the slow turning of the Heavy character feel like "momentum"
    const targetBank = -velocityX * 6.0;
    bodyRef.current.rotation.z = MathUtils.lerp(bodyRef.current.rotation.z, targetBank, 0.15);
    // Subtle rotation on Y axis to look where we are going
    bodyRef.current.rotation.y = MathUtils.lerp(bodyRef.current.rotation.y, velocityX * 4.0, 0.1);


    // --- Physics (Jump / Fall) ---
    if (yPos > 0 || action === PlayerAction.JUMPING) {
      if (yPos === 0 && action === PlayerAction.JUMPING && verticalVelocity === 0) {
        setVerticalVelocity(JUMP_FORCE);
      }
      
      const nextVelocity = verticalVelocity - GRAVITY;
      const nextY = Math.max(0, yPos + nextVelocity);
      
      setYPos(nextY);
      setVerticalVelocity(nextVelocity);

      if (nextY === 0 && verticalVelocity < 0) {
        onActionComplete();
        setVerticalVelocity(0);
      }
    }
    groupRef.current.position.y = yPos;

    // --- Animations ---
    const t = state.clock.getElapsedTime() * (isHeavy ? 9 : 14);
    
    if (action === PlayerAction.RUNNING) {
      // Bobbing & Running
      bodyRef.current.position.y = Math.abs(Math.sin(t)) * 0.1;
      
      // Squash & Stretch
      bodyRef.current.scale.set(
        1 + Math.sin(t) * 0.05,
        1 - Math.abs(Math.sin(t)) * 0.05,
        1
      );

      if (leftLegRef.current) leftLegRef.current.rotation.x = Math.sin(t) * 1.2;
      if (rightLegRef.current) rightLegRef.current.rotation.x = Math.sin(t + Math.PI) * 1.2;
      if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(t + Math.PI) * 0.8;
      if (rightArmRef.current) rightArmRef.current.rotation.x = Math.sin(t) * 0.8;
      if (headRef.current) headRef.current.rotation.y = Math.sin(t * 0.2) * 0.2;
      
    } else if (action === PlayerAction.SLIDING) {
      bodyRef.current.position.y = -0.5;
      bodyRef.current.scale.set(1.2, 0.4, 1.2);
      bodyRef.current.rotation.x = -0.2;
    } else {
      // Idle / Reset
      bodyRef.current.scale.set(1, 1, 1);
      bodyRef.current.position.y = 0;
      bodyRef.current.rotation.x = 0;
    }
  });

  return (
    <group ref={groupRef} scale={scale} onClick={() => onTap?.()}>
      <group ref={bodyRef}>
        {/* Head */}
        <mesh ref={headRef} position={[0, 1.45, 0]}>
          <sphereGeometry args={[0.22, 16, 16]} />
          <meshStandardMaterial color="#fcd34d" />
          {/* Eyes */}
          <mesh position={[0.08, 0.05, 0.18]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshBasicMaterial color="#000" />
          </mesh>
          <mesh position={[-0.08, 0.05, 0.18]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshBasicMaterial color="#000" />
          </mesh>
          {/* Cap / Ornament */}
          <mesh position={[0, 0.15, -0.05]}>
            <boxGeometry args={[0.3, 0.1, 0.4]} />
            <meshStandardMaterial color={accentColor} />
          </mesh>
        </mesh>

        {/* Torso */}
        <mesh position={[0, 0.9, 0]}>
          <capsuleGeometry args={[0.25, 0.5, 4, 12]} />
          <meshStandardMaterial color={primaryColor} />
        </mesh>
        
        {/* Backpack / Heavy Core */}
        <mesh position={[0, 1.0, -0.2]}>
          <boxGeometry args={isHeavy ? [0.6, 0.6, 0.3] : [0.35, 0.45, 0.15]} />
          <meshStandardMaterial 
            color={isHeavy ? "#1e293b" : "#1d4ed8"} 
            emissive={isHeavy ? accentColor : "#000"} 
            emissiveIntensity={isHeavy ? 1.0 : 0} 
          />
        </mesh>

        {/* Arms */}
        <mesh ref={leftArmRef} position={[-0.35, 1.1, 0]}>
          <capsuleGeometry args={[0.08, 0.3, 4, 8]} />
          <meshStandardMaterial color={primaryColor} />
        </mesh>
        <mesh ref={rightArmRef} position={[0.35, 1.1, 0]}>
          <capsuleGeometry args={[0.08, 0.3, 4, 8]} />
          <meshStandardMaterial color={primaryColor} />
        </mesh>

        {/* Legs */}
        <mesh ref={leftLegRef} position={[-0.15, 0.4, 0]}>
          <capsuleGeometry args={[0.1, 0.5, 4, 8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh ref={rightLegRef} position={[0.15, 0.4, 0]}>
          <capsuleGeometry args={[0.1, 0.5, 4, 8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </group>

      {/* Dynamic Shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.49, 0]}>
        <circleGeometry args={[0.6, 32]} />
        <meshBasicMaterial color="#000" transparent opacity={0.4} />
      </mesh>
    </group>
  );
};

export default Player;
