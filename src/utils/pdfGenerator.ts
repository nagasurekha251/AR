import { jsPDF } from "jspdf";
import { ScanAnalysisResult } from "../types";

// Language-specific headers for the PDF
interface PdfLabels {
  title: string;
  subtitle: string;
  summaryTitle: string;
  explanationTitle: string;
  keyPointsTitle: string;
  definitionsTitle: string;
  formulasTitle: string;
  diagramTitle: string;
  arModelTitle: string;
  quizTitle: string;
  footerText: string;
  pageWord: string;
}

const PDF_TRANSLATIONS: Record<string, PdfLabels> = {
  en: {
    title: "AR Study Companion",
    subtitle: "Premium Educational Study Guide & Lesson Plan",
    summaryTitle: "I. Executive Core Summary",
    explanationTitle: "II. Academic Deep-Dive & Detailed Explanation",
    keyPointsTitle: "III. Essential Learning takeaways & Key Points",
    definitionsTitle: "IV. Critical Glossary & Core Terminology",
    formulasTitle: "V. Formulas, Laws & Chemical Formulations",
    diagramTitle: "VI. Structural Diagram & Process Description",
    arModelTitle: "VII. Recommended 3D Interactive AR Model",
    quizTitle: "VIII. Knowledge Assessment Quiz (Multiple Choice)",
    footerText: "Exported via AR Study Companion AI. For educational review purposes only.",
    pageWord: "Page"
  },
  hi: {
    title: "AR Study Companion (एआर अध्ययन साथी)",
    subtitle: "Premium Educational Study Guide (प्रीमियम शैक्षिक गाइड)",
    summaryTitle: "I. Executive Core Summary (मुख्य सारांश)",
    explanationTitle: "II. Detailed Explanation (गहन और विस्तृत व्याख्या)",
    keyPointsTitle: "III. Key Learning takeaways (मुख्य शिक्षण बिंदु)",
    definitionsTitle: "IV. Glossary & Terminology (शब्दावली और परिभाषाएं)",
    formulasTitle: "V. Formulas & Physical Laws (प्रमुख सूत्र और समीकरण)",
    diagramTitle: "VI. Structural Diagram Description (संरचनात्मक आरेख विवरण)",
    arModelTitle: "VII. Recommended 3D Model (अनुशंसित 3D एआर मॉडल)",
    quizTitle: "VIII. Knowledge Assessment (ज्ञान प्रतिधारण प्रश्नोत्तरी)",
    footerText: "AR Study Companion AI. For educational review.",
    pageWord: "Page"
  },
  te: {
    title: "AR Study Companion (ఏఆర్ స్టడీ కంపానియన్)",
    subtitle: "Premium Educational Study Guide (ప్రీమియం విద్యా గైడ్)",
    summaryTitle: "I. Executive Core Summary (ప్రధాన భావనల సారాంశం)",
    explanationTitle: "II. Detailed Explanation (లోతైన విశ్లేషణ మరియు వివరణ)",
    keyPointsTitle: "III. Key Learning takeaways (ముఖ్యమైన అభ్యాస పాయింట్లు)",
    definitionsTitle: "IV. Glossary & Terminology (కీలక పదకోశం & నిర్వచనాలు)",
    formulasTitle: "V. Formulas & Equations (సూత్రాలు & సమీకరణాలు)",
    diagramTitle: "VI. Structural Diagram Description (రేఖాచిత్రం మరియు ప్రవాహం)",
    arModelTitle: "VII. Recommended 3D Model (సహాయక 3D నమూనాలు)",
    quizTitle: "VIII. Knowledge Assessment (జ్ఞాన పరీక్ష క్విజ్)",
    footerText: "AR Study Companion AI. For educational study guide.",
    pageWord: "Page"
  }
};

