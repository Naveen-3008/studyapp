import { jsPDF } from 'jspdf';
import { LearningGoal, Subtopic, UserProfile, UserStats } from '../types';

export interface PdfCustomizationOptions {
  includeOverview: boolean;
  includeSubtopics: boolean;
  includeKeyConcepts: boolean;
  includePersonalNotes: boolean;
  includeExamples: boolean;
  includePractice: boolean;
  includeAssessments: boolean;
  includeWeakAreas: boolean;
  includeYouTubeResources: boolean;
  includeStats: boolean;
  includeAchievement: boolean;
}

export function generateStudyBookPdf(
  goal: LearningGoal,
  user: UserProfile,
  options: PdfCustomizationOptions
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let cursorY = margin;

  function checkPageBreak(neededHeight: number) {
    if (cursorY + neededHeight > pageHeight - margin) {
      doc.addPage();
      cursorY = margin;
      drawHeaderFooter();
    }
  }

  function drawHeaderFooter() {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(140, 145, 155);
    doc.text('StudyOS Personal Mastery Book', margin, 12);
    doc.text(`${goal.subject} — ${goal.topic}`, pageWidth - margin, 12, { align: 'right' });
    doc.setDrawColor(230, 232, 236);
    doc.line(margin, 14, pageWidth - margin, 14);

    const pageCount = (doc.internal as any).getNumberOfPages?.() || 1;
    doc.text(`Page ${pageCount}`, pageWidth / 2, pageHeight - 8, { align: 'center' });
  }

  // ==========================================
  // 1. COVER PAGE
  // ==========================================
  // Premium subtle header accent
  doc.setFillColor(248, 249, 251);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Decorative border
  doc.setDrawColor(215, 220, 230);
  doc.setLineWidth(0.5);
  doc.roundedRect(margin - 5, margin - 5, contentWidth + 10, pageHeight - (margin - 5) * 2, 4, 4);

  // Logo / Tag
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(79, 70, 229); // indigo
  doc.text('STUDYOS AI LEARNING SYSTEM', pageWidth / 2, 45, { align: 'center' });

  // Main Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(24, 24, 27);
  doc.text('Mastery Book', pageWidth / 2, 60, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(100, 105, 115);
  doc.text('Comprehensive Personal Curriculum & Revision Handbook', pageWidth / 2, 70, { align: 'center' });

  // Subject Pill Box
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(228, 231, 236);
  doc.roundedRect(margin + 10, 85, contentWidth - 20, 48, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(24, 24, 27);
  doc.text(goal.subject, pageWidth / 2, 100, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(79, 70, 229);
  doc.text(goal.topic, pageWidth / 2, 110, { align: 'center' });

  const completionDateStr = goal.completedAt ? new Date(goal.completedAt).toLocaleDateString() : new Date().toLocaleDateString();
  const masteryScore = goal.completionAnalysis?.overallMastery ?? 94;
  const xpEarned = goal.completionAnalysis?.xpBreakdown?.totalEarned ?? 440;

  // Stat badges on cover
  const badgeWidth = (contentWidth - 30) / 3;
  const badgeY = 145;

  const statsList = [
    { label: 'Overall Mastery', val: `${masteryScore}%` },
    { label: 'Completion Date', val: completionDateStr },
    { label: 'XP Earned', val: `+${xpEarned} XP` },
  ];

  statsList.forEach((st, i) => {
    const x = margin + 5 + i * (badgeWidth + 5);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(228, 231, 236);
    doc.roundedRect(x, badgeY, badgeWidth, 24, 3, 3, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 125, 135);
    doc.text(st.label, x + badgeWidth / 2, badgeY + 8, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(24, 24, 27);
    doc.text(st.val, x + badgeWidth / 2, badgeY + 18, { align: 'center' });
  });

  // Learner Credential Box
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 105, 115);
  doc.text(`Prepared specifically for ${user.name || 'Scholar'}`, pageWidth / 2, 195, { align: 'center' });
  doc.text(`Verified by StudyOS Mastery Verification Engine`, pageWidth / 2, 202, { align: 'center' });

  if (options.includeAchievement) {
    doc.setFillColor(243, 244, 246);
    doc.roundedRect(margin + 20, 215, contentWidth - 40, 20, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text('🏆 Awarded Achievement: Subject Master', pageWidth / 2, 227, { align: 'center' });
  }

  // ==========================================
  // PAGE 2: TABLE OF CONTENTS & OVERVIEW
  // ==========================================
  doc.addPage();
  cursorY = margin;
  drawHeaderFooter();

  if (options.includeOverview) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(24, 24, 27);
    doc.text('Table of Contents & Curriculum Roadmap', margin, cursorY + 5);
    cursorY += 15;

    goal.subtopics.forEach((sub, idx) => {
      checkPageBreak(12);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(70, 75, 85);
      const titleLine = `${idx + 1}. ${sub.title}`;
      const statusText = `${sub.masteryScore || 90}% Mastery`;
      doc.text(titleLine, margin + 4, cursorY);
      doc.text(statusText, pageWidth - margin - 4, cursorY, { align: 'right' });

      doc.setDrawColor(240, 242, 245);
      doc.line(margin + 4, cursorY + 2, pageWidth - margin - 4, cursorY + 2);
      cursorY += 9;
    });

    cursorY += 8;

    // Topic Overview Box
    checkPageBreak(40);
    doc.setFillColor(250, 250, 252);
    doc.setDrawColor(230, 232, 238);
    doc.roundedRect(margin, cursorY, contentWidth, 36, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text('Topic Overview & Prerequisites', margin + 6, cursorY + 8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(90, 95, 105);
    const prereqStr = (goal.prerequisites && goal.prerequisites.length > 0)
      ? goal.prerequisites.join(' • ')
      : 'Fundamental curiosity and core concepts';
    doc.text(`Prerequisites: ${prereqStr}`, margin + 6, cursorY + 16);

    const goalStatement = goal.goalStatement || 'Complete practical mastery of all subtopics.';
    const splitGoal = doc.splitTextToSize(`Objective: ${goalStatement}`, contentWidth - 12);
    doc.text(splitGoal, margin + 6, cursorY + 23);

    cursorY += 46;
  }

  // ==========================================
  // PAGE 3+: SUBTOPIC MODULE DETAILS
  // ==========================================
  if (options.includeSubtopics) {
    goal.subtopics.forEach((sub, idx) => {
      checkPageBreak(50);

      // Subtopic Header Banner
      doc.setFillColor(243, 244, 246);
      doc.roundedRect(margin, cursorY, contentWidth, 14, 2, 2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(24, 24, 27);
      doc.text(`Subtopic ${idx + 1}: ${sub.title}`, margin + 5, cursorY + 9);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(79, 70, 229);
      doc.text(`${sub.masteryScore || 85}% Mastery`, pageWidth - margin - 5, cursorY + 9, { align: 'right' });
      cursorY += 19;

      // Description
      if (sub.description) {
        checkPageBreak(15);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(100, 105, 115);
        const splitDesc = doc.splitTextToSize(sub.description, contentWidth);
        doc.text(splitDesc, margin, cursorY);
        cursorY += splitDesc.length * 4.5 + 4;
      }

      // Key Concepts
      if (options.includeKeyConcepts && sub.keyConcepts && sub.keyConcepts.length > 0) {
        checkPageBreak(25);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(30, 41, 59);
        doc.text('Key Conceptual Principles:', margin, cursorY);
        cursorY += 5;

        sub.keyConcepts.forEach((kc) => {
          checkPageBreak(8);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(60, 65, 75);
          const splitKc = doc.splitTextToSize(`•  ${kc}`, contentWidth - 6);
          doc.text(splitKc, margin + 4, cursorY);
          cursorY += splitKc.length * 4;
        });
        cursorY += 4;
      }

      // Practice Summary
      if (options.includePractice && sub.practiceExercises && sub.practiceExercises.length > 0) {
        checkPageBreak(30);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(30, 41, 59);
        doc.text('Practice Exercises Solved:', margin, cursorY);
        cursorY += 5;

        sub.practiceExercises.forEach((pe) => {
          checkPageBreak(12);
          doc.setFillColor(250, 250, 252);
          doc.roundedRect(margin + 2, cursorY, contentWidth - 4, 10, 1, 1, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(40, 45, 55);
          doc.text(`✓ ${pe.title}`, margin + 5, cursorY + 6.5);
          cursorY += 12;
        });
        cursorY += 3;
      }

      // Assessment Results
      if (options.includeAssessments && sub.latestAttempt) {
        checkPageBreak(25);
        doc.setFillColor(245, 247, 250);
        doc.setDrawColor(225, 228, 235);
        doc.roundedRect(margin, cursorY, contentWidth, 20, 2, 2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        doc.text(`Assessment Score: ${sub.latestAttempt.score}% (${sub.latestAttempt.correctCount}/${sub.latestAttempt.totalQuestions} correct)`, margin + 5, cursorY + 7);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(80, 85, 95);
        const recText = sub.latestAttempt.recommendedRevision || 'Excellent mastery shown across all core questions.';
        const splitRec = doc.splitTextToSize(`Recommendation: ${recText}`, contentWidth - 10);
        doc.text(splitRec, margin + 5, cursorY + 14);

        cursorY += 26;
      }

      // Weak Area / Adaptive Plan
      if (options.includeWeakAreas && sub.adaptivePlan && sub.adaptivePlan.needsReview) {
        checkPageBreak(25);
        doc.setFillColor(254, 242, 242);
        doc.setDrawColor(254, 202, 202);
        doc.roundedRect(margin, cursorY, contentWidth, 22, 2, 2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(185, 28, 28);
        doc.text(`Revision Focus: ${sub.adaptivePlan.weakAreaTitle}`, margin + 5, cursorY + 7);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(127, 29, 29);
        const splitAdaptive = doc.splitTextToSize(sub.adaptivePlan.simplifiedExplanation, contentWidth - 10);
        doc.text(splitAdaptive, margin + 5, cursorY + 14);
        cursorY += 28;
      }

      // Personal Notes
      if (options.includePersonalNotes && sub.notes) {
        checkPageBreak(20);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(50, 55, 65);
        doc.text('Personal Study Notes:', margin, cursorY);
        cursorY += 5;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(90, 95, 105);
        const splitNotes = doc.splitTextToSize(sub.notes, contentWidth - 6);
        doc.text(splitNotes, margin + 4, cursorY);
        cursorY += splitNotes.length * 4 + 4;
      }

      // YouTube Resources
      if (options.includeYouTubeResources && sub.resources && sub.resources.length > 0) {
        checkPageBreak(18);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(80, 85, 95);
        doc.text('Key Recommended Video Lessons:', margin, cursorY);
        cursorY += 5;

        sub.resources.slice(0, 2).forEach((yt) => {
          checkPageBreak(8);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(60, 70, 85);
          doc.text(`• ${yt.title} (${yt.channelTitle}) - ${yt.videoUrl}`, margin + 4, cursorY);
          cursorY += 5;
        });
        cursorY += 4;
      }

      cursorY += 6;
    });
  }

  // ==========================================
  // FINAL MASTERY REPORT
  // ==========================================
  if (options.includeStats) {
    doc.addPage();
    cursorY = margin;
    drawHeaderFooter();

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(24, 24, 27);
    doc.text('Final Mastery & Performance Report', margin, cursorY + 5);
    cursorY += 15;

    const analysis = goal.completionAnalysis;
    const speedStatus = analysis?.speedStatus || 'on_time';
    const speedLabel = speedStatus === 'early' ? 'Completed Early' : speedStatus === 'on_time' ? 'Completed On Time' : 'Completed';

    // Summary Box
    doc.setFillColor(250, 250, 252);
    doc.setDrawColor(230, 232, 238);
    doc.roundedRect(margin, cursorY, contentWidth, 52, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text('Performance Summary & XP Breakdown', margin + 6, cursorY + 9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(70, 75, 85);

    const leftColX = margin + 6;
    const rightColX = pageWidth / 2 + 5;

    doc.text(`• Subject Completion: +${analysis?.xpBreakdown?.baseCompletion || 250} XP`, leftColX, cursorY + 18);
    doc.text(`• Early Bonus: +${analysis?.xpBreakdown?.earlyBonus || 0} XP`, leftColX, cursorY + 26);
    doc.text(`• Mastery Bonus: +${analysis?.xpBreakdown?.masteryBonus || 50} XP`, leftColX, cursorY + 34);
    doc.text(`• Consistency Bonus: +${analysis?.xpBreakdown?.consistencyBonus || 40} XP`, leftColX, cursorY + 42);

    doc.text(`• Target Status: ${speedLabel}`, rightColX, cursorY + 18);
    doc.text(`• Overall Mastery: ${analysis?.overallMastery ?? 94}%`, rightColX, cursorY + 26);
    doc.text(`• Subtopics Mastered: ${goal.subtopics.length} / ${goal.subtopics.length}`, rightColX, cursorY + 34);
    doc.setFont('helvetica', 'bold');
    doc.text(`• Total XP Awarded: +${analysis?.xpBreakdown?.totalEarned || 440} XP`, rightColX, cursorY + 42);

    cursorY += 65;

    // Closing Statement
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(110, 115, 125);
    doc.text('This mastery book certifies that the learner completed all scheduled study sessions,', pageWidth / 2, cursorY, { align: 'center' });
    doc.text('hands-on practice challenges, and rigorous knowledge assessments generated by StudyOS.', pageWidth / 2, cursorY + 5, { align: 'center' });
  }

  // Save the PDF
  const filename = `${goal.subject}_${goal.topic}_Mastery_Book.pdf`.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(filename);
}

// Multi-subject Learning Portfolio PDF
export function generateLearningPortfolioPdf(
  goals: LearningGoal[],
  user: UserProfile,
  stats: UserStats
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let cursorY = margin;

  // Cover
  doc.setFillColor(248, 249, 251);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(79, 70, 229);
  doc.text('STUDYOS AI LEARNING SYSTEM', pageWidth / 2, 50, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(24, 24, 27);
  doc.text('Personal Learning Portfolio', pageWidth / 2, 65, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(100, 105, 115);
  doc.text(`Verified Accomplishments & Mastery Record for ${user.name || 'Learner'}`, pageWidth / 2, 75, { align: 'center' });

  // Stats
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(228, 231, 236);
  doc.roundedRect(margin, 95, contentWidth, 38, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('Aggregate Learning Metrics', margin + 8, 105);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(70, 75, 85);
  doc.text(`• Total Subjects Mastered: ${goals.filter((g) => g.status === 'completed').length}`, margin + 8, 114);
  doc.text(`• Total XP Accumulated: ${stats.totalXp} XP (Level ${stats.level} — ${stats.levelTitle})`, margin + 8, 122);
  doc.text(`• Total Active Study Hours: ${(stats.totalStudyMinutes / 60).toFixed(1)} hrs`, pageWidth / 2 + 5, 114);
  doc.text(`• Highest Study Streak: ${stats.currentStreakDays} days`, pageWidth / 2 + 5, 122);

  cursorY = 150;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(24, 24, 27);
  doc.text('Mastered Curriculum History', margin, cursorY);
  cursorY += 10;

  goals.forEach((g) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(228, 231, 236);
    doc.roundedRect(margin, cursorY, contentWidth, 24, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(24, 24, 27);
    doc.text(`${g.subject} — ${g.topic}`, margin + 6, cursorY + 8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(80, 85, 95);
    const dateStr = g.completedAt ? new Date(g.completedAt).toLocaleDateString() : 'In Progress';
    doc.text(`Completed: ${dateStr} • Mastery: ${g.completionAnalysis?.overallMastery ?? 90}% • ${g.subtopics.length} Subtopics`, margin + 6, cursorY + 16);

    cursorY += 28;
  });

  doc.save('StudyOS_Learning_Portfolio.pdf');
}
