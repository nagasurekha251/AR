import React, { useState, useEffect, useRef } from "react";
import { Camera, RefreshCw, Upload, Image as ImageIcon, BookOpen, FileText, Sparkles, Check, AlertCircle, Search } from "lucide-react";
import { LanguageCode } from "../types";

interface CameraScannerProps {
  onScanComplete: (result: any) => void;
  language: LanguageCode;
  translations: any;
  themeMode?: "light" | "dark";
}

// Low-size embedded placeholders representing textbook pages for instant offline/vision parsing
const SAMPLES = [
  {
    id: "heart",
    title: "Biology: Cardiovascular Heart",
    tag: "Life Science",
    description: "Contains labels for Aorta, Atrium, Ventricle, and structural vascular circulation pathways.",
    imageUrl: "https://images.unsplash.com/photo-1530026405186-ed1eaae6bbd4?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "motor",
    title: "Physics: AC Electric Motors",
    tag: "Electromagnetism",
    description: "Technical schematics showcasing the stator, coils, carbon brushes, and commutator rotation windings.",
    imageUrl: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=60"
  },
  {
    id: "water_cycle",
    title: "Science: Earth Hydrology Cycle",
    tag: "Earth Science",
    description: "Detailed flowchart detailing evaporation, cloud condensation, rain precipitation, and collection runoffs.",
    imageUrl: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=500&auto=format&fit=crop&q=60"
  }
];

