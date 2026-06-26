import React, { useState, useEffect } from "react";
import { Play, Pause, Info, HelpCircle, Activity, Sparkles, RefreshCw, Maximize, Minimize } from "lucide-react";
import { ScientificSchematic } from "../types";

interface DiagramVisualizerProps {
  topic: string;
  arModel: string;
  flowchart: string[];
  diagramDescription: string;
  themeMode?: "light" | "dark";
  scientificSchematic?: ScientificSchematic;
}

export default function DiagramVisualizer({
  topic,
  arModel,
  flowchart,
  diagramDescription,
  themeMode,
  scientificSchematic,
}: DiagramVisualizerProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Auto-advance active step for custom flowchart
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isPlaying && flowchart && flowchart.length > 0) {
      timer = setInterval(() => {
        setActiveStep((prev) => (prev + 1) % flowchart.length);
      }, 4500);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, flowchart?.length]);

  // Normalize model name or topic string to determine which schematic diagram to render
  const modelLower = (arModel || "").toLowerCase().trim();
  const topicLower = (topic || "").toLowerCase().trim();

  let diagramType: "heart" | "motor" | "water" | "solar" | "computer" | "generic" = "generic";

  if (topicLower === "human heart" || topicLower === "blood circulation") {
    diagramType = "heart";
  } else if (topicLower === "electric motor" || topicLower === "ac motor" || topicLower === "dc motor") {
    diagramType = "motor";
  } else if (topicLower === "water cycle" || topicLower === "hydrological cycle") {
    diagramType = "water";
  } else if (topicLower === "solar system") {
    diagramType = "solar";
  } else if (topicLower === "computer architecture" || topicLower === "von neumann architecture") {
    diagramType = "computer";
  } else if (scientificSchematic && scientificSchematic.hasSchematic) {
    // Fallback to custom generated generic scientific schematic
    diagramType = "generic";
  }

  const [activeView, setActiveView] = useState<"diagram" | "flowchart">("diagram");
  const hasCustomDiagram = (scientificSchematic && scientificSchematic.hasSchematic) || diagramType !== "generic";
  // Optional generic schematic auto-layout so LLM generated x/y don't overlap. Build on the fly.
  const layoutScientificSchematic = () => {
    if (!scientificSchematic || !scientificSchematic.hasSchematic || diagramType !== "generic") {
      return scientificSchematic;
    }

    const newSch = { ...scientificSchematic };
    newSch.nodes = [...(newSch.nodes || [])];
    
    // Auto-layout in a circle or oval
    const total = newSch.nodes.length;
    if (total > 0) {
      const centerX = 200;
      const centerY = 150;
      const rx = 130; // X radius
      const ry = 90; // Y radius

      newSch.nodes.forEach((node, i) => {
        const angle = (i / total) * Math.PI * 2 - Math.PI / 2; // Start from top
        node.x = centerX + rx * Math.cos(angle);
        node.y = centerY + ry * Math.sin(angle);
      });
    }

    return newSch;
  };

  const activeSchematic = layoutScientificSchematic();

  const currentView = hasCustomDiagram ? activeView : "flowchart";

  // Coordinate mapper for snake layout in 400x300 viewBox
  const getCoordinates = (index: number, total: number) => {
    if (total <= 1) {
      return { x: 200, y: 145 };
    }
    if (total === 2) {
      const xs = [110, 290];
      return { x: xs[index], y: 145 };
    }
    if (total === 3) {
      const xs = [65, 200, 335];
      return { x: xs[index], y: 145 };
    }
    if (total === 4) {
      const coords = [
        { x: 90,  y: 85 },
        { x: 310, y: 85 },
        { x: 310, y: 205 },
        { x: 90,  y: 205 }
      ];
      return coords[index];
    }
    if (total === 5) {
      const coords = [
        { x: 65,  y: 75 },
        { x: 200, y: 75 },
        { x: 335, y: 75 },
        { x: 265, y: 215 },
        { x: 135, y: 215 }
      ];
      return coords[index];
    }
    // total === 6 or higher fallback
    const coords = [
      { x: 65,  y: 75 },
      { x: 200, y: 75 },
      { x: 335, y: 75 },
      { x: 335, y: 215 },
      { x: 200, y: 215 },
      { x: 65,  y: 215 }
    ];
    return coords[index % 6];
  };

  const renderConnectorPaths = () => {
    if (!flowchart || flowchart.length <= 1) return null;
    const paths: React.JSX.Element[] = [];

    for (let i = 0; i < flowchart.length - 1; i++) {
      const c1 = getCoordinates(i, flowchart.length);
      const c2 = getCoordinates(i + 1, flowchart.length);
      const isActivePath = isPlaying && activeStep === i;

      let pathD = "";
      // Since card size is width=115, height=66
      const halfWidth = 57.5;
      const halfHeight = 33;

      if (Math.abs(c1.y - c2.y) < 10) {
        // Horizontal connection on same row
        if (c1.x < c2.x) {
          // Moving right
          pathD = `M ${c1.x + halfWidth} ${c1.y} L ${c2.x - halfWidth} ${c1.y}`;
        } else {
          // Moving left
          pathD = `M ${c1.x - halfWidth} ${c1.y} L ${c2.x + halfWidth} ${c1.y}`;
        }
      } else if (Math.abs(c1.x - c2.x) < 10) {
        // Vertical connection on same column
        if (c1.y < c2.y) {
          pathD = `M ${c1.x} ${c1.y + halfHeight} L ${c1.x} ${c2.y - halfHeight}`;
        } else {
          pathD = `M ${c1.x} ${c1.y - halfHeight} L ${c1.x} ${c2.y + halfHeight}`;
        }
      } else {
        // Smooth S-curve connection
        const startX = c1.x;
        const startY = c1.y + halfHeight;
        const endX = c2.x;
        const endY = c2.y - halfHeight;
        const midY = (startY + endY) / 2;
        pathD = `M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}`;
      }

      paths.push(
        <g key={`path-${i}`}>
          {/* Base connection pathway track */}
          <path
            d={pathD}
            fill="none"
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth="2.5"
            markerEnd="url(#arrow)"
          />
          {/* Animated active signal conduit */}
          {isActivePath && (
            <path
              d={pathD}
              fill="none"
              stroke="#22d3ee"
              strokeWidth="2.5"
              strokeDasharray="6 4"
              className="animate-dash"
              markerEnd="url(#arrow-active)"
            />
          )}
        </g>
      );
    }
    return paths;
  };

  // Define informational content based on diagram type
  const nodeInfo: Record<string, string> = {
    // Heart nodes
    Lungs: "Lungs (Pulmonary Circuit): Where carbon dioxide is discharged from the blood and oxygen is absorbed.",
    "Left Atrium": "Left Atrium: Receives freshly oxygen-rich blood from pulmonary veins and pumps it to the Left Ventricle.",
    "Left Ventricle": "Left Ventricle: The thickest muscular chamber. Pumps the oxygenated blood out into the entire Systemic Aorta.",
    "Right Atrium": "Right Atrium: Accumulates used, oxygen-poor blood returning from the upper and lower body tissues via the vena cava.",
    "Right Ventricle": "Right Ventricle: Pumps deoxygenated blood received from right atrium up through pulmonary valve into the lungs.",
    "Systemic Body": "Body Organ Capillaries: Delivers oxygenated blood to muscles and vital tissues, collecting metabolic carbon dioxide.",
    
    // Motor nodes
    Stator: "Stator Electromagnet: High-grade copper windings that generate external stationary magnetic field loops when powered.",
    Rotor: "Rotor Core (Armature): Steel laminate cylinder that rotates inside stator under electromagnetic torque.",
    Commutator: "Commutator: Split metal ring on shaft that reverses electrical current direction twice per rotation to keep torque moving one-way.",
    Brushes: "Carbon Brushes: Static electrical contacts that rub on the rotating commutator to deliver power smoothly.",
    "Magnetic Flux": "Magnetic Flux Lines: Invisible magnetic force lines radiating from North to South pole, causing force under Lorentz physical laws.",
    
    // Water Nodes
    "Solar Rays": "Solar Energy: Initiating thermal engine. Heats surface water to break intermolecular liquid bonds.",
    Evaporation: "Evaporation: Water molecules absorbing kinetic energy, vaporizing upward from the warm salt ocean into gaseous phase.",
    Condensation: "Condensation: Rising water vapour cooling down in altitude, condensing into tiny droplets to form clouds.",
    Precipitation: "Precipitation: Droplets reaching heavy density thresholds and falling as rain, snow, or sleet onto mountain peaks.",
    Runoff: "Infiltration & Surface Runoff: Fresh rainwater washing into rivers, recharging groundwater aquifers, and streaming back to marine basins.",

    // Solar Nodes
    Sun: "Sun (Sol Core): Accounts for 99.8% of solar system mass. Powered by core nuclear hydrogen fusion, sustaining planetary orbits.",
    Mercury: "Mercury: The closest planet to the Sun. Super fast orbital velocity with high thermal extremes.",
    Venus: "Venus: Covered by thick toxic greenhouse atmosphere making it the hottest planet in the system.",
    Earth: "Earth: The goldilocks wet habitable zone. One satellite moon with stable surface water plates.",
    Mars: "Mars: The dry oxygen-poor iron desert planet. Houses Olympus Mons, the largest volcano in the system.",

    // Computer Architecture nodes
    "Control Unit": "Control Unit (CU): Decodes machine code, translates program steps, and orchestrates electrical sync signals to the whole computer.",
    ALU: "Arithmetic Logic Unit (ALU): Executes hardware-level addition, subtraction, boolean logic AND/OR comparisons.",
    Registers: "CPU Registers: Ultra-fast temporary RAM cells on the CPU die storing active numbers currently being loaded.",
    "Main Memory": "Main Memory (RAM): High-speed volatile grid storing currently loaded programs and variable records.",
    "System Bus": "Data & Address Bus: Multi-lane copper trace pathways routing address packets and variable data bytes between CPU and RAM."
  };

  // Dynamically populate diagram info with flowchart steps and custom schematic node descriptions
  const dynamicNodeInfo: Record<string, string> = { ...nodeInfo };
  if (flowchart && flowchart.length > 0) {
    flowchart.forEach((step, idx) => {
      dynamicNodeInfo[`Step ${idx + 1}`] = step;
    });
  }

  if (scientificSchematic?.nodes) {
    scientificSchematic.nodes.forEach((node) => {
      dynamicNodeInfo[node.id] = `${node.label}: ${node.description}`;
      dynamicNodeInfo[node.label] = `${node.label}: ${node.description}`;
    });
  }

  const handleNodeClick = (id: string) => {
    setSelectedNode(selectedNode === id ? null : id);
  };

  let displayName = hoveredNode || selectedNode || "";
  if (scientificSchematic?.nodes) {
    const matchedNode = scientificSchematic.nodes.find(n => n.id === displayName || n.label === displayName);
    if (matchedNode) {
      displayName = matchedNode.label;
    }
  }

  return (
    <div id="diagram-viewport-container" className={`transition-all text-left ${
      isFullscreen
        ? "fixed inset-0 z-50 w-full h-full p-4 md:p-12 flex flex-col"
        : "p-5 rounded-3xl border space-y-4 border-orange-500/55 shadow-[0_0_12px_rgba(249,115,22,0.3)]"
    } ${
      themeMode === "light"
        ? isFullscreen ? "bg-slate-50 text-slate-800" : "bg-white text-slate-800"
        : isFullscreen ? "bg-neutral-950 text-white" : "bg-neutral-900/60 backdrop-blur-md text-white"
    }`}>
      <div className={isFullscreen ? "max-w-7xl mx-auto w-full h-full flex flex-col space-y-4" : ""}>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <span className={`text-[10px] font-mono tracking-widest uppercase font-bold block ${
              themeMode === "light" ? "text-orange-600" : "text-cyan-400"
            }`}>
              Interactive Flow Schematic & Process
            </span>
            <h4 className={`text-sm font-sans font-semibold tracking-tight flex items-center space-x-2 ${
              themeMode === "light" ? "text-slate-800" : "text-white"
            }`}>
              <span>
                {diagramType === "heart" && (currentView === "diagram" ? "Double Circulation Blood Flow Loop" : "Blood Circulation Sequential Flow Chart")}
                {diagramType === "motor" && (currentView === "diagram" ? "Lorentz Force AC/DC Motor Physics" : "Electric Motor Operation Flow Chart")}
                {diagramType === "water" && (currentView === "diagram" ? "Hydrological Precipitation & Runoff Loop" : "Water Cycle Process Flow Chart")}
                {diagramType === "solar" && (currentView === "diagram" ? "Gravitational Keplerian Planetary Orbits" : "Solar System Spatial Flow Chart")}
                {diagramType === "computer" && (currentView === "diagram" ? "John von Neumann Computer Data Pipeline" : "von Neumann Computer Architecture Flow Chart")}
                {diagramType === "generic" && `${topic} Process Flow Chart`}
              </span>
              <Activity className={`w-3.5 h-3.5 animate-pulse ${
                themeMode === "light" ? "text-orange-600" : "text-cyan-400"
              }`} />
            </h4>
          </div>
          <div className="flex items-center space-x-2">
            <button
              id="diagram-play-toggle"
              onClick={() => setIsPlaying(!isPlaying)}
              className={`p-1.5 rounded-lg border transition-all ${
                themeMode === "light"
                  ? "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                  : "bg-white/5 border-white/10 hover:bg-white/10 text-white"
              }`}
              title={isPlaying ? "Pause Flow Animation" : "Play Flow Animation"}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              id="diagram-fullscreen-toggle"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className={`p-1.5 rounded-lg border transition-all ${
                themeMode === "light"
                  ? "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                  : "bg-white/5 border-white/10 hover:bg-white/10 text-white"
              }`}
              title={isFullscreen ? "Minimize Flow Animation" : "Maximize Flow Animation"}
            >
              {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

      {hasCustomDiagram && (
        <div id="diagram-view-selector-tabs" className={`flex p-0.5 border rounded-xl w-fit ${
          themeMode === "light" ? "bg-slate-100 border-slate-200" : "bg-neutral-950/60 border-white/5"
        }`}>
          <button
            id="btn-diagram-view-schematic"
            onClick={() => {
              setActiveView("diagram");
              setSelectedNode(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200 ${
              currentView === "diagram"
                ? (themeMode === "light" ? "bg-orange-500 text-white font-bold shadow-sm shadow-orange-500/10" : "bg-cyan-500 text-neutral-900 bg-cyan-400 text-neutral-950 shadow-md shadow-cyan-500/15")
                : (themeMode === "light" ? "text-slate-500 hover:text-slate-800 hover:bg-white" : "text-white/60 hover:text-white hover:bg-white/5")
            }`}
          >
            Scientific Schematic
          </button>
          <button
            id="btn-diagram-view-flowchart"
            onClick={() => {
              setActiveView("flowchart");
              setSelectedNode(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200 ${
              currentView === "flowchart"
                ? (themeMode === "light" ? "bg-orange-500 text-white font-bold shadow-sm shadow-orange-500/10" : "bg-cyan-500 text-neutral-950 bg-cyan-400 text-neutral-950 shadow-md shadow-cyan-500/15")
                : (themeMode === "light" ? "text-slate-500 hover:text-slate-800 hover:bg-white" : "text-white/60 hover:text-white hover:bg-white/5")
            }`}
          >
            Process Flow Chart
          </button>
        </div>
      )}

      <div className={`relative w-full ${isFullscreen ? "flex-1" : "aspect-[4/3]"} rounded-2xl overflow-hidden flex items-center justify-center p-2 select-none border ${
        themeMode === "light" ? "bg-slate-950 border-slate-300 shadow-inner" : "bg-black/40 border-white/5"
      }`}>
        
        {/* Render actual custom educational diagrams */}
        
        {currentView === "diagram" && diagramType === "heart" && (
          <svg viewBox="0 0 400 300" className="w-full h-full">
            {/* Lungs at the top */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Lungs")}
              onMouseEnter={() => setHoveredNode("Lungs")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <rect x="130" y="20" width="140" height="40" rx="10" fill="rgba(6, 182, 212, 0.1)" stroke="#06b6d4" strokeWidth="2" className="transition-all group-hover:fill-cyan-500/25" />
              <text x="200" y="45" fill="#22d3ee" fontSize="11" fontWeight="bold" fontFamily="monospace" textAnchor="middle">LUNG CAPILLARIES</text>
            </g>

            {/* Heart in the center */}
            <g className="translate-y-5">
              {/* Outer pericardium background */}
              <rect x="110" y="100" width="180" height="110" rx="20" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <text x="200" y="93" fill="rgba(255,255,255,0.4)" fontSize="9" fontFamily="monospace" textAnchor="middle">THE HUMAN HEART</text>

              {/* Left Side (Oxygenated - Red color block) */}
              <g 
                className="cursor-pointer group"
                onClick={() => handleNodeClick("Left Atrium")}
                onMouseEnter={() => setHoveredNode("Left Atrium")}
                onMouseLeave={() => setHoveredNode(null)}
              >
                <rect x="205" y="110" width="70" height="40" rx="8" fill="rgba(239, 68, 68, 0.1)" stroke="#ef4444" strokeWidth="1.5" className="transition-all group-hover:fill-red-500/25" />
                <text x="240" y="134" fill="#fca5a5" fontSize="10" fontFamily="sans-serif" textAnchor="middle" fontWeight="bold">L. Atrium</text>
              </g>

              <g 
                className="cursor-pointer group"
                onClick={() => handleNodeClick("Left Ventricle")}
                onMouseEnter={() => setHoveredNode("Left Ventricle")}
                onMouseLeave={() => setHoveredNode(null)}
              >
                <rect x="205" y="160" width="70" height="40" rx="8" fill="rgba(220, 38, 38, 0.15)" stroke="#dc2626" strokeWidth="2.5" className="transition-all group-hover:fill-red-700/35" />
                <text x="240" y="184" fill="#ef4444" fontSize="10" fontFamily="sans-serif" textAnchor="middle" fontWeight="bold">L. Ventricle</text>
              </g>

              {/* Right Side (Deoxygenated - Blue color block) */}
              <g 
                className="cursor-pointer group"
                onClick={() => handleNodeClick("Right Atrium")}
                onMouseEnter={() => setHoveredNode("Right Atrium")}
                onMouseLeave={() => setHoveredNode(null)}
              >
                <rect x="125" y="110" width="70" height="40" rx="8" fill="rgba(59, 130, 246, 0.15)" stroke="#3b82f6" strokeWidth="1.5" className="transition-all group-hover:fill-blue-500/25" />
                <text x="160" y="134" fill="#93c5fd" fontSize="10" fontFamily="sans-serif" textAnchor="middle" fontWeight="bold">R. Atrium</text>
              </g>

              <g 
                className="cursor-pointer group"
                onClick={() => handleNodeClick("Right Ventricle")}
                onMouseEnter={() => setHoveredNode("Right Ventricle")}
                onMouseLeave={() => setHoveredNode(null)}
              >
                <rect x="125" y="160" width="70" height="40" rx="8" fill="rgba(29, 78, 216, 0.15)" stroke="#1d4ed8" strokeWidth="1.5" className="transition-all group-hover:fill-blue-700/35" />
                <text x="160" y="184" fill="#3b82f6" fontSize="10" fontFamily="sans-serif" textAnchor="middle" fontWeight="bold">R. Ventricle</text>
              </g>

              {/* Interventricular Septum axis */}
              <line x1="200" y1="110" x2="200" y2="200" stroke="rgba(255,255,255,0.15)" strokeDasharray="3 3" />
            </g>

            {/* Systemic Body Capillaries at the bottom */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Systemic Body")}
              onMouseEnter={() => setHoveredNode("Systemic Body")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <rect x="130" y="240" width="140" height="40" rx="10" fill="rgba(244, 63, 94, 0.08)" stroke="#f43f5e" strokeWidth="2" className="transition-all group-hover:fill-rose-500/25" />
              <text x="200" y="265" fill="#f43f5e" fontSize="11" fontWeight="bold" fontFamily="monospace" textAnchor="middle">BODY ORGANS</text>
            </g>

            {/* Animated oxygenated / deoxygenated connection tubules */}
            {/* Lungs to Left Atrium */}
            <path d="M 230 60 L 255 60 L 255 125 L 240 125" fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray={isPlaying ? "5 4" : "none"} className={isPlaying ? "animate-[dash_10s_linear_infinite]" : ""} />
            {/* Left Ventricle to Body */}
            <path d="M 240 195 L 285 195 L 285 260 L 235 260" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeDasharray={isPlaying ? "6 4" : "none"} className={isPlaying ? "animate-[dash_8s_linear_infinite]" : ""} />
            {/* Body to Right Atrium */}
            <path d="M 165 260 L 115 260 L 115 125 L 130 125" fill="none" stroke="#3b82f6" strokeWidth="2" strokeDasharray={isPlaying ? "5 4" : "none"} className={isPlaying ? "animate-[dash_10s_linear_infinite]" : ""} />
            {/* Right Ventricle to Lungs */}
            <path d="M 160 195 L 115 195 L 115 40 L 165 40" fill="none" stroke="#3b82f6" strokeWidth="2" strokeDasharray={isPlaying ? "5 4" : "none"} className={isPlaying ? "animate-[dash_12s_linear_infinite]" : ""} />
          </svg>
        )}

        {currentView === "diagram" && diagramType === "motor" && (
          <svg viewBox="0 0 400 300" className="w-full h-full">
            {/* Stator north/south electromagnetic horseshoe */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Stator")}
              onMouseEnter={() => setHoveredNode("Stator")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              {/* North magnet block left */}
              <path d="M 40 80 L 100 80 A 70 70 0 0 0 100 220 L 40 220 Z" fill="rgba(239, 68, 68, 0.15)" stroke="#ef4444" strokeWidth="2" className="transition-colors group-hover:fill-red-500/20" />
              <text x="65" y="155" fill="#fca5a5" fontSize="24" fontWeight="extrabold" fontFamily="sans-serif">N</text>
              <text x="70" y="240" fill="rgba(255,255,255,0.4)" fontSize="9" fontFamily="monospace">STATOR POLE</text>
            </g>

            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Stator")}
              onMouseEnter={() => setHoveredNode("Stator")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              {/* South magnet block right */}
              <path d="M 360 80 L 300 80 A 70 70 0 0 1 300 220 L 360 220 Z" fill="rgba(59, 130, 246, 0.15)" stroke="#3b82f6" strokeWidth="2" className="transition-colors group-hover:fill-blue-500/20" />
              <text x="325" y="155" fill="#93c5fd" fontSize="24" fontWeight="extrabold" fontFamily="sans-serif">S</text>
            </g>

            {/* Magnetic Flux Loops North to South */}
            <g
              onClick={() => handleNodeClick("Magnetic Flux")}
              onMouseEnter={() => setHoveredNode("Magnetic Flux")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <path d="M 100 110 L 300 110" fill="none" stroke="rgba(6, 182, 212, 0.5)" strokeWidth="1" strokeDasharray={isPlaying ? "4 4" : "none"} className={isPlaying ? "animate-[dash_6s_linear_infinite]" : ""} />
              <path d="M 100 150 L 300 150" fill="none" stroke="rgba(6, 182, 212, 0.8)" strokeWidth="1.5" strokeDasharray={isPlaying ? "4 4" : "none"} className={isPlaying ? "animate-[dash_4s_linear_infinite]" : ""} />
              <path d="M 100 190 L 300 190" fill="none" stroke="rgba(6, 182, 212, 0.5)" strokeWidth="1" strokeDasharray={isPlaying ? "4 4" : "none"} className={isPlaying ? "animate-[dash_6s_linear_infinite]" : ""} />
              <text x="200" y="65" fill="#22d3ee" fontSize="9" fontWeight="bold" fontFamily="monospace" textAnchor="middle">MAGNETIC FLUX MATRIX (B)</text>
            </g>

            {/* Rotating Rotor Armature Loop */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Rotor")}
              onMouseEnter={() => setHoveredNode("Rotor")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              {/* Central shaft circle */}
              <circle cx="200" cy="150" r="35" fill="rgba(255,255,255,0.05)" stroke="white" strokeWidth="1.5" />
              <circle cx="200" cy="150" r="10" fill="rgba(255,255,255,0.2)" stroke="white" strokeWidth="1" />
              
              {/* Copper coils rotating indicator */}
              <g className={`origin-[200px_150px] transition-transform ${isPlaying ? 'animate-[spin_4s_linear_infinite]' : ''}`}>
                <rect x="180" y="100" width="40" height="10" rx="3" fill="#f97316" stroke="#ea580c" />
                <rect x="180" y="190" width="40" height="10" rx="3" fill="#f97316" stroke="#ea580c" />
                <line x1="200" y1="110" x2="200" y2="190" stroke="#f97316" strokeWidth="2" strokeDasharray="3 3" />
                {/* Custom force arrows */}
                <path d="M 160 125 L 160 95 L 155 105 M 160 95 L 165 105" fill="none" stroke="yellow" strokeWidth="2" />
                <text x="145" y="110" fill="yellow" fontSize="8" fontFamily="monospace">FORCE</text>
              </g>
            </g>
          </svg>
        )}

        {currentView === "diagram" && diagramType === "water" && (
          <svg viewBox="0 0 400 300" className="w-full h-full">
            {/* Sky Background */}
            <rect x="0" y="0" width="400" height="300" fill="none" />

            {/* Sun top left */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Solar Rays")}
              onMouseEnter={() => setHoveredNode("Solar Rays")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <circle cx="50" cy="50" r="24" fill="rgba(251, 191, 36, 0.15)" className="transition-all" />
              <circle cx="50" cy="50" r="16" fill="rgb(251, 191, 36)" />
              {/* Sun rays */}
              <path d="M 50 15 L 50 5 M 50 85 L 50 95 M 15 50 L 5 50 M 85 50 L 95 50 M 25 25 L 15 15 M 75 75 L 85 85" stroke="#fbbf24" strokeWidth="2" />
              <text x="75" y="105" fill="#fcd34d" fontSize="9" fontWeight="bold" fontFamily="monospace">SOLAR HEAT</text>
            </g>

            {/* Ocean bottom left */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Evaporation")}
              onMouseEnter={() => setHoveredNode("Evaporation")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <rect x="10" y="220" width="160" height="70" rx="10" fill="rgba(37, 99, 235, 0.2)" stroke="#2563eb" strokeWidth="2" className="transition-colors group-hover:fill-blue-600/30" />
              <text x="90" y="245" fill="#60a5fa" fontSize="11" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">OCEAN RESERVOIR</text>
              
              {/* Evaporation lines rising */}
              <g className={`stroke-cyan-400 stroke-[1.5] ${isPlaying ? 'animate-[pulse_1.5s_infinite]' : ''}`}>
                <path d="M 50 200 Q 55 180 50 160" fill="none" />
                <path d="M 90 205 Q 95 185 90 165" fill="none" />
                <path d="M 130 200 Q 135 180 130 160" fill="none" />
              </g>
              <text x="90" y="150" fill="#22d3ee" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">EVAPORATION ↑</text>
            </g>

            {/* Clouds top right */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Condensation")}
              onMouseEnter={() => setHoveredNode("Condensation")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <path d="M 230 75 A 15 15 0 0 1 255 60 A 24 24 0 0 1 295 55 A 20 20 0 0 1 315 75 A 15 15 0 0 1 300 95 L 235 95 A 12 12 0 0 1 230 75 Z" fill="rgba(255,255,255,0.12)" stroke="white" strokeWidth="1.5" className="transition-all group-hover:fill-white/20" />
              <text x="270" y="80" fill="white" fontSize="9" fontWeight="bold" fontFamily="monospace" textAnchor="middle">CONDENSATION</text>
            </g>

            {/* Mountain on bottom right */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Precipitation")}
              onMouseEnter={() => setHoveredNode("Precipitation")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              {/* Precipitation rain arrows */}
              <g className={`stroke-cyan-300 stroke-1 stroke-dasharray [stroke-dasharray:4_4] ${isPlaying ? 'animate-[dash_4s_linear_infinite]' : ''}`}>
                <line x1="260" y1="105" x2="260" y2="180" />
                <line x1="280" y1="105" x2="280" y2="185" />
                <line x1="300" y1="105" x2="300" y2="180" />
              </g>
              
              <polygon points="210,240 300,140 390,240" fill="rgba(120, 113, 108, 0.3)" stroke="#78716c" strokeWidth="2" className="transition-colors group-hover:fill-stone-600/30" />
              <polygon points="275,168 300,140 325,168" fill="white" />
              <text x="300" y="235" fill="rgba(255,255,255,0.7)" fontSize="10" fontFamily="sans-serif" textAnchor="middle">LAND & PEAKS</text>
              <text x="300" y="125" fill="#67e8f9" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">PRECIPITATION ↓</text>
            </g>

            {/* Surface Runoff Stream */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Runoff")}
              onMouseEnter={() => setHoveredNode("Runoff")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <path d="M 285 200 Q 230 220 171 225" fill="none" stroke="#2563eb" strokeWidth="4" strokeDasharray={isPlaying ? "5 5" : "none"} className={isPlaying ? "animate-[dash_6s_linear_infinite]" : ""} />
              <text x="210" y="215" fill="#93c5fd" fontSize="8" fontWeight="bold" fontFamily="monospace">RUNOFF & INFILTRATION</text>
            </g>
          </svg>
        )}

        {currentView === "diagram" && diagramType === "solar" && (
          <svg viewBox="0 0 400 300" className="w-full h-full">
            {/* Stars background particles */}
            <circle cx="45" cy="80" r="1" fill="white" opacity="0.3" />
            <circle cx="120" cy="40" r="1.5" fill="cyan" opacity="0.5" />
            <circle cx="340" cy="90" r="1.2" fill="white" opacity="0.4" />
            <circle cx="280" cy="240" r="1" fill="white" opacity="0.3" />

            {/* Central Giant Warm Sun */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Sun")}
              onMouseEnter={() => setHoveredNode("Sun")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <circle cx="200" cy="150" r="30" fill="rgba(249, 115, 22, 0.15)" className="transition-all" />
              <circle cx="200" cy="150" r="22" fill="url(#sunGlow)" />
              <text x="200" y="153" fill="white" fontSize="10" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">SUN</text>
              <defs>
                <radialGradient id="sunGlow">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="60%" stopColor="#f97316" />
                  <stop offset="100%" stopColor="#ea580c" />
                </radialGradient>
              </defs>
            </g>

            {/* Dotted Planetary Ellipses */}
            <ellipse cx="200" cy="150" rx="60" ry="40" fill="none" stroke="rgba(255,255,255,0.12)" strokeDasharray="2 3" />
            <ellipse cx="200" cy="150" rx="100" ry="65" fill="none" stroke="rgba(255,255,255,0.12)" strokeDasharray="3 3" />
            <ellipse cx="200" cy="150" rx="145" ry="92" fill="none" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" />

            {/* Earth Orbital Node */}
            <g 
              className={`cursor-pointer group origin-[200px_150px] ${isPlaying ? 'animate-[spin_10s_linear_infinite]' : ''}`}
              onClick={() => handleNodeClick("Earth")}
              onMouseEnter={() => setHoveredNode("Earth")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              {/* Earth Sphere on orbit path */}
              <circle cx="100" cy="150" r="8" fill="#3b82f6" stroke="#2563eb" strokeWidth="1" className="transition-all" />
              <circle cx="95" cy="148" r="2.5" fill="#10b981" /> {/* continents */}
              <text x="100" y="137" fill="#60a5fa" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">EARTH</text>
            </g>

            {/* Mars Orbital Node */}
            <g 
              className={`cursor-pointer group origin-[200px_150px] ${isPlaying ? 'animate-[spin_18s_linear_infinite]' : ''}`}
              onClick={() => handleNodeClick("Mars")}
              onMouseEnter={() => setHoveredNode("Mars")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <circle cx="345" cy="150" r="7" fill="#ef4444" stroke="#b91c1c" strokeWidth="1" className="transition-all" />
              <text x="345" y="137" fill="#f87171" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">MARS</text>
            </g>

            {/* Mercury Orbital Node */}
            <g 
              className={`cursor-pointer group origin-[200px_150px] ${isPlaying ? 'animate-[spin_4s_linear_infinite]' : ''}`}
              onClick={() => handleNodeClick("Mercury")}
              onMouseEnter={() => setHoveredNode("Mercury")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <circle cx="140" cy="150" r="4.5" fill="#a8a29e" className="transition-all" />
              <text x="140" y="140" fill="#d6d3d1" fontSize="7" fontFamily="monospace" textAnchor="middle">MERCURY</text>
            </g>
          </svg>
        )}

        {currentView === "diagram" && diagramType === "computer" && (
          <svg viewBox="0 0 400 300" className="w-full h-full">
            {/* CPU Chip housing boundary */}
            <rect x="25" y="25" width="180" height="250" rx="15" fill="rgba(255,255,255,0.01)" stroke="rgba(255,255,255,0.1)" strokeDasharray="4 2" />
            <text x="115" y="42" fill="rgba(255,255,255,0.5)" fontSize="9" fontWeight="bold" fontFamily="monospace" textAnchor="middle">CENTRAL PROCESSING UNIT</text>

            {/* Control Unit */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Control Unit")}
              onMouseEnter={() => setHoveredNode("Control Unit")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <rect x="40" y="60" width="150" height="45" rx="8" fill="rgba(168, 85, 247, 0.12)" stroke="#a855f7" strokeWidth="1.5" className="transition-colors group-hover:fill-purple-500/20" />
              <text x="115" y="80" fill="#d8b4fe" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">CONTROL UNIT (CU)</text>
              <text x="115" y="93" fill="rgba(255,255,255,0.4)" fontSize="7" fontFamily="monospace" textAnchor="middle">Instruction Decoder</text>
            </g>

            {/* ALU */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("ALU")}
              onMouseEnter={() => setHoveredNode("ALU")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <rect x="40" y="125" width="150" height="45" rx="8" fill="rgba(236, 72, 153, 0.12)" stroke="#ec4899" strokeWidth="2" className="transition-colors group-hover:fill-pink-500/20" />
              <text x="115" y="146" fill="#fbcfe8" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">ARITHMETIC LOGIC (ALU)</text>
              <text x="115" y="159" fill="rgba(255,255,255,0.4)" fontSize="7" fontFamily="monospace" textAnchor="middle">Math Operations</text>
            </g>

            {/* CPU Registers */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Registers")}
              onMouseEnter={() => setHoveredNode("Registers")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <rect x="40" y="190" width="150" height="45" rx="8" fill="rgba(234, 179, 8, 0.1)" stroke="#eab308" strokeWidth="1.5" className="transition-colors group-hover:fill-yellow-500/20" />
              <text x="115" y="212" fill="#fef08a" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">REGISTERS (PC, AC)</text>
              <text x="115" y="225" fill="rgba(255,255,255,0.4)" fontSize="7" fontFamily="monospace" textAnchor="middle">Temporary Cache</text>
            </g>

            {/* RAM block on the right */}
            <g 
              className="cursor-pointer group"
              onClick={() => handleNodeClick("Main Memory")}
              onMouseEnter={() => setHoveredNode("Main Memory")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <rect x="255" y="90" width="115" height="110" rx="12" fill="rgba(16, 185, 129, 0.12)" stroke="#10b981" strokeWidth="2.5" className="transition-colors group-hover:fill-emerald-500/20" />
              <text x="312" y="115" fill="#a7f3d0" fontSize="11" fontWeight="bold" fontFamily="monospace" textAnchor="middle">MAIN MEMORY</text>
              <text x="312" y="130" fill="#a7f3d0" fontSize="12" fontWeight="bold" fontFamily="monospace" textAnchor="middle">RAM</text>
              
              {/* Inner volatile bits display */}
              <rect x="268" y="145" width="22" height="15" rx="3" fill="#047857" />
              <rect x="298" y="145" width="22" height="15" rx="3" fill="#047857" />
              <rect x="328" y="145" width="22" height="15" rx="3" fill="rgba(255,255,255,0.06)" stroke="white" strokeWidth="0.5" />
              <rect x="268" y="168" width="22" height="15" rx="3" fill="rgba(255,255,255,0.06)" stroke="white" strokeWidth="0.5" />
              <rect x="298" y="168" width="22" height="15" rx="3" fill="#047857" />
              <rect x="328" y="168" width="22" height="15" rx="3" fill="#047857" />
            </g>

            {/* Interconnecting BUS system with moving bits packets */}
            <g
              onClick={() => handleNodeClick("System Bus")}
              onMouseEnter={() => setHoveredNode("System Bus")}
              onMouseLeave={() => setHoveredNode(null)}
            >
              {/* Bus trace line */}
              <path d="M 190 148 L 255 148" fill="none" stroke="#22d3ee" strokeWidth="4" />
              <path d="M 190 82 L 230 82 L 230 148" fill="none" stroke="#22d3ee" strokeWidth="1.5" />
              
              {/* Pulsing bit packet */}
              <circle cx="225" cy="148" r="4.5" fill="#f43f5e" className={isPlaying ? 'animate-[ping_1.5s_infinite]' : ''} />
              <circle cx="225" cy="148" r="3.5" fill="white" />
              <text x="225" y="138" fill="#22d3ee" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">BUS</text>
            </g>
          </svg>
        )}

        {currentView === "diagram" && diagramType === "generic" && (activeSchematic && activeSchematic.hasSchematic) && (
          <svg viewBox="0 0 400 300" className="w-full h-full animate-[fadeIn_0.3s_ease-out]">
            {/* Background alignment grid */}
            <g opacity="0.03">
              <line x1="50" y1="0" x2="50" y2="300" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
              <line x1="200" y1="0" x2="200" y2="300" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
              <line x1="350" y1="0" x2="350" y2="300" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
              <line x1="0" y1="75" x2="400" y2="75" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
              <line x1="0" y1="225" x2="400" y2="225" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
            </g>

            {/* Background decorative circuits */}
            <g opacity="0.1" stroke="#38bdf8" strokeWidth="0.5" fill="none">
              <path d="M 10 10 H 390 V 290 H 10 Z" />
              <circle cx="20" cy="20" r="4" />
              <circle cx="380" cy="20" r="4" />
              <circle cx="380" cy="280" r="4" />
              <circle cx="20" cy="280" r="4" />
            </g>

            {/* Render dynamic connections / lines */}
            {activeSchematic.connections && activeSchematic.connections.map((conn, idx) => {
              const fromNode = activeSchematic.nodes.find(n => n.id === conn.from);
              const toNode = activeSchematic.nodes.find(n => n.id === conn.to);
              if (!fromNode || !toNode) return null;

              const isCurrentActive = isPlaying && (
                 (hoveredNode === fromNode.id || hoveredNode === toNode.id || hoveredNode === fromNode.label || hoveredNode === toNode.label) ||
                 (selectedNode === fromNode.id || selectedNode === toNode.id || selectedNode === fromNode.label || selectedNode === toNode.label)
              );

              // Standard color theme bindings (Orange outline / shadow matches the theme requested)
              const strokeCol = isCurrentActive 
                ? (themeMode === "light" ? "#ea580c" : "#f97316") 
                : (themeMode === "light" ? "#94a3b8" : "rgba(255, 255, 255, 0.18)");

              return (
                <g key={`conn-${idx}`}>
                  <line
                    x1={fromNode.x}
                    y1={fromNode.y}
                    x2={toNode.x}
                    y2={toNode.y}
                    stroke={strokeCol}
                    strokeWidth={isCurrentActive ? "3" : "1.5"}
                    strokeDasharray={isCurrentActive ? "6 3" : "4 4"}
                    className={isPlaying && isCurrentActive ? "animate-dash" : ""}
                  />
                  {conn.label && (
                    <g transform={`translate(${(fromNode.x + toNode.x) / 2}, ${(fromNode.y + toNode.y) / 2})`}>
                      <foreignObject
                        x="-40"
                        y="-8"
                        width="80"
                        height="16"
                        style={{ pointerEvents: "none" }}
                      >
                        <div style={{
                          width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
                          backgroundColor: themeMode === "light" ? "#f8fafc" : "#09090b",
                          border: `0.5px solid ${themeMode === "light" ? "#cbd5e1" : "rgba(255,255,255,0.1)"}`,
                          borderRadius: "4px",
                          fontSize: "5.5px", fontFamily: "monospace", textAlign: "center",
                          color: themeMode === "light" ? "#475569" : "#a1a1aa", lineHeight: "1", wordBreak: "break-word", overflow: "hidden"
                        }}>
                          {conn.label}
                        </div>
                      </foreignObject>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Render dynamic nodes */}
            {activeSchematic.nodes && activeSchematic.nodes.map((node) => {
              const isSelected = selectedNode === node.id || selectedNode === node.label;
              const isHovered = hoveredNode === node.id || hoveredNode === node.label;
              const isActive = isSelected || isHovered;

              const strokeColor = isActive 
                ? (themeMode === "light" ? "#ea580c" : "#f97316") 
                : (themeMode === "light" ? "#f97316" : "#e4e4e7");

              const fillColor = isActive 
                ? (themeMode === "light" ? "rgba(253, 186, 116, 0.25)" : "rgba(249, 115, 22, 0.22)") 
                : (themeMode === "light" ? "rgba(255, 255, 255, 0.9)" : "rgba(39, 39, 42, 0.85)");

              return (
                <g
                  key={node.id}
                  className="cursor-pointer"
                  onClick={() => handleNodeClick(node.id)}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  {node.shape === "circle" && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="32"
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={isActive ? "2.5" : "1.5"}
                      style={isActive ? { filter: "drop-shadow(0 0 6px rgba(249,115,22,0.6))" } : {}}
                    />
                  )}
                  {node.shape === "ellipse" && (
                    <ellipse
                      cx={node.x}
                      cy={node.y}
                      rx="48"
                      ry="28"
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={isActive ? "2.5" : "1.5"}
                      style={isActive ? { filter: "drop-shadow(0 0 6px rgba(249,115,22,0.6))" } : {}}
                    />
                  )}
                  {node.shape === "rhombus" && (
                    <polygon
                      points={`${node.x},${node.y - 32} ${node.x + 48},${node.y} ${node.x},${node.y + 32} ${node.x - 48},${node.y}`}
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={isActive ? "2.5" : "1.5"}
                      style={isActive ? { filter: "drop-shadow(0 0 6px rgba(249,115,22,0.6))" } : {}}
                    />
                  )}
                  {/* Default to Rect */}
                  {(node.shape === "rect" || !["circle", "ellipse", "rhombus"].includes(node.shape)) && (
                    <rect
                      x={node.x - 55}
                      y={node.y - 20}
                      width="110"
                      height="40"
                      rx="12"
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={isActive ? "2.5" : "1.5"}
                      style={isActive ? { filter: "drop-shadow(0 0 6px rgba(249,115,22,0.6))" } : {}}
                    />
                  )}

                  {/* Auto-wrapping text container */}
                  <foreignObject
                    x={node.x - (node.shape === "circle" ? 30 : node.shape === "ellipse" ? 44 : node.shape === "rhombus" ? 34 : 50)}
                    y={node.y - (node.shape === "circle" ? 30 : node.shape === "ellipse" ? 22 : node.shape === "rhombus" ? 22 : 18)}
                    width={node.shape === "circle" ? 60 : node.shape === "ellipse" ? 88 : node.shape === "rhombus" ? 68 : 100}
                    height={node.shape === "circle" ? 60 : node.shape === "ellipse" ? 44 : node.shape === "rhombus" ? 44 : 36}
                    style={{ pointerEvents: "none" }}
                  >
                    <div style={{
                      width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "8px", fontWeight: "bold", fontFamily: "sans-serif", textAlign: "center",
                      color: themeMode === "light" ? "#18181b" : "#f4f4f5", lineHeight: "1.1", wordBreak: "break-word", overflow: "hidden",
                      padding: "2px"
                    }}>
                      {node.label}
                    </div>
                  </foreignObject>
                </g>
              );
            })}
          </svg>
        )}

        {currentView === "flowchart" && (
          <svg viewBox="0 0 400 300" className="w-full h-full">
            {/* Defs containing markers and dynamic glow filters */}
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="rgba(255, 255, 255, 0.25)" />
              </marker>
              <marker id="arrow-active" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#22d3ee" />
              </marker>
            </defs>

            {/* Background alignment grid */}
            <g opacity="0.03">
              <line x1="50" y1="0" x2="50" y2="300" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
              <line x1="200" y1="0" x2="200" y2="300" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
              <line x1="350" y1="0" x2="350" y2="300" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
              <line x1="0" y1="75" x2="400" y2="75" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
              <line x1="0" y1="225" x2="400" y2="225" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
            </g>

            {/* SVG Connector Conduit Paths */}
            {renderConnectorPaths()}

            {/* Chronological Flow Node Cards */}
            {flowchart && flowchart.map((step, idx) => {
              const { x, y } = getCoordinates(idx, flowchart.length);
              const isActive = idx === activeStep;
              const isSelected = selectedNode === `Step ${idx + 1}`;
              const isHovered = hoveredNode === `Step ${idx + 1}`;

              // Card width and height matching our coordinate mappings
              const cardW = 115;
              const cardH = 66;
              const halfW = cardW / 2;
              const halfH = cardH / 2;

              return (
                <g
                  key={idx}
                  className="cursor-pointer"
                  onClick={() => {
                    setActiveStep(idx);
                    setIsPlaying(false);
                    setSelectedNode(`Step ${idx + 1}`);
                  }}
                  onMouseEnter={() => setHoveredNode(`Step ${idx + 1}`)}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  {/* Underlay glow shadow representation for active node */}
                  {isActive && (
                    <rect
                      x={x - halfW - 2}
                      y={y - halfH - 2}
                      width={cardW + 4}
                      height={cardH + 4}
                      rx="14"
                      fill="none"
                      stroke="rgba(34, 211, 238, 0.4)"
                      strokeWidth="3.5"
                      className="animate-pulse"
                    />
                  )}

                  {/* HTML layout using foreignObject inside SVG */}
                  <foreignObject
                    x={x - halfW}
                    y={y - halfH}
                    width={cardW}
                    height={cardH}
                    className="overflow-visible"
                  >
                    <div className={`w-full h-full p-2 rounded-xl border flex flex-col justify-between text-left transition-all duration-300 ${
                      isActive
                        ? (themeMode === "light" ? 'bg-orange-50 border-orange-500 shadow-md text-orange-950 scale-[1.04]' : 'bg-[#0f172a] border-cyan-400 shadow-lg text-white scale-[1.04]')
                        : isSelected
                          ? (themeMode === "light" ? 'bg-amber-50 border-amber-500 text-amber-950 scale-[1.02]' : 'bg-[#0f172a] border-yellow-400 text-white scale-[1.02]')
                          : isHovered
                            ? (themeMode === "light" ? 'bg-slate-100 border-slate-300 text-slate-800 scale-[1.02]' : 'bg-neutral-900 border-white/30 text-white scale-[1.02]')
                            : (themeMode === "light" ? 'bg-slate-50 border-slate-200 text-slate-705 text-slate-700 shadow-sm' : 'bg-[#18181b]/95 border-white/10 text-white/80')
                    }`}>
                      {/* Top bar header */}
                      <div className="flex items-center justify-between w-full h-3">
                        <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                          isActive
                            ? (themeMode === "light" ? "bg-orange-500 text-white font-bold" : "bg-cyan-400 text-neutral-950")
                            : isSelected
                              ? "bg-amber-400 text-slate-900"
                              : (themeMode === "light" ? "bg-slate-200 text-slate-600" : "bg-white/10 text-white/50")
                        }`}>
                          S{idx + 1}
                        </span>
                        {isActive && (
                          <span className="flex h-1.5 w-1.5 relative">
                            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${themeMode === "light" ? "bg-orange-500" : "bg-cyan-400"}`}></span>
                            <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${themeMode === "light" ? "bg-orange-500" : "bg-cyan-400"}`}></span>
                          </span>
                        )}
                      </div>

                      {/* Wrapped step text */}
                      <p className="text-[7.5px] leading-tight font-sans font-medium line-clamp-3 select-text antialiased">
                        {step}
                      </p>
                    </div>
                  </foreignObject>
                </g>
              );
            })}
          </svg>
        )}

        {/* Floating tooltip bar when hovered or selected */}
        <div className="absolute top-3 right-3 bg-black/80 backdrop-blur-md border border-white/10 rounded-full px-3 py-1 flex items-center space-x-1.5 shadow-lg select-none">
          <Sparkles className={`w-3 h-3 ${themeMode === "light" ? "text-orange-500" : "text-cyan-400"}`} />
          <span className="text-[9px] font-mono font-semibold tracking-wider text-white uppercase">
            Click nodes to inspect details
          </span>
        </div>
      </div>

      {/* Detail description banner panel for interactive node lookup */}
      {(hoveredNode || selectedNode) ? (
        <div id="diagram-details-overlay" className={`p-4 rounded-2xl border text-xs animate-[fadeIn_0.2s_ease-out] relative ${
          themeMode === "light"
            ? "bg-orange-50 border-orange-200 text-orange-950 shadow-sm"
            : "bg-cyan-950/20 border-cyan-500/20 text-white animate-pulse"
        }`}>
          <div className={`flex items-center space-x-2 font-bold mb-1.5 font-mono text-[10px] uppercase tracking-widest ${
            themeMode === "light" ? "text-orange-600" : "text-cyan-400"
          }`}>
            <Info className="w-3.5 h-3.5 flex-shrink-0 animate-bounce" />
            <span>Inspection Segment: {displayName}</span>
          </div>
          <div className={`leading-relaxed font-sans select-text ${
            themeMode === "light" ? "text-slate-800" : "text-white/90"
          }`}>
            {dynamicNodeInfo[hoveredNode || selectedNode || ""] || `Core procedural phase relating to the: ${diagramDescription}.`}
          </div>
        </div>
      ) : (
        <div className={`p-4 rounded-2xl border text-[11px] leading-normal flex items-start space-x-2.5 ${
          themeMode === "light"
            ? "bg-slate-50 border-slate-205 border-slate-200 text-slate-600"
            : "bg-neutral-900/40 border-white/5 text-white/55"
        }`}>
          <HelpCircle className={`w-4 h-4 flex-shrink-0 mt-0.5 ${themeMode === "light" ? "text-slate-400" : "text-white/30"}`} />
          <p className="font-sans leading-relaxed select-text">
            {diagramDescription || "Reviewing custom parsed physical textbook diagram depicting structural mechanisms and processes."}
          </p>
        </div>
      )}
      </div>
    </div>
  );
}
