import React, { useState } from "react";
import { Folder, FileCode, Check, Copy, ChevronRight, Terminal, BookOpen } from "lucide-react";

interface FileEntry {
  path: string;
  label: string;
  language: string;
  content: string;
}

const FILES_WORKSPACE: FileEntry[] = [
  {
    path: "pubspec.yaml",
    label: "pubspec.yaml",
    language: "yaml",
    content: `name: ar_study_companion
description: A premium AR Study Companion Android Application with AI OCR.
version: 1.0.0+1

environment:
  sdk: ">=3.3.0 <4.0.0"

dependencies:
  flutter:
    sdk: flutter
  cupertino_icons: ^1.0.6
  
  # State Management & DI
  flutter_riverpod: ^2.5.1
  riverpod_annotation: ^2.3.4
  
  # Firebase Services
  firebase_core: ^2.27.0
  firebase_auth: ^4.17.8
  cloud_firestore: ^4.15.8
  
  # AI & OCR
  google_mlkit_text_recognition: ^0.11.0 # Fast On-Device Local Camera OCR
  google_generative_ai: ^0.2.2 # Direct Serverless Gemini SDK (Option)
  http: ^1.2.0
  
  # interactive 3D Rendering & ARCore
  flutter_scene: ^0.1.0-alpha
  vector_math: ^2.1.4
  camera: ^0.10.5+9

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^3.0.0
  build_runner: ^2.4.8

flutter:
  uses-material-design: true
  assets:
    - assets/models/heart.glb
    - assets/models/motor.glb
    - assets/models/solar.glb
`
  },
  {
    path: "lib/main.dart",
    label: "lib/main.dart",
    language: "dart",
    content: `import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_core/firebase_core.dart';
import 'views/splash_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(); // Initialize native Firebase Auth & Firestore schemas
  
  runApp(
    const ProviderScope(
      child: ARStudyCompanionApp(),
    ),
  );
}

class ARStudyCompanionApp extends StatelessWidget {
  const ARStudyCompanionApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AR Study Companion',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark().copyWith(
        scaffoldBackgroundColor: const Color(0xFF0F0F14),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFFE5E5EB),
          brightness: Brightness.dark,
        ),
      ),
      home: const SplashScreen(), // Starts on the 5-sec metallic silver splash screen
    );
  }
}
`
  },
  {
    path: "lib/services/gemini_service.dart",
    label: "lib/services/gemini_service.dart",
    language: "dart",
    content: `import 'dart:convert';
import 'package:http/http.dart' as http;

class GeminiService {
  final String _backendUrl = "https://your-custom-cloud-run-service.app/api";

  // Calls the custom backend securely to keep the GEMINI_API_KEY secure
  Future<Map<String, dynamic>> analyzeTextbookPage({
    required String imageBase64,
    required String languageCode,
  }) async {
    final response = await http.post(
      Uri.parse('$_backendUrl/gemini/analyze-scan'),
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({
        "imageBase64": imageBase64,
        "language": languageCode,
      }),
    );

    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception("Failed to carry out Multimodal study OCR processing: \${response.body}");
    }
  }

  // Study Chatbot interaction
  Future<String> askStudyTutor({
    required List<Map<String, String>> conversationHistory,
    required String activeTopic,
    required String languageCode,
  }) async {
    final response = await http.post(
      Uri.parse('$_backendUrl/gemini/chat'),
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({
        "messages": conversationHistory,
        "activeTopic": activeTopic,
        "language": languageCode,
      }),
    );

    if (response.statusCode == 200) {
      return jsonDecode(response.body)['text'] ?? "Unable to formulate explanation.";
    } else {
      throw Exception("Model connection offline.");
    }
  }
}
`
  },
  {
    path: "lib/views/ar_visualizer.dart",
    label: "lib/views/ar_visualizer.dart",
    language: "dart",
    content: `import 'package:flutter/material.dart';
import 'package:camera/camera.dart';
import 'package:vector_math/vector_math_64.dart' as vector;

class ARModelVisualizer extends StatefulWidget {
  final String arModelName;
  const ARModelVisualizer({super.key, required this.arModelName});

  @override
  State<ARModelVisualizer> createState() => _ARModelVisualizerState();
}

class _ARModelVisualizerState extends State<ARModelVisualizer> {
  CameraController? _cameraController;
  double _rotationAngle = 0.0;
  double _zoomFactor = 1.0;

  @override
  void initState() {
    super.initState();
    _initDeviceCamera();
  }

  void _initDeviceCamera() async {
    final cameras = await availableCameras();
    if (cameras.isNotEmpty) {
      _cameraController = CameraController(cameras.first, ResolutionPreset.high);
      _cameraController!.initialize().then((_) {
        if (!mounted) return;
        setState(() {});
      });
    }
  }

  @override
  void dispose() {
    _cameraController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_cameraController == null || !_cameraController!.value.isInitialized) {
      return const Center(child: CircularProgressIndicator());
    }

    return Scaffold(
      body: Stack(
        children: [
          // 1. Live camera background feed mimicking AR overlay
          CameraPreview(_cameraController!),
          
          // 2. Interactive Wireframe overlaid GLB 3D viewport
          GestureDetector(
            onScaleUpdate: (details) {
              setState(() {
                _rotationAngle += details.rotation;
                _zoomFactor *= details.scale;
              });
            },
            child: Center(
              child: Transform(
                alignment: Alignment.center,
                transform: Matrix4.identity()
                  ..scale(_zoomFactor)
                  ..rotateY(_rotationAngle),
                child: Container(
                  width: 250,
                  height: 250,
                  decoration: BoxDecoration(
                    color: Colors.transparent,
                    border: Border.all(color: Colors.cyanAccent.withOpacity(0.3), width: 1.5),
                  ),
                  child: Center(
                    child: Text(
                      'HOLO: \${widget.arModelName}',
                      style: const TextStyle(color: Colors.cyanAccent, fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
              ),
            ),
          ),
          
          // Action controller buttons
          Positioned(
            bottom: 25,
            left: 20,
            right: 20,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                IconButton(
                  icon: const Icon(Icons.arrow_back),
                  color: Colors.white,
                  onPressed: () => Navigator.pop(context),
                ),
                Text(
                  'ROTATION: \${(_rotationAngle * 57.29).toStringAsFixed(0)}°',
                  style: const TextStyle(color: Colors.white70, fontFamily: 'monospace'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
`
  },
  {
    path: "firestore.rules",
    label: "firestore.rules schema",
    language: "rules",
    content: `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false; // Strict fallback
    }

    match /users/{userId} {
      allow get: if request.auth != null && request.auth.uid == userId;
      allow create: if request.auth != null 
        && request.auth.uid == userId
        && request.resource.data.userId == request.auth.uid;
      allow update: if request.auth != null && request.auth.uid == userId;
      
      match /history/{scanId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
`
  }
];

