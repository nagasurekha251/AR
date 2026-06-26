import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  HelpCircle, 
  CheckCircle2, 
  XCircle, 
  Award, 
  RotateCcw, 
  ArrowRight, 
  Sparkles, 
  ThumbsUp,
  Brain,
  Check
} from "lucide-react";
import { QuizQuestion } from "../types";

interface QuizBlockProps {
  topic: string;
  quiz?: QuizQuestion[];
  definitions?: string[];
  keyPoints?: string[];
  formulas?: string[];
  flowchart?: string[];
  themeMode: "light" | "dark";
  language: "en" | "hi" | "te";
}

export default function QuizBlock({
  topic,
  quiz,
  definitions = [],
  keyPoints = [],
  formulas = [],
  flowchart = [],
  themeMode,
  language
}: QuizBlockProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [userAnswers, setUserAnswers] = useState<boolean[]>([]); // true for correct, false for incorrect
  const [quizFinished, setQuizFinished] = useState(false);

  // Fallback Quiz Generator if no pre-generated quiz is returned from the API
  useEffect(() => {
    if (quiz && quiz.length > 0) {
      setQuestions(quiz);
      return;
    }

    // Dynamic generator based on definitions, formulas, key points, and flowcharts
    const generated: QuizQuestion[] = [];
    const isEn = language === "en";
    const isHi = language === "hi";
    const isTe = language === "te";

    // 1. Definition 1 Question
    if (definitions.length > 0) {
      const split0 = definitions[0].split(":");
      const term = (split0[0] || "").trim();
      const answer = (split0[1] || "").trim();

      const options = [
        answer || (isEn ? "The primary regulatory mechanism." : isHi ? "प्राथमिक नियामक तंत्र।" : "ప్రాథమిక నియంత్రణ విధానం."),
        isEn ? "An external component used for housing the physical system." : isHi ? "भौतिक प्रणाली को रखने के लिए उपयोग किया जाने वाला बाहरी घटक।" : "భౌతిక వ్యవస్థను నిల్వ చేయడానికి ఉపయోగించే బాహ్య భాగం.",
        isEn ? "A transient force that exists only during initiation phases." : isHi ? "एक क्षणिक बल जो केवल दीक्षा चरणों के दौरान मौजूद होता है।" : "ప్రారంభ దశల్లో మాత్రమే ఉండే ఒక తాత్కాలिक శక్తా.",
        isEn ? "The rate of energy degradation in insulated environments." : isHi ? "इन्सुलेटेड वातावरण में ऊर्जा क्षरण की दर।" : "రక్షిత వాతావరణంలో శక్తి క్షీణత రేటు."
      ];

      // Shuffle options a bit (simulate varying correct option placement)
      const correctIdx = 0; 

      generated.push({
        question: isEn 
          ? `According to the study guide, which of the following best defines "${term}"?` 
          : isHi 
            ? `अध्ययन गाइड के अनुसार, निम्नलिखित में से कौन सा "${term}" को सबसे अच्छी तरह परिभाषित करता है?` 
            : `అధ్యయన గైడ్ ప్రకారం, క్రింది వాటిలో ఏది "${term}" ను ఉత్తమంగా నిర్వచిస్తుంది?`,
        options,
        correctOptionIndex: correctIdx,
        explanation: isEn 
          ? `"${term}" is defined precisely as: ${answer}` 
          : isHi 
            ? `"${term}" को स्पष्ट रूप से इस प्रकार परिभाषित किया गया है: ${answer}` 
            : `"${term}" ఖచ్చితమైన నిర్వచనం: ${answer}`
      });
    }

    // 2. Definition 2 Question
    if (definitions.length > 1) {
      const split1 = definitions[1].split(":");
      const term = (split1[0] || "").trim();
      const answer = (split1[1] || "").trim();

      const options = [
        isEn ? "An alternative thermal indicator." : isHi ? "एक वैकल्पिक थर्मल संकेतक।" : "ప్రత్యామ్నాయ ఉష్ణ సూచిక.",
        answer || (isEn ? "The core system functional attribute." : isHi ? "मुख्य प्रणाली कार्यात्मक विशेषता।" : "సిస్టమ్ యొక్క ప్రధాన క్రియాత్మక లక్షణం."),
        isEn ? "A magnetic flux coefficient constant." : isHi ? "एक चुंबकीय प्रवाह गुणांक स्थिरांक।" : "అయస్కాంత శ్రమ గుణకం స్థిరాంకం.",
        isEn ? "The mechanical pressure loss coefficient." : isHi ? "यांत्रिक दबाव हानि गुणांक।" : "యాంత్రిక పీడన నష్ట గుణకం."
      ];

      generated.push({
        question: isEn 
          ? `What role or definition corresponds to the term "${term}"?` 
          : isHi 
            ? `"${term}" शब्द का क्या अर्थ या परिभाषा है?` 
            : `"${term}" అను పదం దేనిని సూచిస్తుంది?`,
        options,
        correctOptionIndex: 1,
        explanation: isEn 
          ? `Yes, "${term}" represents: ${answer}` 
          : isHi 
            ? `हां, "${term}" दर्शाता है: ${answer}` 
            : `అవును, "${term}" దీనిని సూచిస్తుంది: ${answer}`
      });
    }

    // 3. Key Points Question
    if (keyPoints.length > 0) {
      const kp = keyPoints[0];
      const options = [
        isEn ? "It is purely theoretical and does not occur in nature." : isHi ? "यह पूरी तरह से सैद्धांतिक है और प्रकृति में नहीं होता है।" : "ఇది పూర్తిగా సైద్ధాంతికమైనది మరియు ప్రకృతిలో జరగదు.",
        isEn ? "It requires continuous external chemical catalysts to operate." : isHi ? "इसे संचालित करने के लिए निरंतर बाहरी रासायनिक उत्प्रेरक की आवश्यकता होती है।" : "పని చేయడానికి నిరంతర బాహ్య రసాయన ఉత్ప్రేరకాలు అవసరం.",
        kp,
        isEn ? "This concept only applies at temperatures near absolute zero." : isHi ? "यह अवधारणा केवल पूर्ण शून्य के पास के तापमान पर लागू होती है।" : "ఈ భావన పరమ శూన్య ఉష్ణోగ్రత వద్ద మాత్రమే వర్తిస్తుంది."
      ];

      generated.push({
        question: isEn 
          ? `Which of the following is a primary takeaway regarding ${topic}?` 
          : isHi 
            ? `${topic} के संबंध में मुख्य निष्कर्ष क्या है?` 
            : `${topic} కి సంబంధించి క్రింది వాటిలో ఏది అత్యంత ముఖ్యమైన అంశం?`,
        options,
        correctOptionIndex: 2,
        explanation: isEn 
          ? `Correct. A vital takeaway of this topic is: ${kp}` 
          : isHi 
            ? `सही। इस विषय का एक महत्वपूर्ण निष्कर्ष है: ${kp}` 
            : `సరైనది. ఈ అంశం యొక్క ముఖ్యమైన భాగం: ${kp}`
      });
    }

    // 4. Formulas Question
    if (formulas.length > 0) {
      const originalFormula = formulas[0].split(":")[0] || formulas[0];
      const options = [
        originalFormula,
        isEn ? "Entropy Rate: ΔS = Q / T_ambient" : isHi ? "एंट्रोपी दर: ΔS = Q / T_ambient" : "ఎంట్రోపీ రేటు: ΔS = Q / T_ambient",
        isEn ? "System Loss = Total Input x Resistance coeff" : isHi ? "सिस्टम हानि = कुल इनपुट x प्रतिरोध गुणांक" : "వ్యవస్థ నష్టం = మొత్తం ఇన్పుట్ x నిరోధక గుణకం",
        isEn ? "Efficiency η = Output Work / Total Thermal Capacity" : isHi ? "दक्षता η = आउटपुट कार्य / कुल थर्मल क्षमता" : "సామర్థ్యం η = అవుట్పుట్ వర్క్ / మొత్తం ఉష్ణ సామర్థ్యం"
      ];

      generated.push({
        question: isEn 
          ? `Which formula or formulation relates directly to this study session?` 
          : isHi 
            ? `कौन सा सूत्र या विवरण सीधे इस अध्ययन सत्र से संबंधित है?` 
            : `ఈ అధ్యయన శీర్షికకు సంబంధించి క్రింది వాటిలో సరైన సమీకరణం ఏది?`,
        options,
        correctOptionIndex: 0,
        explanation: isEn 
          ? `Perfect! The fundamental equation listed in textbooks is: ${formulas[0]}` 
          : isHi 
            ? `उत्कृष्ट! पाठ्यपुस्तकों में वर्णित मूल समीकरण है: ${formulas[0]}` 
            : `చాలా బాగుంది! పాఠ్యపుస్తకాల్లో పేర్కొన్న ప్రాథమిక సమీకరణం: ${formulas[0]}`
      });
    }

    // 5. Flowchart first-step Question
    if (flowchart.length > 1) {
      const firstStep = flowchart[0];
      const secondStep = flowchart[1];
      const lastStep = flowchart[flowchart.length - 1];

      const options = [
        lastStep,
        isEn ? "The system undergoes an immediate permanent mechanical shut down." : isHi ? "प्रणाली तत्काल स्थायी यांत्रिक बंद से गुजरती है।" : "వ్యవస్థ తక్షణమే శాశ్వతంగా ఆగిపోతుంది.",
        firstStep,
        secondStep
      ];

      generated.push({
        question: isEn 
          ? `How does the process sequence for "${topic}" correctly initiate?` 
          : isHi 
            ? `"${topic}" की प्रक्रिया श्रृंखला सही ढंग से कैसे शुरू होती है?` 
            : `"${topic}" ప్రక్రియ ప్రవాహం ఏ దశతో ప్రారంభమవుతుంది?`,
        options,
        correctOptionIndex: 2,
        explanation: isEn 
          ? `Exactly! The process starts with: ${firstStep}` 
          : isHi 
            ? `बिल्कुल! प्रक्रिया की शुरुआत इस प्रकार होती है: ${firstStep}` 
            : `ఖచ్చితంగా! ప్రక్రియ దీనితో ప్రారంభమవుతుంది: ${firstStep}`
      });
    }

    // Fail safe checklist to make sure we always have 5 questions
    while (generated.length < 5) {
      const idx = generated.length + 1;
      generated.push({
        question: isEn 
          ? `Mastery Question #${idx}: Is the core principle of ${topic} sustainable?` 
          : isHi 
            ? `योग्यता प्रश्न #${idx}: क्या ${topic} का मूल सिद्धांत टिकाऊ है?` 
            : `ప్రశ్న #${idx}: ${topic} యొక్క ప్రాథమిక సూత్రం నిరంతరం పని చేస్తుందా?`,
        options: [
          isEn ? "Yes, it represents a fundamental conservation law of energy/mass." : isHi ? "हां, यह ऊर्जा/द्रव्यमान के एक मौलिक संरक्षण नियम का प्रतिनिधित्व करता है।" : "అవును, ఇది ఒక ప్రాథమిక ద్రవ్యరాశి/శక్తి పరిరక్షణ సూత్రం.",
          isEn ? "No, it violates the second law of thermodynamics." : isHi ? "नहीं, यह थर्मोडायनामिक्स के दूसरे नियम का उल्लंघन करता है।" : "కాదు, ఇది థర్మోడైనమిక్స్ ప్రథమ సూత్రాలకు విరుద్ధం.",
          isEn ? "No, it is only valid in idealized weightless simulations." : isHi ? "नहीं, यह केवल आदर्श भारहीन सिमुलेशन में मान्य है।" : "లేదు, ఇది కేవలం ఊహాజనిత ప్రయోగాలలోనే సాధ్యం.",
          isEn ? "Yes, but only under high-pressure ionization fields." : isHi ? "हां, लेकिन केवल उच्च दबाव वाले आयनीकरण क्षेत्रों के तहत।" : "అవును, కానీ అధిక పీడనం ఉన్నప్పుడు మాత్రమే."
        ],
        correctOptionIndex: 0,
        explanation: isEn 
          ? `Indeed! This concept is built upon foundational, reproducible scientific realities.` 
          : isHi 
            ? `वास्तव में! यह अवधारणा मूलभूत, प्रतिलिपि प्रस्तुत करने योग्य वैज्ञानिक वास्तविकताओं पर निर्मित है।` 
            : `నిజమే! ఈ భావన శాస్త్రీయ రూపకల్పనపై ఆధారపడి ఉంటుంది.`
      });
    }

    setQuestions(generated);
  }, [quiz, topic, definitions, keyPoints, formulas, flowchart, language]);

  // Reset quiz logic
  const handleReset = () => {
    setCurrentQuestionIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setUserAnswers([]);
    setQuizFinished(false);
  };

  const currentQuestion = questions[currentQuestionIndex];

  // Answer submittal check
  const handleAnswerClick = (optionIdx: number) => {
    if (isAnswered) return;
    setSelectedOption(optionIdx);
    setIsAnswered(true);

    const correct = optionIdx === currentQuestion.correctOptionIndex;
    if (correct) {
      setScore((prev) => prev + 1);
    }
    setUserAnswers((prev) => [...prev, correct]);
  };

  // Skip or next question index
  const handleNextQuestion = () => {
    setSelectedOption(null);
    setIsAnswered(false);

    if (currentQuestionIndex + 1 < questions.length) {
      setCurrentQuestionIndex((prev) => prev + 1);
    } else {
      setQuizFinished(true);
    }
  };

  if (questions.length === 0) return null;

  const isEn = language === "en";
  const isHi = language === "hi";
  const isTe = language === "te";

  // score percentage rating
  const percentage = Math.round((score / questions.length) * 100);

  return (
    <div 
      id="student-quiz-block" 
      className={`p-6 rounded-3xl border transition-all relative overflow-hidden border-orange-500/55 shadow-[0_0_12px_rgba(249,115,22,0.3)] ${
        themeMode === "light"
          ? "bg-white text-slate-800"
          : "bg-neutral-900/60 text-white bg-gradient-to-b from-neutral-900 via-neutral-950 to-neutral-900"
      }`}
    >
      {/* Decorative accent background icons or ambient elements */}
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none select-none">
        <Brain className="w-40 h-40" />
      </div>

      {/* Header section with badge */}
      <div className="flex items-center justify-between mb-5 border-b border-white/5 pb-3">
        <div className="flex items-center space-x-2">
          <div className={`p-1.5 rounded-xl ${
            themeMode === "light" ? "bg-orange-50 text-orange-600" : "bg-cyan-500/10 text-cyan-400"
          }`}>
            <Brain className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className={`text-xs font-mono font-bold tracking-wider uppercase ${
              themeMode === "light" ? "text-orange-600 font-bold" : "text-cyan-400"
            }`}>
              {isEn ? "Topic Knowledge Check" : isHi ? "विषय ज्ञान परीक्षण" : "అంశంపై నాలెడ్జ్ టెస్ట్"}
            </h3>
            <p className={`text-[10px] font-mono mt-0.5 tracking-tight ${
              themeMode === "light" ? "text-slate-400" : "text-white/40"
            }`}>
              {questions.length} {isEn ? "Multiple-Choice Questions" : isHi ? "बहुविकल्पीय प्रश्न" : "మల్టిపుల్ ఛాయిస్ ప్రశ్నలు"}
            </p>
          </div>
        </div>

        {!quizFinished && (
          <div className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-medium ${
            themeMode === "light" ? "bg-slate-100 text-slate-600" : "bg-white/5 text-white/60"
          }`}>
            {currentQuestionIndex + 1} / {questions.length}
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!quizFinished ? (
          <motion.div
            key={currentQuestionIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25 }}
            className="space-y-4 text-left"
          >
            {/* Quest stem label */}
            <h4 id={`quiz-question-stem-${currentQuestionIndex}`} className={`text-sm font-medium leading-relaxed font-display ${
              themeMode === "light" ? "text-slate-800 font-bold" : "text-white"
            }`}>
              {currentQuestion.question}
            </h4>

            {/* Answer Options listing */}
            <div className="space-y-2.5">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQuestion.correctOptionIndex;
                const isIncorrect = isSelected && !isCorrect;

                // Color configuration matching correctness state
                let optionStyle = themeMode === "light"
                  ? "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900"
                  : "bg-white/5 hover:bg-white/10 border-white/5 text-white/80 hover:text-white";

                if (isAnswered) {
                  if (isCorrect) {
                    optionStyle = "bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400";
                  } else if (isIncorrect) {
                    optionStyle = "bg-red-500/15 border-red-500 text-red-600 dark:text-red-400";
                  } else {
                    optionStyle = themeMode === "light"
                      ? "bg-slate-50 border-slate-200 text-slate-400 opacity-60"
                      : "bg-white/5 border-white/5 text-white/30 opacity-50";
                  }
                }

                return (
                  <button
                    key={idx}
                    id={`quiz-option-button-${currentQuestionIndex}-${idx}`}
                    onClick={() => handleAnswerClick(idx)}
                    disabled={isAnswered}
                    className={`w-full p-3.5 rounded-2xl border text-xs leading-normal font-sans text-left transition-all flex items-center justify-between ${optionStyle}`}
                  >
                    <span className="flex-1 pr-2">{option}</span>
                    <span className="flex-shrink-0 ml-2">
                      {isAnswered && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                      {isAnswered && isIncorrect && <XCircle className="w-4 h-4 text-red-500" />}
                      {!isAnswered && isSelected && <span className={`w-2 h-2 rounded-full ${themeMode === "light" ? "bg-orange-600" : "bg-cyan-600"}`} />}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Explanatory text viewport section */}
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-2xl border text-[11px] leading-relaxed font-sans ${
                  themeMode === "light"
                    ? "bg-slate-50 border-slate-200 text-slate-600"
                    : "bg-white/5 border-white/5 text-white/70"
                }`}
              >
                <div className="flex items-start space-x-2.5">
                  <span className="mt-0.5 flex-shrink-0">
                    <Sparkles className={`w-3.5 h-3.5 ${themeMode === "light" ? "text-orange-500" : "text-cyan-400"}`} />
                  </span>
                  <span>
                    <strong className={`font-semibold block mb-0.5 ${themeMode === "light" ? "text-orange-600" : "text-cyan-500"}`}>
                      {isEn ? "Explanation:" : isHi ? "स्पष्टीकरण:" : "వివరణ:"}
                    </strong>
                    {currentQuestion.explanation}
                  </span>
                </div>
              </motion.div>
            )}

            {/* Action control bar */}
            {isAnswered && (
              <div className="flex justify-end pt-2">
                <button
                  id="btn-quiz-next-question"
                  onClick={handleNextQuestion}
                  className={`px-4 py-2.5 text-white rounded-xl text-xs font-mono font-bold tracking-widest uppercase flex items-center space-x-1.5 transition-all active:translate-y-0.5 ${
                    themeMode === "light"
                      ? "bg-orange-600 hover:bg-orange-500 shadow shadow-orange-600/20"
                      : "bg-cyan-600 hover:bg-cyan-500 shadow shadow-cyan-600/20"
                  }`}
                >
                  <span>
                    {currentQuestionIndex + 1 === questions.length 
                      ? (isEn ? "Finish Quiz" : isHi ? "प्रश्नोत्तरी समाप्त करें" : "క్విజ్ ముగించు")
                      : (isEn ? "Next Question" : isHi ? "अगला प्रश्न" : "తదుపరి ప్రశ్న")}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          /* Finished score board visual screen step */
          <motion.div
            key="scoreboard"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-4 space-y-6"
          >
            {/* Visual Icon Badge Award */}
            <div className="relative inline-block">
              <div className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center border-2 animate-bounce-slow ${
                percentage >= 80 
                  ? "bg-amber-100 border-amber-400 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20"
                  : percentage >= 50
                    ? "bg-slate-100 border-slate-300 text-slate-600 dark:bg-slate-500/10 dark:text-slate-400 dark:border-slate-500/20"
                    : "bg-orange-50 border-orange-200 text-orange-600 dark:bg-orange-550/10 dark:text-orange-400 dark:border-orange-500/20"
              }`}>
                <Award className="w-10 h-10" />
              </div>
              <span className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full text-white text-[10px] flex items-center justify-center font-bold font-mono ${
                themeMode === "light" ? "bg-orange-600" : "bg-cyan-600"
              }`}>
                ✓
              </span>
            </div>

            {/* Score Numbers displays */}
            <div className="space-y-1.5">
              <h4 className={`text-base font-display font-medium ${
                themeMode === "light" ? "text-slate-800 font-bold" : "text-white"
              }`}>
                {isEn ? "Quiz Complete!" : isHi ? "प्रश्नोत्तरी पूरी हुई!" : "క్విజ్ పూర్తయింది!"}
              </h4>
              <p className={`text-xs font-sans ${
                themeMode === "light" ? "text-slate-550" : "text-white/65"
              }`}>
                {isEn ? "You scored" : isHi ? "आपने स्कोर किया" : "మీరు సాధించిన మార్కులు"} <strong className={`text-sm font-mono font-bold ${
                  themeMode === "light" ? "text-orange-600" : "text-cyan-500"
                }`}>{score} / {questions.length}</strong> ({percentage}%)
              </p>
            </div>

            {/* Staggered visual question answer map dots checker */}
            <div className="flex items-center justify-center space-x-1.5 pb-1">
              {userAnswers.map((isCorrect, idx) => (
                <div 
                  key={idx} 
                  className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-bold text-white ${
                    isCorrect ? "bg-emerald-500" : "bg-red-500"
                  }`}
                  title={`Question ${idx + 1}: ${isCorrect ? 'Correct' : 'Incorrect'}`}
                >
                  {isCorrect ? "✓" : "✗"}
                </div>
              ))}
            </div>

            {/* Dynamic performance educational coaching text */}
            <div className={`p-4 rounded-2xl mx-auto max-w-sm border text-xs leading-relaxed font-sans ${
              themeMode === "light"
                ? "bg-slate-50 border-slate-100 text-slate-600"
                : "bg-white/5 border border-white/5 text-white/70"
            }`}>
              {percentage >= 80 ? (
                <span>
                  🌟 <strong>{isEn ? "Excellent Master!" : isHi ? "अद्भुत प्रगाढ़ता!" : "అద్భుతమైన ప్రతిభ!"}</strong>{" "}
                  {isEn 
                    ? "You have demonstrated stellar conceptual comprehension. Excellent retention on this textbook scanning session!"
                    : isHi
                      ? "आपने बेहतरीन वैचारिक समझ का प्रदर्शन किया है। इस पाठ्यपुस्तक सत्र पर शानदार प्रतिधारण!"
                      : "మీరు అద్భుతమైన అవగాహనను కనబరిచారు. ఈ లెర్నింగ్ చాప్టర్ పై మీ పట్టు చాలా బాగుంది!"}
                </span>
              ) : percentage >= 50 ? (
                <span>
                  👍 <strong>{isEn ? "Good Effort!" : isHi ? "अच्छा प्रयास!" : "మంచి ప్రయత్నం!"}</strong>{" "}
                  {isEn
                    ? "You are on the right track. Try reviewing the core terminology dictionary and key learning points to get 100%."
                    : isHi
                      ? "आप सही राह पर हैं। 100% अंक पाने के लिए शब्दावली और मुख्य अध्ययन बिंदुओं की समीक्षा करके देखें।"
                      : "మీరు సరైన మార్గంలో ఉన్నారు. 100% సాధించడానికి కీలక పదకోశం, సారాంశ పాఠాలు ఒకసారి మళ్లీ చదవండి."}
                </span>
              ) : (
                <span>
                  📖 <strong>{isEn ? "Keep Learning!" : isHi ? "अध्ययन जारी रखें!" : "మళ్లీ ప్రయత్నించండి!"}</strong>{" "}
                  {isEn
                    ? "No worries! Review the detailed explanation panels or ask doubts directly to the AI study companion, then re-test!"
                    : isHi
                      ? "कोई बात नहीं! विस्तृत विवरण पैनल देखें या एआई स्टडी ट्यूटर से सीधे संदेह पूछें, और फिर पुनः प्रयास करें!"
                      : "ఫర్వాలేదు! ట్యూటర్ ని వివరణ అడగండి లేదా కీలక పాయింట్లు ఒకసారి చూసి మళ్లీ క్విజ్ రాయండి!"}
                </span>
              )}
            </div>

            {/* Reset button action controls */}
            <div className="pt-2 flex items-center justify-center space-x-3">
              <button
                id="btn-quiz-retry"
                onClick={handleReset}
                className={`px-4 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-widest flex items-center space-x-1.5 transition-all border ${
                  themeMode === "light"
                    ? "bg-white hover:bg-slate-50 border-slate-300 text-slate-700 shadow-sm hover:border-orange-300 hover:text-orange-600"
                    : "bg-white/5 hover:bg-white/10 border-white/5 text-white hover:text-cyan-400"
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isEn ? "Retry Quiz" : isHi ? "पुनः प्रयास करें" : "మళ్లీ రాయండి"}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
