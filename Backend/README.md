# ResumeMatch AI

Aplicação full-stack para cadastrar um currículo em campos estruturados e adaptá-lo a descrições de vagas usando uma API de LLM compatível com OpenAI. O cadastro separa dados de contato, resumo, formação, experiências, cursos, hard skills, soft skills e idiomas. A adaptação usa esses dados como fonte e não deve acrescentar fatos ou métricas.

## Requisitos

- Node.js 20 ou superior (usa `fetch` nativo)
- MongoDB Atlas ou MongoDB local
- Chave de API de um provedor compatível com Chat Completions

## Configuração do servidor

1. No Atlas, crie um cluster, um usuário de banco e permita o IP da sua máquina em **Network Access**. Copie a URI de conexão, substituindo usuário, senha e nome do banco.
2. No terminal, entre em `Backend/server` e instale as dependências:

   ```sh
   npm install
   ```

3. Copie `.env.example` para `.env` e preencha `MONGODB_URI`, `AI_API_KEY`, `AI_BASE_URL` e `AI_MODEL`. Exemplos de base URL:
   - OpenAI: `https://api.openai.com/v1`
   - Groq: `https://api.groq.com/openai/v1`
   - OpenRouter: `https://openrouter.ai/api/v1`
4. Inicie a API:

   ```sh
   npm run dev
   ```

   O servidor inicia em `http://localhost:5000`. `GET /api/health` informa o estado da conexão MongoDB.

## Configuração do frontend

1. Em outro terminal, entre em `Backend/client` e instale dependências:

   ```sh
   npm install
   ```

2. Copie `.env.example` para `.env` (ou altere `VITE_API_URL` se necessário).
3. Inicie a interface:

   ```sh
   npm run dev
   ```

   Acesse `http://localhost:5173`.

   Na tela principal, cadastre os dados pessoais, resumo profissional, formações, experiências, cursos, hard skills, soft skills e idiomas. As seções com vários itens permitem adicionar ou remover registros. Informe a vaga e sua descrição para adaptar o currículo; depois da adaptação, a ação disponível é baixar o currículo em PDF. Perfis estruturados podem ser salvos para reutilização, e adaptações anteriores ficam no histórico.

Para validar a versão de produção, execute `npm run build` no diretório `Backend/client`.

## API

| Método | Endpoint | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Estado da API e do MongoDB |
| `POST` | `/api/resumes/tailor` | Adapta o currículo e registra a vaga e o resultado |
| `GET` | `/api/resumes/history?limit=20` | Lista as adaptações recentes (limite máximo 100) |
| `GET` | `/api/resumes/:id` | Obtém uma adaptação completa |
| `DELETE` | `/api/resumes/:id` | Exclui uma adaptação |
| `GET` | `/api/resumes/profiles` | Lista currículos base salvos |
| `POST` | `/api/resumes/profiles` | Salva um currículo base |
| `GET` | `/api/resumes/profiles/:id` | Obtém um currículo base |

Exemplo de `POST /api/resumes/tailor`:

```json
{
  "resumeData": {
    "personalInfo": {
      "fullName": "Nome do candidato",
      "phone": "+55 11 99999-9999",
      "email": "candidato@example.com",
      "location": "São Paulo, SP",
      "linkedin": "https://linkedin.com/in/candidato",
      "github": "https://github.com/candidato",
      "portfolio": "https://portfolio.example.com"
    },
    "summary": "Resumo profissional baseado na experiência do candidato.",
    "education": [
      {
        "degree": "Análise e Desenvolvimento de Sistemas",
        "institution": "Universidade",
        "location": "São Paulo, SP",
        "startDate": "01/2022",
        "endDate": "12/2024",
        "description": ""
      }
    ],
    "experience": [
      {
        "role": "Analista de Suporte",
        "company": "Empresa",
        "location": "São Paulo, SP",
        "startDate": "01/2023",
        "endDate": "Atual",
        "description": "Responsabilidades e resultados comprováveis."
      }
    ],
    "courses": [],
    "hardSkills": ["Suporte técnico", "Redes"],
    "softSkills": ["Comunicação"],
    "languages": [{ "name": "Inglês", "proficiency": "Intermediário" }]
  },
  "job": {
    "title": "Desenvolvedor(a) Full-Stack",
    "company": "Empresa",
    "description": "Requisitos e responsabilidades da vaga..."
  }
}
```

O score é uma estimativa da IA, não garantia de entrevista ou contratação. Currículos e descrições são persistidos no MongoDB configurado; use uma instância privada e não envie dados que não queira armazenar.
