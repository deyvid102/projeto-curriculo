import { Plus, Trash2 } from 'lucide-react';

function Field({ label, value, onChange, type = 'text', placeholder = '', multiline = false, rows = 3, required = false }) {
  const controlClass = 'field';
  return (
    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
      {label}{required && <span className="ml-1 text-rose-500">*</span>}
      {multiline
        ? <textarea required={required} rows={rows} value={value || ''} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={`${controlClass} mt-1.5 resize-y`} />
        : <input required={required} type={type} value={value || ''} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={`${controlClass} mt-1.5`} />}
    </label>
  );
}

function RecordSection({ title, description, records, fields, onAdd, onChange, onRemove, addLabel }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6 dark:border-white/10 dark:bg-[#191c28]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-1 text-xs leading-5 text-muted dark:text-slate-400">{description}</p>
        </div>
        <button type="button" onClick={onAdd} className="flex shrink-0 items-center gap-1 rounded-lg border border-brand/20 px-2.5 py-2 text-xs font-semibold text-brand hover:bg-brand/5 dark:border-brand/30 dark:hover:bg-brand/10">
          <Plus size={14} /> {addLabel}
        </button>
      </div>
      {records.length > 0
        ? <div className="space-y-4">{records.map((record, index) => (
          <div key={`${title}-${index}`} className="rounded-xl border border-slate-200/70 p-4 dark:border-white/10">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{title} {index + 1}</span>
              <button type="button" onClick={() => onRemove(index)} aria-label={`Remover ${title.toLowerCase()} ${index + 1}`} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-400/10"><Trash2 size={15} /></button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {fields.map((field) => (
                <div key={field.name} className={field.fullWidth ? 'sm:col-span-2' : ''}>
                  <Field
                    label={field.label}
                    value={record[field.name]}
                    onChange={(value) => onChange(index, field.name, value)}
                    type={field.type}
                    placeholder={field.placeholder}
                    multiline={field.multiline}
                    rows={field.rows}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}</div>
        : <p className="rounded-lg border border-dashed border-slate-200 py-5 text-center text-xs text-muted dark:border-white/10 dark:text-slate-400">Nenhum item cadastrado.</p>}
    </section>
  );
}

export default function ResumeForm({ resumeData, onChange }) {
  const personalInfo = resumeData.personalInfo || {};

  function updatePersonalInfo(field, value) {
    onChange({
      ...resumeData,
      personalInfo: { ...personalInfo, [field]: value },
    });
  }

  function updateRecord(section, index, field, value) {
    onChange({
      ...resumeData,
      [section]: resumeData[section].map((record, recordIndex) => (
        recordIndex === index ? { ...record, [field]: value } : record
      )),
    });
  }

  function addRecord(section, emptyRecord) {
    onChange({ ...resumeData, [section]: [...resumeData[section], emptyRecord] });
  }

  function removeRecord(section, index) {
    onChange({
      ...resumeData,
      [section]: resumeData[section].filter((_, recordIndex) => recordIndex !== index),
    });
  }

  function updateSkillList(section, value) {
    onChange({
      ...resumeData,
      [section]: value.split(/\r?\n/).map((skill) => skill.trim()).filter(Boolean),
    });
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6 dark:border-white/10 dark:bg-[#191c28]">
        <div className="mb-4">
          <h3 className="font-semibold">Dados pessoais e contato</h3>
          <p className="mt-1 text-xs leading-5 text-muted dark:text-slate-400">Essas informações serão mantidas no currículo adaptado.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome completo" value={personalInfo.fullName} onChange={(value) => updatePersonalInfo('fullName', value)} placeholder="Seu nome" required />
          <Field label="E-mail" value={personalInfo.email} onChange={(value) => updatePersonalInfo('email', value)} type="email" placeholder="voce@email.com" />
          <Field label="Telefone" value={personalInfo.phone} onChange={(value) => updatePersonalInfo('phone', value)} type="tel" placeholder="+55 (00) 00000-0000" />
          <Field label="Localidade" value={personalInfo.location} onChange={(value) => updatePersonalInfo('location', value)} placeholder="Cidade, Estado" />
          <Field label="LinkedIn" value={personalInfo.linkedin} onChange={(value) => updatePersonalInfo('linkedin', value)} type="url" placeholder="https://linkedin.com/in/..." />
          <Field label="GitHub" value={personalInfo.github} onChange={(value) => updatePersonalInfo('github', value)} type="url" placeholder="https://github.com/..." />
          <div className="sm:col-span-2">
            <Field label="Portfólio ou outra rede" value={personalInfo.portfolio} onChange={(value) => updatePersonalInfo('portfolio', value)} type="url" placeholder="https://..." />
          </div>
          <div className="sm:col-span-2">
            <Field label="Resumo profissional" value={resumeData.summary} onChange={(value) => onChange({ ...resumeData, summary: value })} multiline rows={4} placeholder="Apresente sua trajetória, especialidades e principais resultados comprovados." />
          </div>
        </div>
      </section>

      <RecordSection
        title="Experiência profissional"
        description="Cadastre cada cargo e descreva responsabilidades e resultados reais."
        records={resumeData.experience}
        addLabel="Adicionar experiência"
        onAdd={() => addRecord('experience', { role: '', company: '', startDate: '', endDate: '', description: '' })}
        onChange={(index, field, value) => updateRecord('experience', index, field, value)}
        onRemove={(index) => removeRecord('experience', index)}
        fields={[
          { name: 'role', label: 'Cargo', placeholder: 'Ex.: Analista de suporte' },
          { name: 'company', label: 'Empresa', placeholder: 'Nome da empresa' },
          { name: 'startDate', label: 'Data de início', placeholder: 'MM/AAAA' },
          { name: 'endDate', label: 'Data de término', placeholder: 'MM/AAAA ou Atual' },
          { name: 'description', label: 'Atividades e resultados', placeholder: 'Descreva atividades, entregas e métricas verificáveis.', multiline: true, rows: 4, fullWidth: true },
        ]}
      />

      <RecordSection
        title="Formação acadêmica"
        description="Inclua cursos técnicos, graduação, pós-graduação e outras formações."
        records={resumeData.education}
        addLabel="Adicionar formação"
        onAdd={() => addRecord('education', { degree: '', institution: '', startDate: '', endDate: '', description: '' })}
        onChange={(index, field, value) => updateRecord('education', index, field, value)}
        onRemove={(index) => removeRecord('education', index)}
        fields={[
          { name: 'degree', label: 'Curso ou formação', placeholder: 'Nome do curso' },
          { name: 'institution', label: 'Instituição', placeholder: 'Nome da instituição' },
          { name: 'startDate', label: 'Data de início', placeholder: 'MM/AAAA' },
          { name: 'endDate', label: 'Conclusão', placeholder: 'MM/AAAA ou Em andamento' },
          { name: 'description', label: 'Detalhes (opcional)', placeholder: 'Ênfase, atividades ou projetos relevantes.', multiline: true, rows: 3, fullWidth: true },
        ]}
      />

      <RecordSection
        title="Cursos e certificações"
        description="Adicione cursos, certificações e treinamentos relevantes."
        records={resumeData.courses}
        addLabel="Adicionar curso"
        onAdd={() => addRecord('courses', { name: '', institution: '' })}
        onChange={(index, field, value) => updateRecord('courses', index, field, value)}
        onRemove={(index) => removeRecord('courses', index)}
        fields={[
          { name: 'name', label: 'Curso ou certificação', placeholder: 'Nome' },
          { name: 'institution', label: 'Instituição', placeholder: 'Organização emissora' },
        ]}
      />

      <section className="grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6 dark:border-white/10 dark:bg-[#191c28]">
          <h3 className="font-semibold">Hard skills</h3>
          <p className="mb-3 mt-1 text-xs leading-5 text-muted dark:text-slate-400">Competências técnicas, ferramentas e tecnologias; uma por linha.</p>
          <Field label="Competências técnicas" value={resumeData.hardSkills.join('\n')} onChange={(value) => updateSkillList('hardSkills', value)} multiline rows={6} placeholder={'Suporte técnico\nRedes\nZabbix'} />
        </section>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6 dark:border-white/10 dark:bg-[#191c28]">
          <h3 className="font-semibold">Soft skills</h3>
          <p className="mb-3 mt-1 text-xs leading-5 text-muted dark:text-slate-400">Competências comportamentais comprováveis; uma por linha.</p>
          <Field label="Competências comportamentais" value={resumeData.softSkills.join('\n')} onChange={(value) => updateSkillList('softSkills', value)} multiline rows={6} placeholder={'Comunicação\nResolução de problemas\nTrabalho em equipe'} />
        </section>
      </section>

      <RecordSection
        title="Idiomas"
        description="Informe o idioma e o nível de proficiência."
        records={resumeData.languages}
        addLabel="Adicionar idioma"
        onAdd={() => addRecord('languages', { name: '', proficiency: '' })}
        onChange={(index, field, value) => updateRecord('languages', index, field, value)}
        onRemove={(index) => removeRecord('languages', index)}
        fields={[
          { name: 'name', label: 'Idioma', placeholder: 'Ex.: Inglês' },
          { name: 'proficiency', label: 'Nível', placeholder: 'Ex.: Intermediário' },
        ]}
      />
    </div>
  );
}
