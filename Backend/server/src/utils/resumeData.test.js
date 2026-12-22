import assert from 'node:assert/strict';
import test from 'node:test';
import { formatResumeData, normalizeResumeData } from './resumeData.js';

test('normalizes structured resume sections and formats them in a stable order', () => {
  const resume = normalizeResumeData({
    personalInfo: {
      fullName: '  Ana Silva  ',
      email: 'ana@example.com',
      linkedin: 'https://linkedin.com/in/ana',
    },
    summary: '  Profissional de tecnologia.  ',
    experience: [{
      role: 'Analista de suporte',
      company: 'Empresa A',
      location: 'São Paulo',
      startDate: '01/2022',
      endDate: 'Atual',
      description: 'Atendimento técnico.',
    }],
    education: [{ degree: 'Sistemas de Informação', institution: 'Universidade', location: 'Recife' }],
    courses: [{
      name: 'Docker',
      institution: 'Udemy',
      completionDate: '2024',
      description: 'Conteúdo antigo.',
    }],
    hardSkills: ['Redes', '  Linux  ', ''],
    softSkills: ['Comunicação'],
    languages: [{ name: 'Inglês', proficiency: 'Intermediário' }],
  });

  const formatted = formatResumeData(resume);
  assert.match(formatted, /^Ana Silva\n\nana@example\.com/m);
  assert.ok(formatted.indexOf('RESUMO') < formatted.indexOf('FORMAÇÃO ACADÊMICA'));
  assert.ok(formatted.indexOf('FORMAÇÃO ACADÊMICA') < formatted.indexOf('EXPERIÊNCIA PROFISSIONAL'));
  assert.match(formatted, /Analista de suporte \| Empresa A\n01\/2022 – Atual/);
  assert.match(formatted, /CURSOS COMPLEMENTARES\nDocker \| Udemy/);
  assert.doesNotMatch(formatted, /São Paulo|Recife|2024|Conteúdo antigo/);
  assert.match(formatted, /HARD SKILLS\n- Redes\n- Linux/);
  assert.match(formatted, /IDIOMAS\n- Inglês — Intermediário/);
});

test('omits empty repeating records and rejects a resume without a full name', () => {
  const resume = normalizeResumeData({
    personalInfo: { fullName: 'Pessoa Exemplo' },
    experience: [{ role: '', company: '', location: '', startDate: '', endDate: '', description: '' }],
    summary: 'Resumo válido.',
  });

  assert.equal(resume.experience.length, 0);
  assert.throws(
    () => normalizeResumeData({ personalInfo: {}, summary: 'Resumo válido.' }),
    (error) => error.statusCode === 400 && /Nome completo/.test(error.message),
  );
});
