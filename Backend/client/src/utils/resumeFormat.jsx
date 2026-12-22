const sectionAliases = new Map([
  ['resumo', 'Resumo'],
  ['resumo profissional', 'Resumo Profissional'],
  ['perfil profissional', 'Resumo Profissional'],
  ['competencias e idiomas', 'Competências e Idiomas'],
  ['hard skills', 'Hard Skills'],
  ['soft skills', 'Soft Skills'],
  ['competencias', 'Competências / Skills'],
  ['competencias skills', 'Competências / Skills'],
  ['skills', 'Competências / Skills'],
  ['experiencia', 'Experiência Profissional'],
  ['experiencia profissional', 'Experiência Profissional'],
  ['formacao academica', 'Formação Acadêmica'],
  ['formacao', 'Formação / Projetos'],
  ['formacao projetos', 'Formação / Projetos'],
  ['educacao', 'Formação / Projetos'],
  ['projetos', 'Formação / Projetos'],
  ['certificacoes', 'Certificações'],
  ['idiomas', 'Idiomas'],
  ['cursos complementares', 'Cursos Complementares'],
  ['cursos', 'Cursos'],
]);

function getSectionHeading(line) {
  const normalized = line
    .replace(/^#+\s*/, '')
    .replace(/:$/, '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  return sectionAliases.get(normalized);
}

export function parseResume(text) {
  const intro = [];
  const sections = [];
  let activeSection = null;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    const heading = line && getSectionHeading(line);
    if (heading) {
      activeSection = { title: heading, lines: [] };
      sections.push(activeSection);
    } else if (activeSection) {
      activeSection.lines.push(rawLine);
    } else {
      intro.push(rawLine);
    }
  }

  if (sections.length === 0 && intro.some((line) => line.trim())) {
    sections.push({ title: 'Currículo Profissional', lines: intro.splice(0) });
  }

  return {
    intro: intro.map((line) => line.trim()).filter(Boolean),
    sections: sections.map((section) => ({
      ...section,
      lines: section.lines.map((line) => line.trim()),
    })),
  };
}

function stripBullet(line) {
  return line.replace(/^[•*–-]\s*/, '').trim();
}

function splitPeriodSuffix(value) {
  const year = String.raw`(?:19|20)\d{2}`;
  const month = String.raw`(?:jan|feb|fev|mar|apr|abr|may|mai|jun|jul|aug|ago|sep|set|oct|out|nov|dec|dez)\w*\.?`;
  const date = String.raw`(?:${year}|\d{1,2}\/\d{4}|${month}(?:\s+de)?\s+${year})`;
  const periodPattern = new RegExp(
    `(${date}\\s*(?:[-–—]|até|to)\\s*(?:${date}|atual|presente|present|current|now))$`,
    'i',
  );
  const match = value.match(periodPattern);
  if (!match) return { text: value, period: '' };
  return {
    text: value.slice(0, match.index).trim(),
    period: match[1].trim(),
  };
}

function isExperienceHeading(line) {
  const { text } = splitPeriodSuffix(stripBullet(line));
  return text.length <= 140 && /^[^|]+\|\s*[^|]+$/.test(text);
}

function isPeriodLine(line) {
  if (line.length > 100) return false;
  const hasDate = /\b(?:19|20)\d{2}\b|\b\d{1,2}\/\d{4}\b|\b(?:jan|feb|fev|mar|apr|abr|may|mai|jun|jul|aug|ago|sep|set|oct|out|nov|dec|dez)\w*\.?\b/i.test(line);
  const hasRange = /[-–—]|\b(?:até|to|present|presente|atual)\b/i.test(line);
  return hasDate && hasRange;
}

export function parseExperienceEntries(lines) {
  const entries = [];
  let activeEntry = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (isExperienceHeading(line)) {
      if (activeEntry) entries.push(activeEntry);
      const { text, period } = splitPeriodSuffix(stripBullet(line));
      activeEntry = { title: text, period, details: [] };
    } else {
      if (!activeEntry) activeEntry = { title: '', period: '', details: [] };
      activeEntry.details.push(stripBullet(line));
    }
  }
  if (activeEntry) entries.push(activeEntry);

  return entries.map(({ title, period: headingPeriod, details }) => {
    const periodIndex = details.findIndex(isPeriodLine);
    const period = periodIndex >= 0 ? details[periodIndex] : headingPeriod;
    const narrative = details
      .filter((_, index) => index !== periodIndex)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    return { title, period, narrative };
  });
}

export function parseEducationEntries(lines) {
  const entries = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (current) {
        entries.push(current);
        current = null;
      }
      continue;
    }

    if (!current) {
      current = { title: line, period: '', details: [] };
      continue;
    }

    if (!current.period && isPeriodLine(line)) {
      current.period = line;
      continue;
    }

    current.details.push(stripBullet(line));
  }

  if (current) entries.push(current);
  return entries;
}

