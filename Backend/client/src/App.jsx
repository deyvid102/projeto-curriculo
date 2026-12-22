import { useEffect, useState } from 'react';
import {
  AlertCircle, ArrowDownToLine, ArrowRight, BadgeCheck, BriefcaseBusiness, Check,
  ChevronDown, FileText, History, LoaderCircle, Moon, Plus, Save, Sparkles, Sun,
  Trash2, WandSparkles, X,
} from 'lucide-react';
import ResumeForm from './components/ResumeForm.jsx';
import { downloadResumePdf } from './utils/resumeFormat.jsx';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

function createEmptyResumeData() {
  return {
    personalInfo: {
      fullName: '',
      phone: '',
      email: '',
      location: '',
      linkedin: '',
      github: '',
      portfolio: '',
    },
    summary: '',
    education: [],
    experience: [],
    courses: [],
    hardSkills: [],
    softSkills: [],
    languages: [],
  };
}

function mergeResumeData(value) {
  const empty = createEmptyResumeData();
  return {
    ...empty,
    ...value,
    personalInfo: { ...empty.personalInfo, ...value?.personalInfo },
    summary: typeof value?.summary === 'string' ? value.summary : '',
    education: Array.isArray(value?.education)
      ? value.education.map(({ location, ...record }) => record)
      : [],
    experience: Array.isArray(value?.experience)
      ? value.experience.map(({ location, ...record }) => record)
      : [],
    courses: Array.isArray(value?.courses)
      ? value.courses.map(({ completionDate, description, ...record }) => record)
      : [],
    hardSkills: Array.isArray(value?.hardSkills) ? value.hardSkills : [],
    softSkills: Array.isArray(value?.softSkills) ? value.softSkills : [],
    languages: Array.isArray(value?.languages) ? value.languages : [],
  };
}

function loadResumeDraft() {
  try {
    const saved = localStorage.getItem('resumeDataDraft');
    if (saved) return mergeResumeData(JSON.parse(saved));
  } catch {
    localStorage.removeItem('resumeDataDraft');
  }

  const oldDraft = localStorage.getItem('resumeDraft');
  return oldDraft
    ? { ...createEmptyResumeData(), summary: oldDraft }
    : createEmptyResumeData();
}

function hasResumeDetails(resumeData) {
  const hasRecord = (records) => records.some((record) => (
    Object.values(record).some((value) => typeof value === 'string' && value.trim())
  ));
  return Boolean(
    resumeData.summary.trim()
    || hasRecord(resumeData.education)
    || hasRecord(resumeData.experience)
    || hasRecord(resumeData.courses)
    || resumeData.hardSkills.length
    || resumeData.softSkills.length
    || hasRecord(resumeData.languages),
  );
}

class ApiError extends Error {
  constructor(message, status = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new ApiError('Não foi possível conectar à API. Verifique se o backend está em execução.');
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(body.message || 'Não foi possível concluir a solicitação.', response.status);
  }
  return response.status === 204 ? null : response.json();
}