export function generatePDF(result: ScanAnalysisResult, languageCode: string = "en"): void {
  // Safe validation of input
  if (!result || !result.topic) {
    console.error("No valid result available for PDF generation.");
    return;
  }

  const activeLang = PDF_TRANSLATIONS[languageCode] || PDF_TRANSLATIONS["en"];
  
  // Create jsPDF instance in portrait A4 mode
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // A4 is 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // A4 is 297mm
  const margin = 20;
  const contentWidth = pageWidth - (margin * 2); // 170mm

  let yOffset = 25; // Continuous coordinate tracker
  let currentPage = 1;

  // Draw Header Decoration line & Running header
  const drawRunningHeader = () => {
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(110, 120, 130);
    doc.text(activeLang.title, margin, 12);
    doc.text(`${activeLang.subtitle}`, pageWidth - margin, 12, { align: "right" });
    doc.setDrawColor(220, 226, 230);
    doc.setLineWidth(0.4);
    doc.line(margin, 14, pageWidth - margin, 14);
  };

  // Draw Running Footer
  const drawRunningFooter = (pageNum: number) => {
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(140, 150, 160);
    doc.setDrawColor(220, 226, 230);
    doc.setLineWidth(0.4);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    
    doc.text(activeLang.footerText, margin, pageHeight - 10);
    doc.text(`${activeLang.pageWord} ${pageNum}`, pageWidth - margin, pageHeight - 10, { align: "right" });
  };

  // Helper function to safely wrap and add multiline text with page overflow support
  const addWrappedText = (text: string, fontSize: number = 10, fontStyle: "normal" | "italic" | "bold" = "normal", color: [number, number, number] = [40, 48, 60], bottomSpacing: number = 6) => {
    doc.setFont("Helvetica", fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);

    const splitText = doc.splitTextToSize(text, contentWidth);
    const textHeight = splitText.length * (fontSize * 0.45); // approximate line height

    // Check if we need a new page before writing
    if (yOffset + textHeight > pageHeight - 20) {
      drawRunningFooter(currentPage);
      doc.addPage();
      currentPage++;
      drawRunningHeader();
      yOffset = 25;
      
      // Reset font settings for the new page
      doc.setFont("Helvetica", fontStyle);
      doc.setFontSize(fontSize);
      doc.setTextColor(color[0], color[1], color[2]);
    }

    doc.text(splitText, margin, yOffset);
    yOffset += textHeight + bottomSpacing;
  };

  // Helper to draw a section divider banner with cyan left accent border
  const addSectionHeader = (title: string) => {
    // Check space for section header (approx 15mm height)
    if (yOffset + 18 > pageHeight - 20) {
      drawRunningFooter(currentPage);
      doc.addPage();
      currentPage++;
      drawRunningHeader();
      yOffset = 25;
    }

    // Left cyan accent border height
    doc.setFillColor(15, 118, 110); // Teal/Cyan accent color
    doc.rect(margin, yOffset, 3, 7, "F");

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42); // slate 900
    doc.text(title, margin + 5, yOffset + 5.5);
    yOffset += 11;
  };

  // First page running header init
  drawRunningHeader();

  // Document Title Topic
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(15, 118, 110); // Elegant Teal
  doc.text(result.topic, margin, yOffset + 5);
  yOffset += 11;

  // Display timestamp / reference
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139); // Gray
  const currentDate = new Date().toLocaleString();
  doc.text(`Generated: ${currentDate}  |  Language Profile: ${languageCode.toUpperCase()}`, margin, yOffset);
  yOffset += 8;

  // I. Executive Core Summary
  addSectionHeader(activeLang.summaryTitle);
  addWrappedText(result.summaryShort || "No summary available.", 10, "italic", [71, 85, 105], 8);

  // II. Academic Deep-Dive & Detailed Explanation
  addSectionHeader(activeLang.explanationTitle);
  const coreBodyText = result.summaryDetailed || result.summaryMedium || "No detailed explanation available.";
  addWrappedText(coreBodyText, 9.5, "normal", [51, 65, 85], 8);

  // III. Essential Learning Key Points
  if (result.keyPoints && result.keyPoints.length > 0) {
    addSectionHeader(activeLang.keyPointsTitle);
    result.keyPoints.forEach((point) => {
      // Draw standard bullet point icon nicely wrapped
      addWrappedText(`•   ${point}`, 9.5, "normal", [30, 41, 59], 2.5);
    });
    yOffset += 5; // spacing after keypoints block
  }

  // IV. Critical Glossary & Terminology (Definitions)
  if (result.definitions && result.definitions.length > 0) {
    addSectionHeader(activeLang.definitionsTitle);
    result.definitions.forEach((def) => {
      // Some definitions come as "Term: explanation" format
      const parts = def.split(":");
      if (parts.length >= 2) {
        const term = parts[0].trim();
        const definitionText = parts.slice(1).join(":").trim();
        
        // Render term in bold
        addWrappedText(`${term}:`, 9.5, "bold", [15, 118, 110], 1.5);
        // Render description in regular
        addWrappedText(definitionText, 9.5, "normal", [51, 65, 85], 4);
      } else {
        addWrappedText(def, 9.5, "normal", [51, 65, 85], 4);
      }
    });
    yOffset += 5;
  }

  // V. Formulas & Equations
  if (result.formulas && result.formulas.length > 0) {
    addSectionHeader(activeLang.formulasTitle);
    
    // Highlighted formula display card block style
    result.formulas.forEach((formula) => {
      // Check space
      if (yOffset + 12 > pageHeight - 20) {
        drawRunningFooter(currentPage);
        doc.addPage();
        currentPage++;
        drawRunningHeader();
        yOffset = 25;
      }
      
      doc.setFillColor(248, 250, 252); // light slate background
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      
      const wrappedLines = doc.splitTextToSize(formula, contentWidth - 10);
      const rowHeight = wrappedLines.length * 5 + 6;
      
      doc.rect(margin, yOffset, contentWidth, rowHeight, "FD");
      
      // Render text inside the formula card
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(wrappedLines, margin + 5, yOffset + 5.5);
      yOffset += rowHeight + 4;
    });
    yOffset += 3;
  }

  // VI. Structural Diagram & Description
  if (result.diagramDescription || (result.flowchart && result.flowchart.length > 0)) {
    addSectionHeader(activeLang.diagramTitle);
    
    if (result.diagramDescription) {
      addWrappedText(result.diagramDescription, 9.5, "italic", [71, 85, 105], 6);
    }

    if (result.flowchart && result.flowchart.length > 0) {
      // Build a clean ASCII step transition roadmap
      const steps = result.flowchart.join("  →  ");
      addWrappedText(`Study Roadmap:\n${steps}`, 9.5, "bold", [15, 118, 110], 6);
    }
    yOffset += 4;
  }

  // VII. Supporting Holographic model recommendation
  if (result.arModel) {
    addSectionHeader(activeLang.arModelTitle);
    addWrappedText(`Interactive 3D AR Projection: "${result.arModel}"`, 10, "bold", [13, 148, 136], 1.5);
    addWrappedText("Scan or interact with this model to observe structural dynamics in live interactive study mode.", 9, "normal", [100, 116, 139], 6);
    yOffset += 4;
  }

  // VIII. Interactive Topic Quiz (Assessments)
  if (result.quiz && result.quiz.length > 0) {
    addSectionHeader(activeLang.quizTitle);
    result.quiz.forEach((q, idx) => {
      // Safe check space for Question container
      if (yOffset + 35 > pageHeight - 20) {
        drawRunningFooter(currentPage);
        doc.addPage();
        currentPage++;
        drawRunningHeader();
        yOffset = 25;
      }

      // 1. Question title
      addWrappedText(`Q${idx + 1}. ${q.question}`, 10, "bold", [15, 23, 42], 3);

      // 2. MCQ Options
      q.options.forEach((opt, optIdx) => {
        const isCorrect = optIdx === q.correctOptionIndex;
        const bulletChar = String.fromCharCode(65 + optIdx); // A, B, C, D
        const prefix = isCorrect ? `[✔] ${bulletChar}. ` : `[ ] ${bulletChar}. `;
        const optColor: [number, number, number] = isCorrect ? [13, 148, 136] : [71, 85, 105];
        addWrappedText(`${prefix}${opt}`, 9.5, isCorrect ? "bold" : "normal", optColor, 2);
      });

      // 3. Explanation text
      if (q.explanation) {
        addWrappedText(`Explanation: ${q.explanation}`, 8.5, "italic", [100, 116, 139], 6);
      } else {
        yOffset += 4;
      }
    });
  }

  // Finalize document page count and footer
  drawRunningFooter(currentPage);

  // Trigger download instantly in browser frame
  const safeFileName = result.topic.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  doc.save(`${safeFileName}_study_guide.pdf`);
}