export async function downloadResumePdf(text, personalInfo = {}) {
  const { jsPDF } = await import('jspdf');
  const { intro, sections } = parseResume(text);
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 51;
  const contentWidth = pageWidth - margin * 2;
  const colors = {
    accent: [185, 28, 28],
    heading: [15, 23, 42],
    body: [51, 65, 85],
    muted: [71, 85, 105],
    rule: [203, 213, 225],
  };
  let y = 69;

  function ensureSpace(height) {
    if (y + height > pageHeight - 50) {
      pdf.addPage();
      y = margin;
    }
  }

  function writeText(value, {
    size = 10,
    bold = false,
    color = colors.body,
    x = margin,
    width = contentWidth,
    lineHeight = 14,
    after = 0,
  } = {}) {
    if (!value) return;
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    const lines = pdf.splitTextToSize(value, width);
    for (const line of lines) {
      ensureSpace(lineHeight);
      pdf.text(line, x, y);
      y += lineHeight;
    }
    y += after;
  }

  const name = personalInfo.fullName?.trim() || intro[0] || 'Currículo';
  const contact = [
    personalInfo.phone?.trim(),
    personalInfo.email?.trim(),
    personalInfo.location?.trim(),
    personalInfo.linkedin?.trim() && `LinkedIn: ${personalInfo.linkedin.trim()}`,
    personalInfo.github?.trim() && `GitHub: ${personalInfo.github.trim()}`,
    personalInfo.portfolio?.trim() && `Portfólio: ${personalInfo.portfolio.trim()}`,
  ].filter(Boolean);
  writeText(name || 'Currículo', { size: 20, bold: true, color: colors.heading, lineHeight: 24 });
  y = Math.max(y, 86);
  contact.forEach((line) => writeText(line, { size: 10, color: colors.muted, lineHeight: 17 }));
  const headerRuleY = Math.max(113, y - 8);
  pdf.setFillColor(...colors.accent);
  pdf.rect(margin, headerRuleY, contentWidth, 1.5, 'F');
  y = headerRuleY + 28;

  function writeEntryHeading(title, period = '') {
    const size = 11;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(size);
    pdf.setTextColor(...colors.heading);
    const periodWidth = period ? pdf.getTextWidth(period) + 10 : 0;
    const titleLines = pdf.splitTextToSize(title, contentWidth - periodWidth);
    if (!titleLines.length) return;
    ensureSpace(15);
    pdf.text(titleLines[0], margin, y);
    if (period) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(...colors.muted);
      pdf.text(period, pageWidth - margin, y, { align: 'right' });
    }
    y += 15;
    titleLines.slice(1).forEach((line) => writeText(line, { size, bold: true, color: colors.heading, lineHeight: 15 }));
  }

  for (const section of sections) {
    ensureSpace(40);
    y += 8;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.setTextColor(...colors.accent);
    pdf.text(section.title.toUpperCase(), margin, y);
    y += 7;
    pdf.setDrawColor(...colors.rule);
    pdf.setLineWidth(0.75);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 17;

    if (section.title === 'Experiência Profissional') {
      for (const experience of parseExperienceEntries(section.lines)) {
        if (experience.title) writeEntryHeading(experience.title, experience.period);
        if (experience.narrative) writeText(experience.narrative, { size: 10, lineHeight: 14, after: 7 });
      }
    } else if (section.title === 'Formação Acadêmica') {
      for (const education of parseEducationEntries(section.lines)) {
        if (education.title) writeEntryHeading(education.title, education.period);
        if (education.details.length) {
          writeText(education.details.join(' '), { size: 10, lineHeight: 14, after: 7 });
        }
      }
    } else {
      for (const line of section.lines) {
        if (!line) {
          y += 5;
          continue;
        }
        const bullet = line.match(/^[•*–-]\s*(.+)$/);
        if (bullet) {
          ensureSpace(14);
          pdf.setFillColor(...colors.accent);
          pdf.circle(margin + 3, y - 3, 1.5, 'F');
          writeText(bullet[1], { x: margin + 14, width: contentWidth - 14, after: 2 });
        } else {
            if (isPeriodLine(line)) {
              ensureSpace(14);
              pdf.setFont('helvetica', 'normal');
              pdf.setFontSize(9);
              pdf.setTextColor(...colors.muted);
              pdf.text(line, pageWidth - margin, y, { align: 'right' });
              y += 14;
            } else {
              const { text: rowTitle, period } = splitPeriodSuffix(line);
              if (rowTitle && period) {
            writeEntryHeading(rowTitle, period);
              } else {
                writeText(line, { after: 2 });
              }
          }
        }
      }
    }
    y += 5;
  }

  const pageCount = pdf.internal.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(...colors.muted);
    pdf.text(`${name || 'Currículo'}   Page ${page} of ${pageCount}`, margin, pageHeight - 34);
  }

  const safeName = name.replace(/[<>:"/\\|?*]/g, '').trim() || 'Curriculo';
  pdf.save(`${safeName}-curriculo-adaptado.pdf`);
}
