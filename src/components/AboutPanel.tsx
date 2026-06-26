import React from "react";
import { Info, Sparkles, Wand2, Globe, Heart, Award, ArrowRight, Clock, PlaySquare, FileText, Users, Star, Quote } from "lucide-react";
import { LanguageCode } from "../types";

interface AboutPanelProps {
  themeMode: "light" | "dark";
  language: LanguageCode;
  onGetStarted: () => void;
}

export default function AboutPanel({ themeMode, language, onGetStarted }: AboutPanelProps) {
  const content = {
    en: {
      title: "WELCOME TO AR STUDY COMPANION",
      desc: "AR Study Companion is an advanced interactive learning framework utilizing AI models to convert printed textbook pages into multi-dimensional spatial representations, complete with educational audio stories, and customized practice worksheets.",
      featuresTitle: "Core Features",
      feature1Title: "Spatial Diagramming Engine",
      feature1Desc: "Instantly generates interactive, node-labeled physical diagrams for complex mechanical, biological, geological, or chemical structures.",
      feature2Title: "AI Conversational Tutor",
      feature2Desc: "Our multilingual academic chat agent answers specific text or scan questions using state-of-the-art educational logic pipelines.",
      feature3Title: "Interactive Dynamic Quizzes",
      feature3Desc: "Automatic question builder generates customized multiple-choice tests, providing helpful corrections and concept feedback.",
      feature4Title: "Multilingual Support",
      feature4Desc: "All definitions, summaries, and guides are instantly available in English, Hindi, and Telugu.",
      featureAvailability: "24/7 Availability",
      featureVideo: "Video Lectures",
      featureFormulas: "Formulas and Key Points",
      footer: "Developed as a spatial classroom companion for next-gen academic studying."
    },
    hi: {
      title: "एआर साथी के बारे में",
      desc: "AR स्टडी कम्पैनियन एक उन्नत इंटरैक्टिव लर्निंग फ्रेमवर्क है जो एआई मॉडल का उपयोग करके मुद्रित पाठ्यपुस्तक पृष्ठों को बहु-आयामी स्थानिक प्रस्तुतियों में परिवर्तित करता है, जो शैक्षिक ऑडियो कहानियों और अनुकूलित अभ्यास वर्कशीट से सुसज्जित है।",
      featuresTitle: "मुख्य विशेषताएं",
      feature1Title: "स्थानिक आरेख इंजन",
      feature1Desc: "जटिल यांत्रिक, जैविक, भूवैज्ञानिक या रासायनिक संरचनाओं के लिए तत्काल इंटरैक्टिव, नोड-लेबल वाले भौतिक आरेख बनाता है।",
      feature2Title: "एआई संवादात्मक शिक्षक",
      feature2Desc: "हमारा बहुभाषी अकादमिक चैट एजेंट अत्याधुनिक शैक्षिक तर्क पाइपलाइनों का उपयोग करके विशिष्ट पाठ या स्कैन प्रश्नों के उत्तर देता है।",
      feature3Title: "इंटरैक्टिव गतिशील क्विज़",
      feature3Desc: "ऑटोमैटिक प्रश्न निर्माता अनुकूलित बहु-विकल्प परीक्षण बनाता है, जो मददगार सुधार और वैचारिक फीडबैक प्रदान करता है।",
      feature4Title: "बहुभाषी सहायता",
      feature4Desc: "सभी परिभाषाएँ, सारांश और मार्गदर्शिकाएँ अंग्रेजी, हिंदी और तेलुगु में तुरंत उपलब्ध हैं।",
      featureAvailability: "24/7 उपलब्धता",
      featureVideo: "वीडियो व्याख्यान",
      featureFormulas: "सूत और मुख्य बिंदु",
      footer: "अगली पीढ़ी के अकादमिक अध्ययन के लिए एक स्थानिक कक्षा साथी के रूप में विकसित।"
    },
    te: {
      title: "AR కంపానియన్ గురించి",
      desc: "AR స్టడీ కంపానియన్ అనేది ముద్రిత పాఠ్యపుస్తక పేజీలను విద్యాపరమైన ఆడియో కథనాలు మరియు అనుకూలీకరించిన ప్రాక్టీస్ వర్క్‌షీట్‌లతో కూడిన బహుళ-డైమెన్షనల్ ప్రాతినిధ్యాలుగా మార్చడానికి AI మోడల్‌లను ఉపయోగించే ఒక అధునాతన ఇంటరాక్టివ్ లెర్నింగ్ ఫ్రేమ్‌వర్క్.",
      featuresTitle: "కీలక ఫీచర్లు",
      feature1Title: "స్పేషియల్ రేఖాచిత్ర ఇంజిన్",
      feature1Desc: "సంక్లిష్ట యాంత్రిక, జీవసంబంధమైన, భూగర్భ లేదా రసాయన నిర్మాణాల కోసం ఇంటరాక్టివ్, నోడ్-లేబుల్డ్ భౌతిక రేఖాచిత్రాలను తక్షణమే సృష్టిస్తుంది.",
      feature2Title: "AI విద్యా సంబంధిత ట్యూటర్",
      feature2Desc: "మా బహుభాషా అకాడమిక్ చాట్ ఏజెంట్ అత్యాధునిక విద్యా తార్కిక పైప్‌లైన్‌లను ఉపయోగించి నిర్దిష్ట టెక్స్ట్ లేదా స్కాన్ ప్రశ్నలకు సమాధానమిస్తుంది.",
      feature3Title: "డైనమిక్ క్విజ్‌లు",
      feature3Desc: "ఆటోమేటిక్ ప్రశ్నల బిల్డర్ అనుకూలీకరించిన మల్టిపుల్ చాయిస్ పరీక్షలను సృష్టిస్తుంది, ఉపయోగకరమైన వివరణలను అందిస్తుంది.",
      feature4Title: "బహుభాషా మద్దతు",
      feature4Desc: "అన్ని నిర్వచనాలు, సారాంశాలు మరియు గైడ్‌లు ఇంగ్లీష్, హిందీ మరియు తెలుగులో తక్షణమే అందుబాటులో ఉంటాయి.",
      featureAvailability: "24/7 అందుబాటులో",
      featureVideo: "వీడియో లెక్చర్స్",
      featureFormulas: "ఫార్ములాలు మరియు ముఖ్య పాయింట్లు",
      footer: "తదుపరి తరం అకాడమిక్ అధ్యయనం కోసం అద్భుతమైన తరగతి గది సహచరుడిగా అభివృద్ధి చేయబడింది."
    }
  };

  const t = content[language] || content.en;

  return (
    <div className="space-y-6 animate-fade-in text-left">
      <div className={`p-6 rounded-[2rem] border transition-all ${
        themeMode === "light" 
          ? "bg-orange-500 border-orange-600 text-white shadow-[0_8px_30px_rgba(249,115,22,0.3)]" 
          : "bg-orange-600 border-white/5 text-white shadow-[0_8px_30px_rgba(234,88,12,0.2)]"
      }`}>
        <div className="flex items-center space-x-3 mb-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
            themeMode === "light" ? "bg-white/20 border-white/30 text-white" : "bg-white/10 border-white/20 text-white"
          }`}>
            <Info className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-display font-black tracking-tight uppercase">
              {t.title}
            </h2>
            <span className="text-[9px] font-mono tracking-widest uppercase text-white/80 font-semibold block">Tech-Assisted Spatial Classroom</span>
          </div>
        </div>

        <p className={`text-[13px] leading-relaxed font-sans mt-4 ${
          themeMode === "light" ? "text-white/90" : "text-white/85"
        }`}>
          {t.desc}
        </p>

        <div className="mt-6 flex justify-start">
          <button
            onClick={onGetStarted}
            className={`px-8 py-3.5 rounded-2xl text-xs font-display font-black tracking-widest uppercase flex items-center justify-center space-x-2 transition-all shadow-lg ${
              themeMode === "light"
                ? "bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/20"
                : "bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/30"
            }`}
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </button>
        </div>
      </div>

      <div className="space-y-3.5">
        <h3 className={`text-xs font-mono tracking-widest uppercase font-bold pl-2 ${
          themeMode === "light" ? "text-slate-500" : "text-neutral-400"
        }`}>
          {t.featuresTitle}
        </h3>

        <div className="grid grid-cols-1 gap-3">
          {[
            { title: t.feature1Title, desc: t.feature1Desc, icon: Award, accent: "text-amber-500" },
            { title: t.feature2Title, desc: t.feature2Desc, icon: Wand2, accent: "text-orange-500" },
            { title: t.feature3Title, desc: t.feature3Desc, icon: Sparkles, accent: "text-emerald-500" },
            { title: t.feature4Title, desc: t.feature4Desc, icon: Globe, accent: "text-blue-500" }
          ].map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                className={`p-4 rounded-[1.5rem] border flex items-start space-x-3.5 transition-all ${
                  themeMode === "light"
                    ? "bg-white border-slate-200 hover:border-orange-250 hover:bg-slate-50/50"
                    : "bg-neutral-900/60 border-white/5 hover:border-cyan-500/15"
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center bg-black/5 dark:bg-white/5 ${feat.accent}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className={`text-xs font-bold transition-colors ${
                    themeMode === "light" ? "text-slate-800" : "text-white"
                  }`}>
                    {feat.title}
                  </h4>
                  <p className={`text-[11px] leading-relaxed ${
                    themeMode === "light" ? "text-slate-500" : "text-white/60"
                  }`}>
                    {feat.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        {[
          { title: t.featureAvailability, icon: Clock, accent: "text-orange-500" },
          { title: t.featureVideo, icon: PlaySquare, accent: "text-amber-500" },
          { title: t.featureFormulas, icon: FileText, accent: "text-emerald-500" }
        ].map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <div
              key={idx}
              className={`w-[calc(50%-6px)] max-w-[160px] p-4 rounded-2xl border flex flex-col items-center justify-center text-center space-y-3 transition-all ${
                themeMode === "light"
                  ? "bg-white border-slate-200 hover:border-orange-250 hover:bg-slate-50/50"
                  : "bg-neutral-900/60 border-white/5 hover:border-cyan-500/15"
              }`}
            >
              <div className={`w-10 h-10 rounded-[12px] flex items-center justify-center bg-black/5 dark:bg-white/5 ${feat.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h4 className={`text-[10px] font-bold uppercase tracking-wider leading-tight ${
                themeMode === "light" ? "text-slate-800" : "text-white/90"
              }`}>
                {feat.title}
              </h4>
            </div>
          );
        })}
      </div>

      {/* Testimonials */}
      <div className={`p-6 rounded-[2rem] border ${
        themeMode === "light"
          ? "bg-white border-slate-200"
          : "bg-neutral-900 border-white/5"
      }`}>
        <div className="flex items-center justify-between mb-5">
          <h3 className={`font-bold text-sm ${themeMode === 'light' ? 'text-slate-800' : 'text-white'}`}>
            Student Feedback
          </h3>
          <div className="flex items-center gap-1.5 bg-green-500/10 text-green-600 dark:text-green-400 px-3 py-1.5 rounded-full text-[10px] font-bold tracking-wide uppercase">
            <Users className="w-3.5 h-3.5" />
            <span>500+ Users</span>
          </div>
        </div>
        
        <div className="space-y-3">
          {[
            { name: "Priya M.", text: "The AR models made learning Biology so much easier! It feels like I have a personal tutor.", rating: 5 },
            { name: "Rahul S.", text: "I love the 24/7 availability. Whenever I'm stuck with a physics formula at night, it helps me instantly.", rating: 5 },
            { name: "Ananya K.", text: "The multilingual support is amazing. Being able to read complex explanations in Hindi helped my grades.", rating: 5 }
          ].map((review, idx) => (
            <div key={idx} className={`p-4 rounded-2xl border ${themeMode === 'light' ? 'bg-slate-50/50 border-slate-100' : 'bg-white/5 border-white/5'}`}>
              <div className="flex justify-between items-start mb-2">
                <span className="font-semibold text-sm">{review.name}</span>
                <div className="flex gap-0.5">
                  {[...Array(review.rating)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-orange-400 text-orange-400" />
                  ))}
                </div>
              </div>
              <p className="text-xs opacity-75 leading-relaxed flex gap-2">
                <Quote className="w-3 h-3 mt-0.5 opacity-40 shrink-0" />
                <span>{review.text}</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="text-center pt-2">
        <p className="text-[10px] font-mono tracking-wider opacity-40 uppercase">
          {t.footer}
        </p>
      </div>
    </div>
  );
}
