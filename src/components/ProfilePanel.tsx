import React from "react";
import { User, Flame, LogOut, Sun, Moon, Award, GraduationCap, Check, Languages, FileDown } from "lucide-react";
import { LanguageCode, UserProfile, HistoryItem } from "../types";

interface ProfilePanelProps {
  themeMode: "light" | "dark";
  language: LanguageCode;
  profile: UserProfile | null;
  historyItems: HistoryItem[];
  onLanguageChange: (lang: LanguageCode) => void;
  onThemeToggle: () => void;
  onLogout: () => void;
  onDownloadPdf: (item: HistoryItem) => void;
}

export default function ProfilePanel({
  themeMode,
  language,
  profile,
  historyItems,
  onLanguageChange,
  onThemeToggle,
  onLogout,
  onDownloadPdf
}: ProfilePanelProps) {
  const scans = profile?.scanCount || 0;
  const progressPercent = Math.min(100, scans * 15);

  const translate = {
    en: {
      metrics: "Academic Portfolio",
      title: "Student Profile",
      scansLabel: "Visual Scans",
      progressLabel: "Learning Streak",
      accentTitle: "Downloaded PDFs",
      settingsTitle: "Account Preferences",
      languageLabel: "Change Language Medium",
      themeLabel: "Visual Theme Preset",
      logoutBtn: "Reset Student Desk",
      statusUnlocked: "DOWNLOAD",
      statusLocked: "N/A"
    },
    hi: {
      metrics: "शैक्षणिक पोर्टफोलियो",
      title: "छात्र प्रोफ़ाइल",
      scansLabel: "विजुअल स्कैन",
      progressLabel: "सीखने का क्रम",
      accentTitle: "डाउनलोड किए गए PDF",
      settingsTitle: "अकाउंट प्राथमिकताएं",
      languageLabel: "अध्ययन माध्यम बदलें",
      themeLabel: "विजुअल थीम प्रीसेट",
      logoutBtn: "छात्र डेस्क रीसेट करें",
      statusUnlocked: "डाउनलोड करें",
      statusLocked: "अनुपलब्ध"
    },
    te: {
      metrics: "అకాడమిక్ పోర్ట్‌ఫోలియో",
      title: "విద్యార్థి ప్రొఫైల్",
      scansLabel: "విజువల్ స్కాన్లు",
      progressLabel: "అధ్యయన పురోగతి",
      accentTitle: "డౌన్‌లోడ్ చేసిన PDFలు",
      settingsTitle: "ఖాతా ప్రాధాన్యతలు",
      languageLabel: "భాషా మాధ్యమం మార్చండి",
      themeLabel: "విజువల్ థీమ్",
      logoutBtn: "డెస్క్ రీసెట్ చేయండి",
      statusUnlocked: "డౌన్‌లోడ్",
      statusLocked: "N/A"
    }
  };

  const t = translate[language] || translate.en;

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Student Profile Card */}
      <div className={`p-6 rounded-[2rem] border relative overflow-hidden transition-all ${
        themeMode === "light"
          ? "bg-white border-slate-200 text-slate-800 shadow-[0_8px_30px_rgba(0,0,0,0.02)]"
          : "bg-gradient-to-br from-neutral-900 to-slate-900/90 border-white/5 text-white/95"
      }`}>
        {/* Decorative elements */}
        <div className={`absolute top-0 right-0 w-32 h-32 blur-3xl rounded-full opacity-60 pointer-events-none ${
          themeMode === "light" ? "bg-orange-500/10" : "bg-cyan-500/15"
        }`} />

        <div className="flex items-center space-x-4 relative z-10">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${
            themeMode === "light"
              ? "bg-orange-550/10 border-orange-200 text-orange-600" 
              : "bg-cyan-500/10 border-cyan-500/25 text-cyan-450 text-cyan-400"
          }`}>
            <User className="w-7 h-7" />
          </div>
          <div>
            <span className="text-[10px] font-mono tracking-widest uppercase text-amber-500 font-bold block">
              {t.metrics}
            </span>
            <h2 className="text-lg font-display font-black tracking-tight uppercase">
              {profile?.name || "Academic Learner"}
            </h2>
            <span className="text-[10px] font-mono text-slate-450 opacity-60 block mt-0.5">ID: {profile?.userId || "guest_academic_id"}</span>
          </div>
        </div>

        {/* Real Stats Metric Row */}
        <div className="grid grid-cols-2 gap-4 mt-6 pt-5 border-t border-slate-100 dark:border-white/5 relative z-10">
          <div className="space-y-1">
            <span className="text-[10px] font-mono tracking-wide uppercase opacity-50 block">{t.scansLabel}</span>
            <span className="text-2xl font-mono font-black text-amber-500">{scans}</span>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-mono tracking-wide uppercase opacity-50 block">{t.progressLabel}</span>
            <span className="text-2xl font-mono font-black text-orange-500 flex items-center gap-1.5">
              <Flame className="w-5 h-5 fill-orange-500 text-orange-500 animate-pulse" />
              <span>{progressPercent}%</span>
            </span>
          </div>
        </div>
      </div>

      {/* Downloaded PDFs */}
      <div className="space-y-3">
        <h3 className={`text-xs font-mono tracking-widest uppercase font-bold pl-2 ${
          themeMode === "light" ? "text-slate-500" : "text-neutral-400"
        }`}>
          {t.accentTitle}
        </h3>

        {historyItems.length === 0 ? (
          <div className="p-4 text-center border-dashed rounded-2xl border-slate-300 dark:border-white/5 opacity-50">
            <span className="text-[10px] font-mono">No PDFs available yet</span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {historyItems.map((item, index) => {
              // Creating a rotating color set for visual rhythm
              const colorSets = [
                "from-amber-400 to-orange-500",
                "from-teal-400 to-emerald-500",
                "from-blue-400 to-indigo-600",
                "from-fuchsia-400 to-pink-600"
              ];
              const BadgeColor = colorSets[index % colorSets.length];
              
              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
                     themeMode === "light" ? "bg-white border-slate-200" : "bg-neutral-900/60 border-white/5"
                  }`}
                >
                  <div className="flex items-center space-x-3 truncate">
                    <div className={`w-9 h-9 flex-shrink-0 rounded-xl flex items-center justify-center text-white bg-gradient-to-tr ${BadgeColor}`}>
                      <FileDown className="w-4.5 h-4.5" />
                    </div>
                    <div className="truncate text-left">
                      <h4 className={`text-xs font-bold truncate pr-3 ${themeMode === "light" ? "text-slate-800" : "text-white"}`}>
                        {item.topic}
                      </h4>
                      <span className="text-[10px] leading-relaxed opacity-60 block truncate">{item.timestamp}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => onDownloadPdf(item)}
                    className={`flex-shrink-0 text-[9px] cursor-pointer font-mono font-bold px-2.5 py-1 rounded-full select-none ${
                        "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 transition-colors"
                    }`}
                  >
                    {t.statusUnlocked}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Account Settings Preferences */}
      <div className={`p-5 rounded-[2rem] border relative overflow-hidden transition-all ${
        themeMode === "light"
          ? "bg-white border-slate-200 text-slate-800"
          : "bg-gradient-to-br from-neutral-900 to-slate-900/90 border-white/5 text-white/95"
      }`}>
        <h3 className="text-xs font-mono tracking-widest uppercase font-bold mb-4 flex items-center space-x-2">
          <span>{t.settingsTitle}</span>
        </h3>

        <div className="space-y-4">
          {/* Change Medium */}
          <div className="space-y-1.5 text-left">
            <span className="text-[10px] font-mono tracking-wide uppercase opacity-50 block flex items-center space-x-1.5">
              <Languages className="w-3.5 h-3.5" />
              <span>{t.languageLabel}</span>
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { code: "en", label: "English" },
                { code: "hi", label: "हिन्दी" },
                { code: "te", label: "తెలుగు" }
              ].map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    onClick={() => onLanguageChange(lang.code as LanguageCode)}
                    className={`py-2 text-[10px] font-mono font-bold rounded-xl transition-all border ${
                      active
                        ? "bg-amber-500 text-black border-transparent shadow shadow-amber-500/20"
                        : (themeMode === "light" ? "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700" : "bg-white/5 border-white/5 text-neutral-300 hover:bg-white/10")
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Change Theme Grid */}
          <div className="space-y-1.5 text-left pt-2">
            <span className="text-[10px] font-mono tracking-wide uppercase opacity-50 block text-left">
              {t.themeLabel}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => themeMode === "dark" && onThemeToggle()}
                className={`py-2 text-[10px] font-mono font-bold rounded-xl transition-all border flex items-center justify-center space-x-1.5 ${
                  themeMode === "light"
                    ? "bg-orange-550 bg-orange-600 text-white border-transparent shadow-sm"
                    : "bg-white/5 border-white/5 text-neutral-300 hover:bg-white/10"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>LIGHT</span>
              </button>
              <button
                onClick={() => themeMode === "light" && onThemeToggle()}
                className={`py-2 text-[10px] font-mono font-bold rounded-xl transition-all border flex items-center justify-center space-x-1.5 ${
                  themeMode === "dark"
                    ? "bg-cyan-500 text-black border-transparent shadow-sm"
                    : "bg-white/5 border-white/5 text-neutral-300 hover:bg-white/10"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>DARK</span>
              </button>
            </div>
          </div>

          {/* Logout Action */}
          <div className="pt-3 border-t border-slate-100 dark:border-white/5">
            <button
              onClick={onLogout}
              className={`w-full py-3.5 rounded-2xl text-[10px] font-mono tracking-widest font-black uppercase flex items-center justify-center space-x-1.5 border transition-all ${
                themeMode === "light"
                  ? "bg-red-50 hover:bg-red-100 border-red-200 text-red-600"
                  : "bg-red-550/10 hover:bg-red-550/20 bg-red-500/10 border-red-550/20 border-red-500/20 text-red-400"
              }`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.logoutBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
