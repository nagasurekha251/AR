import React, { useState, useEffect } from "react";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell 
} from "recharts";
import { 
  Flame, BookOpen, Clock, Camera, Award, Trophy, 
  Target, TrendingUp, Download, Share2, Sparkles, User as UserIcon, BrainCircuit
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { doc, getDoc, onSnapshot, updateDoc, setDoc } from "firebase/firestore";
import { db, auth } from "../App";
import { User } from "firebase/auth";
import { UserProfile } from "../types";

// Types
interface Progress {
  totalScans: number;
  studyHours: number;
  topicsLearned: number;
  arSessions: number;
  quizzesCompleted: number;
  averageQuizScore: number;
  currentStreak: number;
  longestStreak: number;
  xp: number;
  level: number;
  dailyGoalCompleted: number;
  weeklyGoalCompleted: number;
  monthlyGoalCompleted: number;
}

const insights = [
    "Your strongest subject is Science with an average score of 92%.",
    "You study most actively on weekends, especially Saturdays.",
    "Quiz accuracy improved by 12% compared to last week.",
    "You completed 8 scans this week, which is above your average.",
    "Complete 2 more quizzes to reach Level 2."
];

// Error Handler
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}
interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}
function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export default function ProgressDashboard({ themeMode, language, user, profile }: { themeMode: "light" | "dark", language: string, user: User | null, profile?: UserProfile | null }) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [currentInsightIndex, setCurrentInsightIndex] = useState(0);

  useEffect(() => {
    if (!user) return;
    const progressRef = doc(db, "users", user.uid, "progress", "stats");
    
    const unsub = onSnapshot(progressRef, (docSnap) => {
        if (docSnap.exists()) {
            setProgress(docSnap.data() as Progress);
        } else {
            // Set initial data
            const initialData = {
                totalScans: 0,
                studyHours: 0,
                topicsLearned: 0,
                arSessions: 0,
                quizzesCompleted: 0,
                averageQuizScore: 0,
                currentStreak: 0,
                longestStreak: 0,
                xp: 0,
                level: 1,
                dailyGoalCompleted: 0,
                weeklyGoalCompleted: 0,
                monthlyGoalCompleted: 0
            };
            setDoc(progressRef, initialData).catch(e => {
                console.warn("Could not sync progress locally", e);
            });
            setProgress(initialData);
        }
    }, (error) => {
        console.warn("Fallback to local progress data due to: ", error.message);
        const localProgRaw = localStorage.getItem(`ar_study_progress_${user.uid}`);
        if (localProgRaw) {
            try {
               setProgress(JSON.parse(localProgRaw));
            } catch(e) {}
        } else {
            setProgress({
                totalScans: 0, studyHours: 0, topicsLearned: 0, arSessions: 0, 
                quizzesCompleted: 0, averageQuizScore: 0, currentStreak: 0, 
                longestStreak: 0, xp: 0, level: 1, dailyGoalCompleted: 0, 
                weeklyGoalCompleted: 0, monthlyGoalCompleted: 0
            });
        }
    });

    const interval = setInterval(() => {
        setCurrentInsightIndex((prev) => (prev + 1) % insights.length);
    }, 5000);

    return () => {
        unsub();
        clearInterval(interval);
    };
  }, [user]);

  if (!progress) return <div className="p-8 text-center text-slate-400">Loading progress...</div>;

  const scanCount = profile?.scanCount || 0;
  const currentLevel = Math.floor(scanCount / 5) + 1;
  const scansToNextLevel = 5 - (scanCount % 5);
  const xpProgress = ((scanCount % 5) / 5) * 100;

  return (
    <div className="space-y-6 pb-20 animate-fade-in text-left">
      {/* Student Overview Card */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-6 rounded-[2rem] border ${themeMode === "light" ? "bg-white border-slate-200" : "bg-neutral-800 border-white/5"}`}
      >
        <div className="flex items-center justify-between">
            <div>
                <h1 className="text-2xl font-bold">Welcome Back, {user?.displayName?.split(' ')?.[0] || "Student"} 👋</h1>
                <p className="text-sm opacity-70">Level {currentLevel} Student</p>
            </div>
            <div className="text-right pl-2">
                <p className="text-[10px] text-slate-500 font-mono tracking-wider uppercase mb-1.5">{scansToNextLevel} Scans to Lv.{currentLevel + 1}</p>
                <div className="w-28 md:w-32 h-2.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden shadow-inner">
                    <div className="h-full bg-gradient-to-r from-orange-400 to-orange-500 rounded-full transition-all duration-1000 ease-out" style={{ width: `${xpProgress}%` }}></div>
                </div>
            </div>
        </div>
      </motion.div>

      {/* AI Performance Insights */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className={`p-6 rounded-[2rem] border ${themeMode === "light" ? "bg-white/80 border-slate-200 shadow-xl shadow-orange-500/5 backdrop-blur-md" : "bg-neutral-800/80 border-white/10 shadow-xl shadow-orange-900/10 backdrop-blur-md"}`}
      >
        <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
                <BrainCircuit className="text-orange-500 w-5 h-5" /> 
                AI Performance Insights
            </h3>
            <Sparkles className="text-orange-400 w-5 h-5 animate-pulse" />
        </div>
        <AnimatePresence mode="wait">
            <motion.p
                key={currentInsightIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-sm min-h-[3rem]"
            >
                💡 {insights[currentInsightIndex]}
            </motion.p>
        </AnimatePresence>
      </motion.div>

      {/* Weekly Study Chart */}
      <div className={`p-6 rounded-[2rem] border ${themeMode === "light" ? "bg-white border-slate-200" : "bg-neutral-800 border-white/5"}`}>
        <h3 className="text-lg font-bold mb-4">Weekly Study Time</h3>
        <ResponsiveContainer width="100%" height={200}>
            <BarChart data={[
                { day: 'Mon', hours: 1.5 }, { day: 'Tue', hours: 2 }, { day: 'Wed', hours: 3 },
                { day: 'Thu', hours: 2.5 }, { day: 'Fri', hours: 4 }, { day: 'Sat', hours: 5 },
                { day: 'Sun', hours: 3 }
            ]}>
                <XAxis dataKey="day" fontSize={10} />
                <YAxis fontSize={10} />
                <Tooltip />
                <Bar dataKey="hours" fill="#FF6B00" radius={[4, 4, 0, 0]} />
            </BarChart>
        </ResponsiveContainer>
      </div>

       {/* Achievements Section */}
      <div className={`p-6 rounded-[2rem] border ${themeMode === "light" ? "bg-white border-slate-200" : "bg-neutral-800 border-white/5"}`}>
        <h3 className="text-lg font-bold mb-4">Achievement Center</h3>
        <div className="grid grid-cols-3 gap-3">
            {[
                { name: "Quiz Master", icon: Trophy, unlocked: true },
                { name: "AR Explorer", icon: Sparkles, unlocked: true },
                { name: "7 Day Streak", icon: Flame, unlocked: false },
            ].map((a, i) => (
                <div key={i} className={`flex flex-col items-center p-3 rounded-xl border ${a.unlocked ? "border-orange-500 bg-orange-500/10" : "border-slate-300 opacity-50"}`}>
                    <a.icon className="w-8 h-8 mb-2" />
                    <span className="text-[10px] font-bold">{a.name}</span>
                </div>
            ))}
        </div>
      </div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-2 gap-4">
        {[
            { label: "Total Scans", value: scanCount, icon: Camera },
            { label: "Study Hours", value: "21.5 hrs", icon: Clock },
        ].map((item, i) => (
            <div key={i} className={`p-4 rounded-xl border ${themeMode === "light" ? "bg-white border-slate-200" : "bg-neutral-800 border-white/5"}`}>
                <item.icon className="w-5 h-5 text-orange-500 mb-2" />
                <p className="text-xs opacity-70">{item.label}</p>
                <p className="text-lg font-bold">{item.value}</p>
            </div>
        ))}
      </div>
    </div>
  );
}