function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('resumeTheme') === 'dark');
  const [resumeData, setResumeData] = useState(loadResumeDraft);
  const [job, setJob] = useState({ title: '', company: '', description: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [history, setHistory] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [selectedProfile, setSelectedProfile] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('resumeTheme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    localStorage.setItem('resumeDataDraft', JSON.stringify(resumeData));
  }, [resumeData]);

  useEffect(() => {
    Promise.all([request('/resumes/history'), request('/resumes/profiles')])
      .then(([adaptations, savedProfiles]) => {
        setHistory(adaptations);
        setProfiles(savedProfiles);
      })
      .catch(() => {
        // The form remains available when the API is still being configured.
      });
  }, []);

  function updateJob(field, value) {
    setJob((current) => ({ ...current, [field]: value }));
  }

  async function adaptResume(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    setResult(null);
    try {
      const adapted = await request('/resumes/tailor', {
        method: 'POST',
        body: JSON.stringify({ resumeData, job }),
      });
      setResult(adapted);
      setHistory((items) => [adapted, ...items]);
      setNotice('Currículo adaptado. Baixe o PDF para revisar o documento final.');
    } catch (requestError) {
      console.error('[ResumeMatch AI] Falha ao adaptar currículo:', {
        status: requestError.status,
        message: requestError.message,
      });
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadHistory(id) {
    setError('');
    try {
      setResult(await request(`/resumes/${id}`));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteHistory(event, id) {
    event.stopPropagation();
    try {
      await request(`/resumes/${id}`, { method: 'DELETE' });
      setHistory((items) => items.filter((item) => item._id !== id));
      if (result?._id === id) setResult(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function loadProfile() {
    if (!selectedProfile) return;
    setError('');
    try {
      const profile = await request(`/resumes/profiles/${selectedProfile}`);
      const savedData = profile.resumeData
        ? profile.resumeData
        : { ...createEmptyResumeData(), summary: profile.resumeText || '' };
      setResumeData(mergeResumeData(savedData));
      setResult(null);
      setNotice('Currículo cadastrado carregado no formulário.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveProfile() {
    if (!resumeData.personalInfo.fullName.trim() || !hasResumeDetails(resumeData)) {
      setError('Informe o nome e ao menos uma seção do currículo antes de salvar.');
      return;
    }
    const name = window.prompt('Dê um nome para este currículo salvo:');
    if (name === null) return;
    setSavingProfile(true);
    setError('');
    try {
      const profile = await request('/resumes/profiles', {
        method: 'POST',
        body: JSON.stringify({ name, resumeData }),
      });
      setProfiles((items) => [profile, ...items]);
      setSelectedProfile(profile._id);
      setNotice('Currículo cadastrado salvo com sucesso.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function downloadPdf() {
    setError('');
    try {
      await downloadResumePdf(result.adaptedResume, resumeData.personalInfo);
      setNotice('Currículo baixado em PDF.');
    } catch (pdfError) {
      setError(pdfError.message || 'Não foi possível gerar o PDF.');
    }
  }

  const canAdapt = Boolean(
    resumeData.personalInfo.fullName.trim()
    && hasResumeDetails(resumeData)
    && job.description.trim().length >= 30,
  );
  const scoreColor = result?.matchScore >= 75 ? 'text-emerald-500' : result?.matchScore >= 50 ? 'text-amber-500' : 'text-orange-500';

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-ink transition-colors dark:bg-[#10121b] dark:text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-[#151722]/90">
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-5 lg:px-10">
          <a href="#" className="flex items-center gap-3" aria-label="ResumeMatch AI início">
            <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-brand text-white shadow-lg shadow-brand/20"><WandSparkles size={20} /></span>
            <span className="leading-tight"><strong className="block text-[15px] font-bold tracking-tight">ResumeMatch <span className="text-brand">AI</span></strong><small className="text-[11px] text-muted dark:text-slate-400">Seu próximo passo começa aqui</small></span>
          </a>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:flex dark:bg-emerald-400/10 dark:text-emerald-300"><BadgeCheck size={15} /> Sem fatos inventados</div>
            <button onClick={() => setDark(!dark)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5" aria-label={dark ? 'Ativar tema claro' : 'Ativar tema escuro'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <a href="#history" className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium hover:bg-slate-50 md:flex dark:border-white/10 dark:hover:bg-white/5"><History size={16} /> Histórico</a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] px-5 pb-20 pt-9 lg:px-10 lg:pt-12">
        <section className="mx-auto mb-9 max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand/5 px-3 py-1.5 text-xs font-semibold text-brand dark:border-brand/30 dark:bg-brand/10"><Sparkles size={14} /> Cadastro estruturado, currículo pronto para cada vaga</div>
          <h1 className="text-3xl font-bold tracking-[-0.04em] sm:text-[42px] sm:leading-[1.14]">Monte seu currículo uma vez.<br /><span className="text-brand">Adapte para cada oportunidade.</span></h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-muted sm:text-base dark:text-slate-400">Cadastre seus dados e sua trajetória em campos organizados. A IA ajusta o conteúdo à vaga sem inventar competências ou resultados.</p>
        </section>

        {(error || notice) && <div role={error ? 'alert' : 'status'} className={`mb-5 flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${error ? 'border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300' : 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-400/10 dark:text-emerald-300'}`}>{error ? <AlertCircle size={17} /> : <Check size={17} />}{error || notice}<button className="ml-auto" onClick={() => { setError(''); setNotice(''); }} aria-label="Fechar mensagem"><X size={16} /></button></div>}

        <form onSubmit={adaptResume} className="space-y-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Seu currículo completo</h2>
              <p className="mt-1 text-xs text-muted dark:text-slate-400">Campos com * são obrigatórios. Adicione todos os itens relevantes.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {profiles.length > 0 && <div className="relative">
                <select aria-label="Currículos salvos" value={selectedProfile} onChange={(event) => setSelectedProfile(event.target.value)} className="field min-w-[220px] appearance-none pr-9">
                  <option value="">Carregar currículo salvo...</option>
                  {profiles.map((profile) => <option key={profile._id} value={profile._id}>{profile.name || 'Currículo sem nome'}</option>)}
                </select>
                <ChevronDown size={15} className="pointer-events-none absolute right-3 top-3 text-muted" />
              </div>}
              {profiles.length > 0 && <button type="button" onClick={loadProfile} disabled={!selectedProfile} className="rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5">Carregar</button>}
              <button type="button" onClick={saveProfile} disabled={savingProfile || !resumeData.personalInfo.fullName.trim() || !hasResumeDetails(resumeData)} title="Salvar currículo cadastrado" className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5">
                {savingProfile ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />} Salvar currículo
              </button>
            </div>
          </div>

          <ResumeForm resumeData={resumeData} onChange={setResumeData} />

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6 dark:border-white/10 dark:bg-[#191c28]">
            <div className="mb-4 flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-400/10 dark:text-blue-300"><BriefcaseBusiness size={19} /></span>
              <div><h2 className="font-semibold">Vaga desejada</h2><p className="mt-1 text-xs leading-5 text-muted dark:text-slate-400">Cole a descrição para identificar os requisitos e KPIs prioritários.</p></div>
            </div>
            <div className="mb-3 grid gap-3 sm:grid-cols-2">
              <input maxLength={160} value={job.title} onChange={(event) => updateJob('title', event.target.value)} placeholder="Título da vaga (opcional)" className="field" />
              <input maxLength={160} value={job.company} onChange={(event) => updateJob('company', event.target.value)} placeholder="Empresa (opcional)" className="field" />
            </div>
            <textarea required minLength={30} maxLength={20000} value={job.description} onChange={(event) => updateJob('description', event.target.value)} placeholder={'Cole aqui a descrição da vaga...\n\nResponsabilidades\n• ...\n\nRequisitos\n• ...'} className="field min-h-[220px] resize-y text-sm leading-6" />
            <div className="mt-2 flex items-center justify-between text-[11px] text-muted dark:text-slate-400"><span>Inclua responsabilidades e requisitos.</span><span>{job.description.length}/20.000</span></div>
          </section>

          <div className="flex flex-col items-center gap-3 py-3">
            <button type="submit" disabled={loading || !canAdapt} className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-7 text-sm font-semibold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-55 sm:w-auto sm:min-w-[280px]">
              {loading ? <><LoaderCircle size={18} className="animate-spin" /> Analisando seu currículo...</> : <><Sparkles size={18} /> Adaptar e preparar PDF <ArrowRight size={17} /></>}
            </button>
            <p className="flex items-center gap-1.5 text-[11px] text-muted dark:text-slate-400"><BadgeCheck size={14} className="text-emerald-500" /> A exportação será disponibilizada após a adaptação.</p>
          </div>
        </form>

        {result && <section id="result" className="mt-10 scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-7 dark:border-white/10 dark:bg-[#191c28]">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-[.15em] text-brand">Currículo adaptado</p>
              <h2 className="text-2xl font-bold tracking-tight">{result.job?.title || 'Pronto para baixar'}</h2>
              {result.job?.company && <p className="mt-1 text-sm text-muted dark:text-slate-400">{result.job.company}</p>}
              <p className={`mt-3 text-sm font-semibold ${scoreColor}`}>Compatibilidade estimada: {result.matchScore}%</p>
              <p className="mt-1 text-sm font-semibold text-brand">Nota da adaptação: {result.adaptationScore}/10</p>
              <p className="mt-1 text-[11px] text-muted dark:text-slate-400">Avaliação baseada no currículo completo: experiências, formação, cursos, skills e idiomas.</p>
            </div>
            <button type="button" onClick={downloadPdf} className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-dark">
              <ArrowDownToLine size={17} /> Baixar currículo em PDF
            </button>
          </div>
          {(result.matchedKeywords?.length > 0 || result.missingKeywords?.length > 0) && <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 dark:border-white/10">
            {result.matchedKeywords?.length > 0 && <div><h3 className="mb-2 flex items-center gap-2 text-xs font-semibold"><Check size={14} className="text-emerald-500" /> Requisitos identificados</h3><div className="flex flex-wrap gap-1.5">{result.matchedKeywords.map((item) => <span key={item} className="rounded-md bg-emerald-50 px-2 py-1 text-[11px] text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">{item}</span>)}</div></div>}
            {result.missingKeywords?.length > 0 && <div><h3 className="mb-2 flex items-center gap-2 text-xs font-semibold"><Plus size={14} className="text-amber-500" /> Requisitos sem evidência</h3><div className="flex flex-wrap gap-1.5">{result.missingKeywords.map((item) => <span key={item} className="rounded-md bg-amber-50 px-2 py-1 text-[11px] text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">{item}</span>)}</div></div>}
          </div>}
          {result.tailoringNotes?.length > 0 && <div className="mt-5 border-t border-slate-100 pt-5 dark:border-white/10"><h3 className="mb-2 text-xs font-semibold">Observações da adaptação</h3><ul className="list-inside list-disc space-y-1.5 text-xs leading-5 text-slate-600 dark:text-slate-300">{result.tailoringNotes.map((note, index) => <li key={`${note}-${index}`}>{note}</li>)}</ul></div>}
        </section>}

        <section id="history" className="mt-14 scroll-mt-24">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="flex items-center gap-2 text-lg font-bold"><History size={19} className="text-brand" /> Adaptações recentes</h2><p className="mt-1 text-xs text-muted dark:text-slate-400">Acesse uma adaptação anterior para baixar novamente.</p></div></div>
          {history.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{history.map((item) => (
            <div key={item._id} className="group relative flex items-center rounded-xl border border-slate-200/80 bg-white shadow-soft transition hover:border-brand/30 hover:shadow-card dark:border-white/10 dark:bg-[#191c28]">
              <button type="button" onClick={() => loadHistory(item._id)} className="flex min-w-0 flex-1 items-center gap-3 p-4 pr-2 text-left">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-50 text-slate-500 dark:bg-white/5 dark:text-slate-300"><BriefcaseBusiness size={18} /></span>
                <span className="min-w-0 flex-1"><strong className="block truncate text-sm font-semibold">{item.job?.title || item.job?.company || 'Adaptação de currículo'}</strong><span className="mt-1 block text-[11px] text-muted dark:text-slate-400">{item.job?.company || new Date(item.createdAt).toLocaleDateString('pt-BR')}</span></span>
                <span className="text-right text-xs font-bold text-brand"><span className="block">{item.matchScore}%</span><span className="mt-1 block text-[10px]">{item.adaptationScore ?? 0}/10</span></span>
              </button>
              <button type="button" aria-label="Excluir adaptação" onClick={(event) => deleteHistory(event, item._id)} className="mr-3 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-400/10 sm:opacity-0 sm:group-hover:opacity-100"><Trash2 size={15} /></button>
            </div>
          ))}</div> : <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 py-9 text-center dark:border-white/15 dark:bg-white/[.02]"><FileText size={22} className="mx-auto text-slate-400" /><p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">Seu histórico aparecerá aqui</p><p className="mt-1 text-xs text-muted dark:text-slate-400">Faça sua primeira adaptação para começar.</p></div>}
        </section>
      </main>

      <footer className="border-t border-slate-200/70 py-5 text-center text-[11px] text-muted dark:border-white/10 dark:text-slate-500">ResumeMatch AI · Seus dados profissionais, suas regras.</footer>
    </div>
  );
}

export default App;