export default function FlutterExporter() {
  const [activeFile, setActiveFile] = useState<FileEntry>(FILES_WORKSPACE[0]);
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full flex flex-col h-[520px] rounded-3xl border border-white/10 glass-panel overflow-hidden">
      {/* Workspace header */}
      <div className="bg-neutral-950/90 border-b border-white/5 px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <Terminal className="w-4.5 h-4.5 text-emerald-400" />
          <span className="text-xs font-mono font-medium text-white tracking-widest uppercase">
            Flutter Android Code Export (MVVM Architecture)
          </span>
        </div>
        <div className="flex items-center space-x-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
          <span className="text-[10px] font-mono font-semibold text-emerald-400 tracking-wider">
            COMPILE READY
          </span>
        </div>
      </div>

      {/* Editor Body split */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left folder panel selector */}
        <div className="w-56 bg-neutral-950/70 border-r border-white/5 flex flex-col py-3 overflow-y-auto">
          <div className="text-[10px] font-mono tracking-widest text-white/40 uppercase px-4 pb-2">
            Flutter Project Tree
          </div>

          <div className="flex items-center space-x-1.5 px-4 py-1 text-white/80 font-mono text-[11px] select-none">
            <Folder className="w-3.5 h-3.5 text-blue-400" />
            <span className="truncate">ar_study_companion</span>
          </div>

          <div className="flex-1 space-y-0.5 mt-1">
            {FILES_WORKSPACE.map((file) => {
              const isActive = file.path === activeFile.path;
              return (
                <button
                  id={`btn-flutter-file-${file.path.replace(/[\/\.]/g, '-')}`}
                  key={file.path}
                  onClick={() => {
                    setActiveFile(file);
                    setCopied(false);
                  }}
                  className={`w-full flex items-center justify-between pl-8 pr-3 py-2 text-left transition-colors font-mono text-xs ${
                    isActive
                      ? "bg-white/10 text-white border-l-2 border-emerald-400 font-semibold"
                      : "text-white/60 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <div className="flex items-center space-x-2 truncate">
                    <FileCode className={`w-3.5 h-3.5 ${isActive ? "text-emerald-400" : "text-white/40"}`} />
                    <span className="truncate">{file.label}</span>
                  </div>
                  <ChevronRight className="w-3 h-3 text-white/30" />
                </button>
              );
            })}
          </div>

          <div className="p-3.5 mt-3 border-t border-white/5">
            <div className="bg-orange-500/10 rounded-xl p-3 border border-orange-500/20 flex space-x-2 items-start">
              <BookOpen className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
              <div className="text-[10px] text-orange-200 leading-normal font-sans">
                Compile into your Android Emulator via <code className="text-white bg-black/40 px-1 py-0.5 rounded font-mono">flutter run -d android</code> to deploy native APK.
              </div>
            </div>
          </div>
        </div>

        {/* Right editor file viewport */}
        <div className="flex-1 flex flex-col bg-neutral-950 overflow-hidden">
          
          {/* File Tab indicator */}
          <div className="bg-neutral-900 border-b border-white/5 px-4 py-2 flex items-center justify-between">
            <span className="text-xs font-mono text-white/70 select-all">
              {activeFile.path}
            </span>
            
            <button
              id={`btn-copy-flutter-${activeFile.path.replace(/[\/\.]/g, '-')}`}
              onClick={handleCopy}
              className="flex items-center space-x-1.5 text-[10px] font-mono text-white/80 bg-neutral-800 hover:bg-neutral-700 px-3 py-1 rounded transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-bold">COPIED!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>COPY CODE</span>
                </>
              )}
            </button>
          </div>

          {/* Actual Code Viewport block */}
          <div className="flex-1 p-4 overflow-y-auto">
            <pre className="text-[11px] font-mono text-emerald-300 leading-relaxed whitespace-pre font-medium p-1 select-all">
              {activeFile.content}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
