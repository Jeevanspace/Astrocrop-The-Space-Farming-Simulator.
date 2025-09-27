import React, { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  Stars,
  Environment,
  ContactShadows,
  Html,
  useTexture,
} from "@react-three/drei";

// A small helper to convert hex to THREE color-like array
const hexToRgb = (hex) => {
  const c = hex.replace("#", "");
  const bigint = parseInt(c, 16);
  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
};

// PlantMesh: procedural stem + leaves + flower with gentle sway
function PlantMesh({ biomass = 0.1, stress = 1.0, planetTone = "#2f7f36" }) {
  const stemRef = useRef();
  const leavesRef = useRef();
  const t = useRef(0);

  // normalized 0..1
  const norm = Math.max(0, Math.min(1, biomass / 5));
  const leavesCount = Math.min(8, Math.floor(norm * 8) + 1);

  // leaf color interpolation healthy -> stressed
  const healthy = [62, 180, 75].map((v) => v / 255);
  const stressed = [160, 110, 60].map((v) => v / 255);
  const mix = (a, b, s) => a + (b - a) * (1 - s);
  const leafColor = [
    Math.round(mix(stressed[0], healthy[0], stress) * 255),
    Math.round(mix(stressed[1], healthy[1], stress) * 255),
    Math.round(mix(stressed[2], healthy[2], stress) * 255),
  ];
  const leafHex = `rgb(${leafColor[0]}, ${leafColor[1]}, ${leafColor[2]})`;

  useFrame((state, delta) => {
    t.current += delta;
    // gentle sway: lower stress = more lively sway
    const sway = 0.08 * (1 - stress);
    if (stemRef.current) {
      stemRef.current.rotation.z = Math.sin(t.current * 1.2) * sway;
      // scale Y for growth (smooth)
      const targetScale = 0.6 + norm * 1.6;
      stemRef.current.scale.y += (targetScale - stemRef.current.scale.y) * 0.08;
    }
    if (leavesRef.current) {
      for (let i = 0; i < leavesRef.current.children.length; i++) {
        const leaf = leavesRef.current.children[i];
        leaf.rotation.z = 0.2 * Math.sin(t.current * 1.6 + i) * sway * 1.2;
      }
    }
  });

  const leaves = useMemo(() => {
    const arr = [];
    for (let i = 0; i < leavesCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const y = 0.2 + i * (0.9 / leavesCount);
      arr.push({ side, y, idx: i });
    }
    return arr;
  }, [leavesCount]);

  // flower/bud geometry + emissive bloom when mature
  const flowerScale = 0.4 + norm * 1.2;
  const flowerEmissive = norm > 0.65 ? "#ffcf4d" : "#000000";
  const flowerColor = norm > 0.65 ? "#ffd96b" : "#9bd36b";

  return (
    <group position={[0, -1.2, 0]} dispose={null}>
      <group ref={stemRef}>
        {/* stem */}
        <mesh position={[0, 0, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.06, 0.08, 1.6, 16]} />
          <meshStandardMaterial color={planetTone} roughness={0.6} metalness={0.05} />
        </mesh>

        {/* leaves */}
        <group ref={leavesRef} position={[0, 0, 0]}>
          {leaves.map((l) => (
            <mesh
              key={l.idx}
              position={[0.22 * l.side, 0.6 - l.y * 1.2, 0]}
              rotation={[0, 0, l.side * 0.6]}
              receiveShadow
            >
              <planeGeometry args={[0.5, 0.25, 6, 1]} />
              <meshStandardMaterial color={leafHex} side={2} roughness={0.7} />
            </mesh>
          ))}
        </group>

        {/* bud / flower */}
        <group position={[0, 0.9, 0]}>
          <mesh>
            <sphereGeometry args={[0.06 + norm * 0.06, 12, 12]} />
            <meshStandardMaterial color={flowerColor} roughness={0.35} />
          </mesh>
          {norm > 0.6 && (
            <mesh>
              <sphereGeometry args={[0.12 + norm * 0.08, 12, 12]} />
              <meshStandardMaterial
                emissive={flowerEmissive}
                emissiveIntensity={0.9}
                color={flowerColor}
                toneMapped={false}
              />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}

/** Scene wrapper component that adapts to `planet` props:
 *  planet = { name, base_temp_c_day, base_temp_c_night, gravity_g, pressure_kpa, co2_ppm, radiation_uSv_per_h, soil_ph }
 */
export default function Plant3D({ biomass = 0.1, stress = 1.0, planet = null }) {
  // planet-aware visual presets
  const p = planet || { name: "Earth" };
  const name = (p.name || "").toLowerCase();

  // choose color tones and sky/fog presets by planet
  let bgColor = "#071021";
  let groundColor = "#3b2c1a";
  let hemisphere = ["#dfe8ff", "#070a16", 0.6]; // sky, ground, intensity
  let envPreset = "sunset";
  let starsEnabled = true;
  let fogDensity = 0.03;
  let planetTone = "#2f7f36";

  if (name.includes("mars")) {
    bgColor = "#1a0b0c";
    groundColor = "#6b3b2a";
    hemisphere = ["#ffdccb", "#241416", 0.75];
    envPreset = "sunset";
    starsEnabled = true;
    fogDensity = 0.06;
    planetTone = "#b44f33";
  } else if (name.includes("moon")) {
    bgColor = "#020206";
    groundColor = "#2b2b2b";
    hemisphere = ["#909090", "#020204", 0.35];
    envPreset = "dawn";
    starsEnabled = true;
    fogDensity = 0.01;
    planetTone = "#7f7f7f";
  } else if (name.includes("earth")) {
    bgColor = "#0b1724";
    groundColor = "#23411a";
    hemisphere = ["#dff3ff", "#052033", 0.8];
    envPreset = "dawn";
    starsEnabled = false;
    fogDensity = 0.02;
    planetTone = "#2f7f36";
  } else {
    // default (alien) look
    bgColor = "#081021";
    groundColor = "#36403a";
    hemisphere = ["#d7cfe9", "#081018", 0.6];
    envPreset = "city";
    starsEnabled = true;
    fogDensity = 0.04;
    planetTone = "#2f7f36";
  }

  // subtle particle field / dust using many small sprites would be heavier;
  // use Stars for space and ContactShadows for grounded look
  return (
    <div style={{ width: "100%", height: 420, background: bgColor, borderRadius: 12, overflow: "hidden" }}>
      <Canvas shadows camera={{ position: [0, 0.9, 3.2], fov: 40 }}>
        {/* Ambient + hemisphere lighting tuned by planet */}
        <hemisphereLight color={hemisphere[0]} groundColor={hemisphere[1]} intensity={hemisphere[2]} />
        <directionalLight position={[4, 8, 3]} castShadow intensity={0.9} shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
        <ambientLight intensity={0.12} />

        {/* Environment (drei presets) for nicer lighting */}
        <Environment preset={envPreset} background={false} />

        {/* Stars / dust */}
        {starsEnabled && <Stars radius={80} depth={120} count={1500} factor={4} saturation={0} fade speed={0.15} />}

        {/* Plant */}
        <PlantMesh biomass={biomass} stress={stress} planetTone={planetTone} />

        {/* ground + contact shadow for realism */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.62, 0]} receiveShadow>
          <planeGeometry args={[18, 18]} />
          <meshStandardMaterial color={groundColor} roughness={1.0} metalness={0.0} />
        </mesh>

        {/* soft contact shadow under the plant */}
        <ContactShadows position={[0, -1.58, 0]} opacity={0.6} width={2.5} blur={1.8} far={1.6} />

        {/* Camera control */}
        <OrbitControls enablePan={false} enableZoom={true} autoRotate={false} />

      </Canvas>
    </div>
  );
}
