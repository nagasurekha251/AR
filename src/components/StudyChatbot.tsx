import React, { useState, useEffect, useRef } from "react";
import { MessageSquare, X, Send, Mic, MicOff, Volume2, VolumeX, Sparkles, AlertCircle, BookOpen, Brain, ListCollapse, ArrowLeft } from "lucide-react";
import { LanguageCode, Message } from "../types";

interface StudyChatbotProps {
  onClose: () => void;
  activeTopic: string;
  language: LanguageCode;
  translations: any;
  themeMode: "light" | "dark";
}

export default function StudyChatbot({ onClose, activeTopic, language, translations, themeMode }: StudyChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "bot",
      text: language === "hi"
        ? `नमस्ते! मैं आपका एआर जीवविज्ञान और विज्ञान सहायक शिक्षक हूँ। आज हम "${activeTopic || 'सामान्य विज्ञान'}" के बारे में पढ़ेंगे। आप मुझसे कोई भी संदेह पूछ सकते हैं, उदाहरण मांग सकते हैं, या खुद का परीक्षण करने के लिए 'क्विज़' शुरू कर सकते हैं!`
        : language === "te"
          ? `నమస్కారం! నేను మీ ఏఆర్ సైన్స్ కోచ్‌ను. ఈ రోజు మనం "${activeTopic || 'జనరల్ సైన్స్'}" గురించి చర్చిస్తాము. సందేహాల నివృత్తి, క్విజ్ ల కొరకు నన్ను అడగండి!`
          : `Hello! I am your AI Study Coach. Let's study **${activeTopic || 'your textbook scan'}** together. Ask me any doubts, require practical examples, or type 'quiz' to test your current knowledge with interactive MCQs!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [inputText, setInputText] = useState<string>("");
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const speechRecognitionRef = useRef<any | null>(null);

  const stopSpeech = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  // Auto-scroll on new chats
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Read aloud bot speech securely
  const speakText = (textToSpeak: string) => {
    if (isMuted) return;
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const sanitized = textToSpeak.replace(/[\*\#\`\$\_]/g, ""); // strip markdown chars
      const utterance = new SpeechSynthesisUtterance(sanitized);
      
      if (language === "hi") {
        utterance.lang = "hi-IN";
      } else if (language === "te") {
        utterance.lang = "te-IN";
      } else {
        utterance.lang = "en-US";
      }
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Wire up Speech-to-text Web API
  useEffect(() => {
    const SpeechObj = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechObj) {
      const rec = new SpeechObj();
      rec.continuous = false;
      rec.interimResults = false;
      
      if (language === "hi") rec.lang = "hi-IN";
      else if (language === "te") rec.lang = "te-IN";
      else rec.lang = "en-US";

      rec.onstart = () => {
        setIsListening(true);
        setRecognitionError(null);
      };

      rec.onresult = (e: any) => {
        const result = e.results[0][0].transcript;
        if (result) {
          setInputText(result);
        }
        setIsListening(false);
      };

      rec.onerror = (err: any) => {
        console.warn("Speech recording error:", err);
        setRecognitionError("Iframe permission requested or hardware unavailable.");
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      speechRecognitionRef.current = rec;
    }

    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [language]);

  const toggleVoiceCapture = () => {
    if (!speechRecognitionRef.current) {
      setRecognitionError("Speech-to-text input not natively supported by your device browser.");
      return;
    }

    if (isListening) {
      speechRecognitionRef.current.stop();
    } else {
      speechRecognitionRef.current.start();
    }
  };

  const handleSendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    // Add user message to stack
    const userMsg: Message = {
      id: Math.random().toString(),
      sender: "user",
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText("");
    setIsTyping(true);

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg],
          activeTopic: activeTopic,
          language: language
        })
      });

      if (!response.ok) {
        throw new Error("Chat link crashed");
      }

      const data = await response.json();
      const botText = data.text || "I was unable to retrieve a response from my AI backend.";

      const botMsg: Message = {
        id: Math.random().toString(),
        sender: "bot",
        text: botText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, botMsg]);
      speakText(botText);

    } catch (err) {
      console.error("Chatbot processing error:", err);
      // Fallback response inside sandbox
      const fallbackText = "Using offline local assistance: That is an excellent question! Try selecting 'A' or ask another science concept.";
      setMessages(prev => [
        ...prev,
        {
          id: Math.random().toString(),
          sender: "bot",
          text: fallbackText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      speakText(fallbackText);
    } finally {
      setIsTyping(false);
    }
  };

  // Quick Action Study buttons
  const triggerQuizAction = () => {
    handleSendMessage(language === "hi" ? "कृपया एक नया बहुविकल्पीय प्रश्नोत्तरी प्रश्न पूछें" : language === "te" ? "దయచేసి ఒక క్విజ్ అడగండి" : "Give me a quick MCQ test question on this topic!");
  };

  const triggerFormulaAction = () => {
    handleSendMessage(language === "hi" ? "इसके मुख्य सूत्र और उनका विवरण दीजिए" : language === "te" ? "దీని ప్రధాన ఫార్ములాలు తెలపండి" : "Write down the key formulas related to this scan.");
  };

  const triggerVocabularyAction = () => {
    handleSendMessage(language === "hi" ? "महत्वपूर्ण परिभाषाएं बताएं" : language === "te" ? "ముఖ్యమైన పదాలు మరియు వాటి నిర్వచనాలు తెలపండి" : "What are the important glossary words here?");
  };

  return (
    <div className={`w-full flex flex-col h-[520px] max-h-[calc(100vh-14rem)] rounded-3xl border overflow-hidden shadow-2xl transition-all ${
      themeMode === "light"
        ? "bg-white border-slate-205 border-slate-200 text-slate-800"
        : "bg-neutral-950 border-white/10 text-white glass-panel"
    }`}>
      
      {/* Dynamic Header */}
      <div className={`px-4 py-4 border-b flex items-center justify-between ${
        themeMode === "light" ? "bg-slate-50 border-slate-200" : "bg-neutral-950/80 border-white/5"
      }`}>
        <div className="flex items-center space-x-2.5 min-w-0 overflow-hidden">
          <button
            onClick={onClose}
            className={`shrink-0 mr-1 p-1.5 rounded-lg border transition-colors ${
              themeMode === "light" 
                ? "bg-white border-slate-200 text-slate-600 hover:bg-slate-100" 
                : "bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white"
            }`}
            title="Go Back"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <div className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center ${
            themeMode === "light"
              ? "bg-orange-50 border border-orange-200 text-orange-600"
              : "bg-cyan-500/15 border border-cyan-400/25 text-cyan-400"
          }`}>
            <Brain className={`w-4.5 h-4.5 ${themeMode === "light" ? "text-orange-600" : "text-cyan-400"}`} />
          </div>
          <div className="min-w-0">
            <h3 className={`text-xs font-mono font-medium tracking-widest uppercase truncate ${
              themeMode === "light" ? "text-slate-800" : "text-white"
            }`}>
              {translations.chatbotHeader}
            </h3>
            <div className={`text-[9px] font-mono tracking-wider uppercase truncate ${
              themeMode === "light" ? "text-orange-600 font-semibold" : "text-cyan-400"
            }`}>
              TUTOR_BOT: READY
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0 ml-2">
          {/* Mute speaker button */}
          <button
            id="btn-chatbot-mute"
            onClick={() => {
              setIsMuted(!isMuted);
              if (!isMuted) stopSpeech();
            }}
            className={`p-1.5 rounded-lg border transition-colors ${
              themeMode === "light"
                ? "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200"
                : "bg-white/5 hover:bg-white/10 text-white/80 border-white/5"
            }`}
            title={isMuted ? "Unmute Bot Voice Response" : "Mute Bot Voice Response"}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-500" /> : <Volume2 className={`w-3.5 h-3.5 ${themeMode === "light" ? "text-orange-600" : "text-cyan-500"}`} />}
          </button>
        </div>
      </div>

      {/* Messages viewport */}
      <div className={`flex-1 p-4 overflow-y-auto space-y-4 transition-colors ${
        themeMode === "light" ? "bg-slate-50/50" : "bg-gray-950/20"
      }`}>
        
        {messages.map((msg) => {
          const isMe = msg.sender === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col max-w-[85%] ${isMe ? "ml-auto items-end" : "mr-auto items-start"}`}
            >
              {/* Message body */}
              <div className={`p-3.5 rounded-2xl text-xs font-sans leading-relaxed tracking-wide shadow-md transition-colors ${
                isMe
                  ? (themeMode === "light" ? "bg-orange-600 text-white rounded-tr-none" : "bg-white text-neutral-900 rounded-tr-none")
                  : (themeMode === "light" ? "bg-white text-slate-800 border border-slate-200 rounded-tl-none" : "bg-neutral-900/90 text-white border border-white/5 rounded-tl-none")
              }`}>
                {/* Visual markdown rendering helper */}
                <div className="whitespace-pre-line tracking-wide select-text">
                  {msg.text}
                </div>

                {/* Sub scoring buttons if bot asks a quiz */}
                {!isMe && (msg.text.includes("A)") || msg.text.includes("A**")) && (
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {["A", "B", "C", "D"].map((opt) => (
                      <button
                        id={`btn-grader-option-${opt}`}
                        key={opt}
                        onClick={() => handleSendMessage(opt)}
                        className={`px-4 py-1.5 rounded-lg border text-[10px] font-mono tracking-wider font-bold transition-all uppercase ${
                          themeMode === "light"
                            ? "bg-slate-100 hover:bg-orange-500 hover:text-white border-slate-200 text-orange-650 text-orange-600"
                            : "bg-white/5 hover:bg-cyan-400 hover:text-neutral-950 border border-white/10 text-cyan-400"
                        }`}
                      >
                        Select Option {opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              
              <span className={`text-[9px] font-mono tracking-wider mt-1 px-1 select-none ${
                themeMode === "light" ? "text-slate-400" : "text-white/30"
              }`}>
                {msg.timestamp}
              </span>
            </div>
          );
        })}

        {isTyping && (
          <div className={`w-16 p-3 rounded-2xl border select-none mr-auto flex items-center space-x-1.5 ${
            themeMode === "light" ? "bg-white border-slate-200" : "bg-neutral-900/60 border-white/5"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full animate-bounce ${themeMode === "light" ? "bg-orange-400" : "bg-cyan-400"}`} style={{ animationDelay: '0ms' }} />
            <span className={`w-1.5 h-1.5 rounded-full animate-bounce ${themeMode === "light" ? "bg-orange-400" : "bg-cyan-400"}`} style={{ animationDelay: '150ms' }} />
            <span className={`w-1.5 h-1.5 rounded-full animate-bounce ${themeMode === "light" ? "bg-orange-400" : "bg-cyan-400"}`} style={{ animationDelay: '300ms' }} />
          </div>
        )}

        <div ref={listEndRef} />
      </div>

      {/* Warning/Status Alerts */}
      {recognitionError && (
        <div className={`px-4 py-1.5 text-[9px] font-mono flex items-center justify-between border-t ${
          themeMode === "light" ? "bg-red-50 text-red-700 border-red-200" : "bg-red-950/20 text-red-300 border-red-500/10"
        }`}>
          <div className="flex items-center space-x-1">
            <AlertCircle className="w-3 h-3 text-red-500" />
            <span>{recognitionError}</span>
          </div>
          <button id="btn-clear-speech-error" onClick={() => setRecognitionError(null)} className="underline hover:text-slate-850 hover:text-slate-900 uppercase font-bold">dismiss</button>
        </div>
      )}

      {/* Multi buttons quick bar */}
      <div className={`px-3.5 py-2 border-t flex items-center space-x-2 overflow-x-auto whitespace-nowrap transition-colors ${
        themeMode === "light" ? "bg-slate-50 border-slate-200" : "bg-neutral-950 border-white/5"
      }`}>
        <button
          id="btn-quick-mcq-quiz"
          onClick={triggerQuizAction}
          className={`px-3 py-1.5 rounded-full border text-[10px] font-mono tracking-widest uppercase font-semibold flex items-center space-x-1 ${
            themeMode === "light"
              ? "bg-orange-500/10 hover:bg-orange-500/20 border-orange-400/25 text-orange-600"
              : "bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-400/20 text-cyan-400"
          }`}
        >
          <Brain className="w-3.5 h-3.5" />
          <span>{translations.quickQuizBtn}</span>
        </button>

        <button
          id="btn-quick-formulas-breakdown"
          onClick={triggerFormulaAction}
          className="px-3 py-1.5 rounded-full bg-orange-500/10 hover:bg-orange-500/20 border border-orange-400/20 text-[10px] font-mono text-orange-550 dark:text-orange-400 tracking-widest uppercase font-semibold flex items-center space-x-1"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Formulas & Physics</span>
        </button>

        <button
          id="btn-quick-glossary-vocabulary"
          onClick={triggerVocabularyAction}
          className="px-3 py-1.5 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/20 text-[10px] font-mono text-emerald-600 dark:text-emerald-400 tracking-widest uppercase font-semibold flex items-center space-x-1"
        >
          <ListCollapse className="w-3.5 h-3.5" />
          <span>Glossary Vocabulary</span>
        </button>
      </div>

      {/* Editor footer keyboard entry panel */}
      <form
        id="form-chatbot-message"
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage(inputText);
        }}
        className={`px-4 py-3 border-t flex items-center space-x-2.5 transition-colors ${
          themeMode === "light" ? "bg-slate-100 border-slate-200" : "bg-neutral-950 border-white/5"
        }`}
      >
        {/* Audio speech input mic */}
        <button
          id="btn-chatbot-voice-stt"
          type="button"
          onClick={toggleVoiceCapture}
          className={`p-2.5 rounded-xl transition-all border ${
            isListening
              ? "bg-red-500 hover:bg-red-600 text-white animate-pulse"
              : (themeMode === "light" ? "bg-white border-slate-300 text-slate-705 hover:bg-slate-50" : "bg-white/5 hover:bg-white/10 text-white/80 border-white/5")
          }`}
          title="Click to Speak Doubt"
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className={`w-4 h-4 ${themeMode === "light" ? "text-orange-600" : "text-cyan-500"}`} />}
        </button>

        <input
          id="chatbot-text-input"
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={translations.chatbotPlaceholder}
          className={`flex-1 text-xs rounded-xl px-4 py-2.5 font-sans focus:outline-none tracking-wide transition-colors ${
            themeMode === "light" ? "focus:border-orange-500 focus:ring-1 focus:ring-orange-500/20" : "focus:border-cyan-450 focus:ring-1 focus:ring-cyan-500/20"
          } ${
            themeMode === "light"
              ? "bg-white border border-slate-300 text-slate-800 placeholder-slate-400"
              : "bg-white/5 border border-white/10 text-white placeholder-white/30"
          }`}
        />

        <button
          id="btn-chatbot-submit-message"
          type="submit"
          disabled={!inputText.trim()}
          className={`p-2.5 rounded-xl transition-colors disabled:opacity-40 font-mono font-bold ${
            themeMode === "light" ? "bg-orange-655 bg-orange-600 hover:bg-orange-700 text-white" : "bg-white hover:bg-silver-100 text-neutral-900"
          }`}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