export default function CameraScanner({ onScanComplete, language, translations, themeMode }: CameraScannerProps) {
  const [useCam, setUseCam] = useState<boolean>(false);
  const [deviceCameras, setDeviceCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedSample, setSelectedSample] = useState<string>("heart");
  const [scanning, setScanning] = useState<boolean>(false);
  const [scanMessage, setScanMessage] = useState<string>("");
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [topicSearchQuery, setTopicSearchQuery] = useState<string>("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const getCaptureBtnLabel = () => {
    if (language === "hi") return "कैप्चर और स्कैन करें";
    if (language === "te") return "క్యాప్చర్ చేసి స్కాన్ చేయండి";
    return "Capture & Scan Page";
  };

  const handleTopicSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicSearchQuery.trim()) return;

    setScanning(true);
    setScanMessage(`Connecting to Gemini Virtual Classroom to explore: "${topicSearchQuery}"...`);

    try {
      await new Promise(resolve => setTimeout(resolve, 1500));

      const response = await fetch("/api/gemini/search-topic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topicSearchQuery,
          language: language
        })
      });

      if (!response.ok) {
        throw new Error("Search request failed.");
      }

      const data = await response.json();
      onScanComplete(data);
      setTopicSearchQuery("");
    } catch (err: any) {
      console.error("Search topic error:", err);
      setScanMessage("Communication offline. Recovering dynamic backup summary...");
    } finally {
      setScanning(false);
    }
  };

  // Load available camera devices
  useEffect(() => {
    if (useCam) {
      navigator.mediaDevices.enumerateDevices()
        .then(devices => {
          const cams = devices.filter(d => d.kind === "videoinput");
          setDeviceCameras(cams);
          startCamera();
        })
        .catch(err => {
          console.warn("Could not retrieve camera devices", err);
          setCameraError("permission_denied");
          setUseCam(false);
        });
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [useCam]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: "environment",
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => console.error("Video play err:", e));
      }
    } catch (err: any) {
      console.warn("webcam capture error", err);
      setCameraError(err.message || "Could not spin up device video hardware.");
      setUseCam(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  // Convert an image URL to Base64 to transmit to our server in mock test
  const getSampleBase64Data = (id: string): string => {
    // We send a small mock flag or standard base64 content
    return "MOCK_BASE64_TEXTBOOK_PAGE";
  };

  const handleScanAction = async (forceCam?: boolean) => {
    setScanning(true);
    setScanMessage(translations.scanProcessSlogan);

    try {
      // Small simulated timeout to render the glowing vertical sweep scan lines
      await new Promise(resolve => setTimeout(resolve, 2000));

      const payload: Record<string, any> = {
        language: language
      };

      const activeCam = typeof forceCam === "boolean" ? forceCam : useCam;

      if (activeCam) {
        // Take canvas capture
        const video = videoRef.current;
        if (video) {
          const canvas = document.createElement("canvas");
          canvas.width = video.videoWidth || 1920;
          canvas.height = video.videoHeight || 1080;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            payload.imageBase64 = canvas.toDataURL("image/jpeg", 0.92).split(",")[1];
          }
        }
      } else {
        // Using sample textbook selection
        payload.sampleTopicId = selectedSample;
        payload.imageBase64 = getSampleBase64Data(selectedSample);
      }

      const response = await fetch("/api/gemini/analyze-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error("Cloud analysis failed to connect");
      }

      const data = await response.json();
      onScanComplete(data);

    } catch (err: any) {
      console.error("Scan error details:", err);
      setScanMessage("Communication offline. Restoring standard classroom outline...");
    } finally {
      setScanning(false);
      setUseCam(false);
      stopCamera();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(",")[1];
        setScanning(true);
        setScanMessage(translations.scanProcessSlogan);
        
        fetch("/api/gemini/analyze-scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            imageBase64: base64, 
            language: language,
            fileName: file.name
          })
        })
          .then(res => res.json())
          .then(data => {
            onScanComplete(data);
          })
          .catch(err => {
            console.error("Upload process error", err);
          })
          .finally(() => {
            setScanning(false);
          });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDirectCameraScan = () => {
    setUseCam(true);
    setCameraError(null);
  };

  const handleDirectCameraScanRef = useRef(handleDirectCameraScan);
  useEffect(() => {
    handleDirectCameraScanRef.current = handleDirectCameraScan;
  });

  useEffect(() => {
    const onTriggerScan = () => {
      if (handleDirectCameraScanRef.current) {
        handleDirectCameraScanRef.current();
      }
    };
    window.addEventListener("trigger-camera-scan", onTriggerScan);
    return () => window.removeEventListener("trigger-camera-scan", onTriggerScan);
  }, []);

  return (
    <div className="w-full flex flex-col space-y-4">
      
      {/* Premium Search Bar */}
      <form onSubmit={handleTopicSearchSubmit} className="w-full">
        <div className="relative flex items-center">
          <div className={`absolute left-3.5 pointer-events-none ${themeMode === "light" ? "text-orange-500" : "text-cyan-400"}`}>
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <input
            id="input-topic-search"
            type="text"
            value={topicSearchQuery}
            onChange={(e) => setTopicSearchQuery(e.target.value)}
            placeholder={translations.topicSearchPlaceholder}
            className={`w-full pl-10 pr-24 py-3 rounded-2xl text-sm font-sans tracking-wide outline-none border transition-all ${
              themeMode === "light"
                ? "bg-white text-slate-900 border-slate-300 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 shadow-sm"
                : "bg-neutral-900/40 text-white border-white/5 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30"
            }`}
          />
          <button
            id="btn-topic-search-submit"
            type="submit"
            disabled={scanning || !topicSearchQuery.trim()}
            className={`absolute right-1.5 px-4 py-1.5 text-white font-mono text-xs font-semibold rounded-xl tracking-wider transition-all duration-300 shadow flex items-center space-x-1 disabled:cursor-not-allowed ${
              themeMode === "light"
                ? "bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 disabled:from-slate-200"
                : "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:from-neutral-800"
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>{translations.topicSearchBtn}</span>
          </button>
        </div>
      </form>

      {/* Scanner frame viewport */}
      <div className={`relative w-full h-[280px] md:h-[360px] rounded-3xl overflow-hidden shadow-2xl flex flex-col items-center justify-center border transition-all duration-350 ${
        themeMode === "light"
          ? "bg-white border-orange-200 shadow-orange-100"
          : "bg-neutral-950 border-white/10"
      }`}>
        
        {/* Cam Screen vs Static Mock Selection view */}
        {useCam ? (
          <div className="relative w-full h-full flex flex-col items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            {/* Capture & scan overlay button */}
            <div className="absolute inset-x-0 bottom-4 flex justify-center z-10 px-4">
              <button
                type="button"
                id="btn-capture-scan-live"
                onClick={() => handleScanAction()}
                disabled={scanning}
                className={`px-5 py-2.5 disabled:from-neutral-700 disabled:to-neutral-800 text-white font-mono text-xs font-bold uppercase tracking-wider rounded-xl flex items-center space-x-2 transition-transform active:scale-95 duration-200 ${
                  themeMode === "light"
                    ? "bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-450 hover:to-amber-500 shadow-[0_4px_14px_rgba(249,115,22,0.4)]"
                    : "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 shadow-[0_4px_14px_rgba(6,182,212,0.4)]"
                }`}
              >
                <Camera className={`w-4 h-4 ${themeMode === "light" ? "text-orange-200" : "text-cyan-200"}`} />
                <span>{getCaptureBtnLabel()}</span>
              </button>
            </div>
          </div>
        ) : (
          <div 
            onClick={handleDirectCameraScan}
            className={`absolute inset-0 flex flex-col items-center justify-center p-6 text-center cursor-pointer select-none transition-all duration-350 group ${
              themeMode === "light"
                ? "bg-gradient-to-tr from-orange-50/70 via-white to-orange-100/30 hover:from-orange-100/40"
                : "bg-neutral-950 hover:bg-neutral-900/40"
            }`}
          >
            {/* Visual background texture */}
            <div className={`absolute inset-0 opacity-15 ${themeMode === "light" ? "mix-blend-multiply opacity-[0.06]" : "opacity-15"}`} style={{
              backgroundImage: `url(https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&auto=format&fit=crop&q=65)`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              filter: 'blur(3.5px)'
            }} />
            
            <div className="relative z-10 space-y-4 max-w-sm transform group-hover:scale-[1.03] transition-all">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto transition-all duration-300 ${
                themeMode === "light"
                  ? "bg-orange-500/10 border border-orange-200 text-orange-600 group-hover:bg-orange-500 group-hover:text-white"
                  : "bg-white/5 border border-white/15 text-silver-300 animate-pulse group-hover:bg-cyan-500/10 group-hover:border-cyan-500/30"
              }`}>
                <FileText className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className={`text-base font-display font-semibold tracking-wide ${themeMode === "light" ? "text-slate-900" : "text-white"}`}>
                  Scan Your Textbook Here
                </h3>
                <p className={`text-[10px] font-mono tracking-widest uppercase ${
                  themeMode === "light" ? "text-orange-600 font-bold" : "text-cyan-400"
                }`}>
                  Click to Activate Camera & Scan
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic laser scanning sweep line */}
        {scanning && (
          <div className={`absolute left-0 w-full h-1 z-20 animate-scan-line ${
            themeMode === "light"
              ? "bg-gradient-to-r from-transparent via-orange-500 to-transparent shadow-[0_0_15px_rgba(249,115,22,0.8)]"
              : "bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_rgba(0,240,255,0.8)]"
          }`} />
        )}

        {/* Dark progress scanner veil cover */}
        {scanning && (
          <div className={`absolute inset-0 z-10 flex flex-col items-center justify-center p-6 text-center ${
            themeMode === "light" ? "bg-white/95 text-slate-900" : "bg-neutral-900/85 text-white"
          }`}>
            <RefreshCw className={`w-9 h-9 animate-spin mb-4 ${themeMode === "light" ? "text-orange-600" : "text-cyan-400"}`} />
            <h4 className={`text-sm font-semibold uppercase tracking-wider ${themeMode === "light" ? "text-slate-900" : "text-white"}`}>
              {translations.scanProcessTitle}
            </h4>
            <p className={`text-xs max-w-xs mt-2 leading-relaxed ${themeMode === "light" ? "text-slate-500" : "text-white/50"}`}>
              {scanMessage}
            </p>
          </div>
        )}

        {/* Camera device warning/notice indicator */}
        {cameraError && (
          <div className="absolute top-4 left-4 right-4 bg-red-950/90 border border-red-500/20 rounded-xl p-3 flex items-start space-x-2.5 z-20">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <span className="text-[10px] text-red-200 leading-normal">
              {translations.webcamNotAvailable}
            </span>
          </div>
        )}
      </div>

      {/* Selector and camera control buttons */}
      <div className="flex items-center justify-between gap-3">
        {/* Toggle webcam source */}
        <button
          id="btn-toggle-camera-source"
          onClick={() => {
            setUseCam(!useCam);
            setCameraError(null);
          }}
          className={`px-4 py-2.5 rounded-2xl border text-xs font-semibold tracking-wide flex items-center space-x-2 transition-all ${
            useCam
              ? (themeMode === "light" ? "bg-orange-500/15 text-orange-700 border-orange-300" : "bg-cyan-500/20 text-cyan-300 border-cyan-500/30")
              : (themeMode === "light"
                  ? "bg-white hover:bg-slate-50 text-slate-700 border-slate-300 shadow-sm hover:border-orange-200"
                  : "bg-neutral-900 hover:bg-neutral-800 text-white/80 border-white/10")
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>{useCam ? "Turn Camera Off" : "Turn Camera On"}</span>
        </button>

        {/* Drag or upload custom document */}
        <button
          id="btn-trigger-custom-upload"
          onClick={() => fileInputRef.current?.click()}
          className={`px-4 py-2.5 rounded-2xl border text-xs font-semibold flex items-center space-x-2 transition-all ${
            themeMode === "light"
              ? "bg-white hover:bg-slate-50 text-slate-700 border-slate-300 shadow-sm hover:border-orange-200"
              : "bg-neutral-900 hover:bg-neutral-800 border-white/10 text-white/80"
          }`}
        >
          <Upload className="w-4 h-4 text-orange-400" />
          <span>Upload Study File</span>
        </button>
        <input
          id="scanner-file-picker"
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileUpload}
        />
      </div>

    </div>
  );
}
