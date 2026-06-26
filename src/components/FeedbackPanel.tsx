import React, { useState, useEffect } from "react";
import { MessageSquare, Star, Send, CheckCircle, User } from "lucide-react";
import { collection, addDoc, query, orderBy, onSnapshot, limit } from "firebase/firestore";
import { db } from "../App";
import { LanguageCode } from "../types";

interface FeedbackPanelProps {
  themeMode: "light" | "dark";
  language: LanguageCode;
  currentUser: any;
}

export default function FeedbackPanel({ themeMode, language, currentUser }: FeedbackPanelProps) {
  const [rating, setRating] = useState<number>(5);
  const [comments, setComments] = useState<string>("");
  const [email, setEmail] = useState<string>(currentUser?.email || "");
  const [featuresWanted, setFeaturesWanted] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);

  useEffect(() => {
    try {
      const q = query(collection(db, "feedbacks"), orderBy("timestamp", "desc"), limit(50));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const fetched = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setFeedbacks(fetched);
      }, (error) => {
        console.warn("Firestore listener error:", error);
      });
      return () => unsubscribe();
    } catch (e) {
      console.warn("Could not load feedbacks stream", e);
    }
  }, []);

  const toggleFeature = (feat: string) => {
    if (featuresWanted.includes(feat)) {
      setFeaturesWanted(featuresWanted.filter((f) => f !== feat));
    } else {
      setFeaturesWanted([...featuresWanted, feat]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comments.trim()) return;

    setSubmitting(true);
    setError(null);

    try {
      await addDoc(collection(db, "feedbacks"), {
        userId: currentUser?.uid || "anonymous_student",
        email: email || "anonymous_student@arstudy.com",
        rating: rating,
        comments: comments,
        featuresWanted: featuresWanted,
        timestamp: new Date().toISOString(),
        language: language,
      });

      setSubmitted(true);
    } catch (err: any) {
      console.error("Firestore Feedback error details: ", err);
      setError("Unable to submit feedback. Check database connectivity.");
    } finally {
      setSubmitting(false);
    }
  };

  const labels = {
    en: {
      header: "Send Feedback",
      sub: "Help us fine-tune your companion",
      ratingLabel: "Academic Rating",
      messagePlaceholder: "Write your study experience or request features here...",
      featureTitle: "What features would help you study?",
      featureAudio: "More Audio Narrations",
      featureChemistry: "Interactive Chemistry Formulas",
      featureWorksheet: "Printable PDF Worksheets",
      featureFlash: "Spaced Repetitive Flashcards",
      submitBtn: "Submit Review",
      successTitle: "Feedback Received!",
      successDesc: "Your study insights are verified. We use student suggestions to train our custom study engine.",
      newFeedback: "Submit Another Review",
    },
    hi: {
      header: "प्रतिक्रिया भेजें",
      sub: "साथी को बेहतर बनाने में सहायता करें",
      ratingLabel: "अकादमिक रेटिंग",
      messagePlaceholder: "अपना अध्ययन अनुभव यहाँ लिखें या नए फ़ीचर्स का अनुरोध करें...",
      featureTitle: "कौन से फ़ीचर्स आपको अध्ययन में मदद करेंगे?",
      featureAudio: "अधिक ऑडियो आख्यान",
      featureChemistry: "इंटरैक्टिव रसायन विज्ञान सूत्र",
      featureWorksheet: "प्रिंट करने योग्य पीडीएफ वर्कशीट",
      featureFlash: "फ्लैशकार्ड अभ्यास सत्र",
      submitBtn: "फीडबैक सबमिट करें",
      successTitle: "प्रतिक्रिया प्राप्त हुई!",
      successDesc: "आपकी बहुमूल्य राय दर्ज कर ली गई है। हम इस डेटा का उपयोग शैक्षिक मॉडल को अपग्रेड करने के लिए करेंगे।",
      newFeedback: "दूसरा फीडबैक भेजें",
    },
    te: {
      header: "అభిప్రాయాన్ని పంపండి",
      sub: "మీ విద్యా సహచరుడిని మరింత మెరుగుపరచండి",
      ratingLabel: "అకాడమిక్ రేటింగ్",
      messagePlaceholder: "మీ అధ్యయన అనుభవాన్ని లేదా ఫీచర్ అభ్యర్థనలను ఇక్కడ రాయండి...",
      featureTitle: "ఏ ఏ ఫీచర్లు మీకు అధ్యయనంలో సహాయపడతాయి?",
      featureAudio: "మరిన్ని ఆడియో కథనాలు",
      featureChemistry: "ఇంటరాక్టివ్ కెమిస్ట్రీ ఫార్ములాలు",
      featureWorksheet: "ప్రింట్ చేయగల PDF వర్క్‌షీట్‌లు",
      featureFlash: "స్పేస్డ్ ఫ్లాష్‌కార్డులు",
      submitBtn: "సమర్పించు",
      successTitle: "అభిప్రాయం సమర్పించబడింది!",
      successDesc: "మీ విలువైన సమాచారం మా డేటాబేస్ లో విజయవంతంగా సేవ్ చేయబడింది. మా మోడల్స్‌ను అప్‌గ్రేడ్ చేయడానికి మేము దీన్ని ఉపయోగిస్తాము.",
      newFeedback: "మరొక రివ్యూ పంపండి",
    }
  };

  const l = labels[language] || labels.en;

  return (
    <div className="space-y-6 animate-fade-in text-left">
      { submitted ? (
        <div className="flex-1 flex flex-col items-center justify-center py-10 text-center animate-fade-in">
          <div className={`p-8 rounded-[2rem] border transition-all ${
            themeMode === "light" 
              ? "bg-white border-emerald-100 shadow-[0_8px_30px_rgba(16,185,129,0.06)] text-slate-800"
              : "bg-gradient-to-br from-neutral-900 to-emerald-950/20 border-emerald-500/10 text-white"
          }`}>
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-550/20 text-emerald-500 flex items-center justify-center mx-auto mb-5">
              <CheckCircle className="w-8 h-8 animate-bounce" />
            </div>
            <h2 className="text-lg font-display font-black tracking-tight uppercase text-emerald-500">
              {l.successTitle}
            </h2>
            <p className={`text-xs leading-relaxed max-w-[280px] mx-auto mt-2.5 ${
              themeMode === "light" ? "text-slate-600" : "text-white/70"
            }`}>
              {l.successDesc}
            </p>

            <button
              onClick={() => {
                setSubmitted(false);
                setComments("");
                setFeaturesWanted([]);
              }}
              className="mt-6 px-5 py-2.5 text-xs font-mono font-bold tracking-wider uppercase rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg transition-all"
            >
              {l.newFeedback}
            </button>
          </div>
        </div>
      ) : (
        <div className={`p-5 rounded-[2rem] border transition-all ${
          themeMode === "light"
            ? "bg-white border-slate-200 text-slate-800 shadow-[0_8px_30px_rgba(0,0,0,0.02)]"
            : "bg-gradient-to-br from-neutral-900 to-slate-900/90 border-white/5 text-white/90"
        }`}>
          <div className="flex items-center space-x-3 mb-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
              themeMode === "light" ? "bg-orange-50 border-orange-200 text-orange-600" : "bg-cyan-500/10 border-cyan-500/25 text-cyan-400"
            }`}>
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-display font-black tracking-tight uppercase">
                {l.header}
              </h2>
              <span className="text-[9px] font-mono tracking-widest uppercase text-amber-500 font-semibold block">
                {l.sub}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 md:space-y-5 mt-4">
            <div className="space-y-2">
              <label className={`text-[11px] font-mono tracking-wider uppercase font-bold block ${
                themeMode === "light" ? "text-slate-500" : "text-neutral-400"
              }`}>
                {l.ratingLabel}
              </label>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    className="transition-transform active:scale-95 duration-200"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating ? "text-amber-500 fill-amber-500" : "text-slate-300 dark:text-neutral-700"
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs font-mono font-bold text-amber-500 ml-2">({rating}/5)</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className={`text-[11px] font-mono tracking-wider uppercase font-bold block ${
                themeMode === "light" ? "text-slate-500" : "text-neutral-400"
              }`}>
                {l.featureTitle}
              </label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: "audio", label: l.featureAudio },
                  { id: "chemistry", label: l.featureChemistry },
                  { id: "pdf_worksheet", label: l.featureWorksheet },
                  { id: "flashcards", label: l.featureFlash }
                ].map((f) => {
                  const checked = featuresWanted.includes(f.id);
                  return (
                    <button
                      type="button"
                      key={f.id}
                      onClick={() => toggleFeature(f.id)}
                      className={`p-3 rounded-2xl border text-xs text-left flex items-center justify-between transition-all ${
                        checked
                          ? (themeMode === "light" ? "bg-orange-50 border-orange-300 text-orange-700 font-medium" : "bg-cyan-500/10 border-cyan-500/30 text-cyan-300 font-semibold")
                          : (themeMode === "light" ? "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600" : "bg-white/5 border-white/5 text-neutral-400")
                      }`}
                    >
                      <span>{f.label}</span>
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                        checked ? "border-amber-500 bg-amber-500/20" : "border-slate-300 dark:border-neutral-700"
                      }`}>
                        {checked && <div className="w-1.5 h-1.5 bg-amber-500 rounded-full" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <textarea
                required
                rows={4}
                placeholder={l.messagePlaceholder}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                className={`w-full p-4 text-xs rounded-2xl border focus:outline-none focus:ring-1 focus:ring-orange-500/50 resize-none transition-all ${
                  themeMode === "light"
                    ? "bg-slate-50 border-slate-200 focus:border-orange-500 text-slate-800 placeholder-slate-400"
                    : "bg-neutral-900/40 border-white/5 focus:border-cyan-500/35 text-white placeholder-white/30"
                }`}
              />
            </div>

            {error && (
              <p className="text-[11px] font-mono text-red-500 text-center">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting || !comments.trim()}
              className={`w-full py-3.5 rounded-2xl text-xs font-display font-black tracking-widest uppercase flex items-center justify-center space-x-2 transition-all ${
                submitting || !comments.trim()
                  ? "bg-slate-300 dark:bg-neutral-800 text-slate-500 opacity-60 cursor-not-allowed"
                  : (themeMode === "light"
                      ? "bg-orange-600 hover:bg-orange-500 text-white shadow-lg cursor-pointer"
                      : "bg-cyan-400 hover:bg-cyan-300 text-neutral-900 shadow-[0_4px_20px_rgba(6,182,212,0.25)] cursor-pointer")
              }`}
            >
              <Send className="w-4.5 h-4.5" />
              <span>{submitting ? "Sending Review..." : l.submitBtn}</span>
            </button>
          </form>
        </div>
      )}

      {/* Community Feedbacks List */}
      {feedbacks.length > 0 && (
        <div className="mt-8 space-y-4">
          <h3 className={`text-[11px] font-mono tracking-wider uppercase font-bold block mb-4 ${
            themeMode === "light" ? "text-slate-500" : "text-neutral-400"
          }`}>
            Community Feedback ({feedbacks.length})
          </h3>
          <div className="space-y-3">
            {feedbacks.map(fb => (
              <div key={fb.id} className={`p-4 rounded-2xl border transition-all ${
                themeMode === "light" 
                  ? "bg-slate-50 border-slate-200 text-slate-800"
                  : "bg-white/5 border-white/10 text-white/90"
              }`}>
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center space-x-2">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      themeMode === "light" ? "bg-slate-200 text-slate-500" : "bg-white/10 text-white/50"
                    }`}>
                      <User className="w-3 h-3" />
                    </div>
                    <span className="text-[10px] font-mono opacity-60">
                      {fb.email ? fb.email.split('@')[0] : 'student'}
                    </span>
                    <span className="text-[10px] font-mono opacity-40">
                      · {new Date(fb.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex text-amber-500">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-3 h-3 ${i < (fb.rating || 5) ? 'fill-current' : 'opacity-30'}`} />
                    ))}
                  </div>
                </div>
                <p className={`text-xs mt-2.5 ${themeMode === "light" ? "text-slate-700" : "text-neutral-300"}`}>
                  {fb.comments}
                </p>
                {fb.featuresWanted && fb.featuresWanted.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {fb.featuresWanted.map((feat: string, idx: number) => {
                      // Lookup feature label if possible
                      const featLabelName = [
                        { id: "audio", label: l.featureAudio },
                        { id: "chemistry", label: l.featureChemistry },
                        { id: "pdf_worksheet", label: l.featureWorksheet },
                        { id: "flashcards", label: l.featureFlash }
                      ].find(f => f.id === feat)?.label || feat;
                      
                      return (
                        <span key={idx} className={`text-[9px] px-2.5 py-1 rounded-full border ${
                          themeMode === "light" 
                            ? "bg-orange-50 border-orange-200 text-orange-600"
                            : "bg-cyan-500/10 border-cyan-500/20 text-cyan-400"
                        }`}>
                          {featLabelName}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
