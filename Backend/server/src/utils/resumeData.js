const personalInfoFields = {
  fullName: { label: 'Nome completo', maxLength: 160, required: true },
  phone: { label: 'Telefone', maxLength: 60 },
  email: { label: 'E-mail', maxLength: 200 },
  location: { label: 'Localidade', maxLength: 160 },
  linkedin: { label: 'LinkedIn', maxLength: 300 },
  github: { label: 'GitHub', maxLength: 300 },
  portfolio: { label: 'Portfólio', maxLength: 300 },
};

const recordFields = {
  education: {
    label: 'Formação',
    maxItems: 20,
    fields: {
      degree: { label: 'Curso ou formação', maxLength: 200 },
      institution: { label: 'Instituição', maxLength: 200 },
      startDate: { label: 'Início da formação', maxLength: 40 },
      endDate: { label: 'Fim da formação', maxLength: 40 },
      description: { label: 'Descrição da formação', maxLength: 2000 },
    },
  },
  experience: {
    label: 'Experiência profissional',
    maxItems: 30,
    fields: {
      role: { label: 'Cargo', maxLength: 200 },
      company: { label: 'Empresa', maxLength: 200 },
      startDate: { label: 'Início da experiência', maxLength: 40 },
      endDate: { label: 'Fim da experiência', maxLength: 40 },
      description: { label: 'Descrição da experiência', maxLength: 5000 },
    },
  },
  courses: {
    label: 'Cursos',
    maxItems: 30,
    fields: {
      name: { label: 'Nome do curso', maxLength: 200 },
      institution: { label: 'Instituição do curso', maxLength: 200 },
    },
  },
  languages: {
    label: 'Idiomas',
    maxItems: 20,
    fields: {
      name: { label: 'Idioma', maxLength: 100 },
      proficiency: { label: 'Nível do idioma', maxLength: 100 },
    },
  },
};

function invalid(message) {
  const error = new Error(message);
  error.statusCode = 400;
  throw error;
}

function normalizeString(value, label, maxLength, required = false) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') invalid(`${label} deve ser um texto.`);
  const normalized = value.trim();
  if (required && !normalized) invalid(`${label} é obrigatório.`);
  if (normalized.length > maxLength) invalid(`${label} excede o limite de ${maxLength} caracteres.`);
  return normalized;
}

function normalizeRecords(value, config) {
  if (value === undefined) value = [];
  if (!Array.isArray(value)) invalid(`${config.label} deve ser uma lista.`);
  if (value.length > config.maxItems) invalid(`${config.label} aceita no máximo ${config.maxItems} itens.`);

  return value.map((record, index) => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      invalid(`O item ${index + 1} de ${config.label} é inválido.`);
    }
    return Object.fromEntries(
      Object.entries(config.fields).map(([field, rules]) => [
        field,
        normalizeString(record[field], `${rules.label} (${index + 1})`, rules.maxLength),
      ]),
    );
  }).filter((record) => Object.values(record).some(Boolean));
}

function normalizeSkills(value, label) {
  if (value === undefined) value = [];
  if (!Array.isArray(value)) invalid(`${label} deve ser uma lista.`);
  if (value.length > 60) invalid(`${label} aceita no máximo 60 itens.`);
  return value.map((skill, index) => normalizeString(skill, `${label} (${index + 1})`, 100))
    .filter(Boolean);
}

export function normalizeResumeData(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    invalid('Preencha os dados do currículo.');
  }

  const sourcePersonalInfo = value.personalInfo || {};
  if (typeof sourcePersonalInfo !== 'object' || Array.isArray(sourcePersonalInfo)) {
    invalid('Os dados pessoais do currículo são inválidos.');
  }
  const personalInfo = Object.fromEntries(
    Object.entries(personalInfoFields).map(([field, rules]) => [
      field,
      normalizeString(sourcePersonalInfo[field], rules.label, rules.maxLength, rules.required),
    ]),
  );
  const summary = normalizeString(value.summary, 'O resumo profissional', 30000);
  const education = normalizeRecords(value.education, recordFields.education);
  const experience = normalizeRecords(value.experience, recordFields.experience);
  const courses = normalizeRecords(value.courses, recordFields.courses);
  const hardSkills = normalizeSkills(value.hardSkills, 'Hard skills');
  const softSkills = normalizeSkills(value.softSkills, 'Soft skills');
  const languages = normalizeRecords(value.languages, recordFields.languages);

  if (!summary && !education.length && !experience.length && !courses.length
    && !hardSkills.length && !softSkills.length && !languages.length) {
    invalid('Preencha o resumo ou ao menos uma seção do currículo além dos dados pessoais.');
  }

  return {
    personalInfo,
    summary,
    education,
    experience,
    courses,
    hardSkills,
    softSkills,
    languages,
  };
}

function dateRange(startDate, endDate) {
  if (startDate && endDate) return `${startDate} – ${endDate}`;
  return startDate || endDate;
}

function formatRecordHeading(primary, secondary) {
  return [primary, secondary].filter(Boolean).join(' | ');
}

function formatRecord(heading, date, detail) {
  return [
    heading,
    date,
    detail,
  ].filter(Boolean).join('\n');
}

function formatSection(title, content) {
  return content ? `${title}\n${content}` : '';
}

export function formatResumeData(resume) {
  const { personalInfo, summary, education, experience, courses, hardSkills, softSkills, languages } = resume;
  const contact = [
    personalInfo.phone,
    personalInfo.email,
    personalInfo.location,
    personalInfo.linkedin && `LinkedIn: ${personalInfo.linkedin}`,
    personalInfo.github && `GitHub: ${personalInfo.github}`,
    personalInfo.portfolio && `Portfólio: ${personalInfo.portfolio}`,
  ].filter(Boolean);
  const sections = [
    formatSection('RESUMO', summary),
    formatSection('FORMAÇÃO ACADÊMICA', education.map((item) => formatRecord(
      formatRecordHeading(item.degree, item.institution),
      dateRange(item.startDate, item.endDate),
      item.description,
    )).filter(Boolean).join('\n\n')),
    formatSection('EXPERIÊNCIA PROFISSIONAL', experience.map((item) => formatRecord(
      formatRecordHeading(item.role, item.company),
      dateRange(item.startDate, item.endDate),
      item.description,
    )).filter(Boolean).join('\n\n')),
    formatSection('CURSOS COMPLEMENTARES', courses.map((item) => formatRecord(
      formatRecordHeading(item.name, item.institution),
      '',
      '',
    )).filter(Boolean).join('\n\n')),
    formatSection('HARD SKILLS', hardSkills.map((skill) => `- ${skill}`).join('\n')),
    formatSection('SOFT SKILLS', softSkills.map((skill) => `- ${skill}`).join('\n')),
    formatSection('IDIOMAS', languages.map((language) => (
      `- ${[language.name, language.proficiency].filter(Boolean).join(' — ')}`
    )).join('\n')),
  ].filter(Boolean);
  const text = [personalInfo.fullName, ...contact, ...sections].join('\n\n').trim();
  if (text.length > 30000) invalid('O currículo completo excede o limite de 30.000 caracteres.');
  return text;
}

