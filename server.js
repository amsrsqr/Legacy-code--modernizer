import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createOpenAI } from '@ai-sdk/openai';
import { generateText } from 'ai';
import crypto from 'crypto';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Set up the OpenAI-compatible OpenRouter provider interface config
const openrouter = createOpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENAI_API_KEY, 
});

// Switched to Qwen3 Coder Free - stable, highly active coding model in 2026
const STABLE_FREE_MODEL = 'nvidia/nemotron-3-super-120b-a12b:free';

const jobs = new Map();

app.post('/api/modernize', (req, res) => {
  const { legacyCode } = req.body;
  if (!legacyCode) {
    return res.status(400).json({ error: 'Please supply a block of legacy code to refactor.' });
  }

  const jobId = crypto.randomUUID();
  
  jobs.set(jobId, { 
    status: 'analyzing', 
    message: 'Agent 1: Scanning legacy files and mapping type trees...', 
    result: null 
  });
  
  res.status(202).json({ jobId });

  // Detached background worker execution loop
  (async () => {
    try {
      // 🕵️‍♂️ AGENT 1: The Type Architect
      const agent1Response = await generateText({
        model: openrouter(STABLE_FREE_MODEL),
        prompt: `Analyze this legacy JavaScript code block:\n${legacyCode}\n\n
        Extract data architecture definitions. You MUST return your answer strictly inside a raw JSON object string with nothing else. Do not include markdown code ticks (\`\`\`json).
        
        Expected JSON format string template:
        {
          "detectedVariables": ["var1", "var2"],
          "typescriptInterfaces": "interface MyData { ... }",
          "architecturalIssues": ["Callback hell detected", "Global variables usage"]
        }`
      });

      // Safely parse JSON from Agent 1 text block output
      let cleanText1 = agent1Response.text.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
      
      // Fallback fallback mechanism if model returns raw text wrapped around JSON
      if (cleanText1.indexOf('{') !== -1) {
        cleanText1 = cleanText1.substring(cleanText1.indexOf('{'), cleanText1.lastIndexOf('}') + 1);
      }
      const typeData = JSON.parse(cleanText1);

      // 📊 AGENT 2: The Refactoring Engineer
      jobs.set(jobId, { 
        status: 'refactoring', 
        message: 'Agent 2: Re-architecting legacy logic chains into TypeScript standard format...', 
        result: null 
      });

      const refactoredResult = await generateText({
        model: openrouter(STABLE_FREE_MODEL),
        prompt: `You are an elite TypeScript systems engineer. Refactor this legacy code into modern TypeScript.
        
        Legacy Code:
        ${legacyCode}
        
        Use these Type Interfaces created by Agent 1:
        ${typeData.typescriptInterfaces}
        
        Rules:
        - Convert old callback patterns into clean async/await Promises.
        - Replace 'var' with 'const' and 'let'.
        - Inject strict parameter typings.
        - Return ONLY the clean compilable code string text. Do NOT wrap it in markdown code ticks (\`\`\`typescript).`
      });

      // ✍️ AGENT 3: The QA Auditor
      jobs.set(jobId, { 
        status: 'auditing', 
        message: 'Agent 3: Parsing logical consistency matrices and evaluating optimizations...', 
        result: null 
      });

      const agent3Response = await generateText({
        model: openrouter(STABLE_FREE_MODEL),
        prompt: `Audit this newly refactored TypeScript code:\n${refactoredResult.text}\n\n
        Compare it against the original legacy code flow to ensure functionality was not broken:\n${legacyCode}\n\n
        You MUST return your answer strictly inside a raw JSON object string with nothing else. Do not wrap in markdown code ticks.
        
        Expected JSON format string template:
        {
          "isCodeSafeToRun": true,
          "optimizationsApplied": ["Converted callbacks to Promises", "Enforced strict typing definitions"]
        }`
      });

      // Safely parse JSON from Agent 3 text blocks
      let cleanText3 = agent3Response.text.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
      if (cleanText3.indexOf('{') !== -1) {
        cleanText3 = cleanText3.substring(cleanText3.indexOf('{'), cleanText3.lastIndexOf('}') + 1);
      }
      const auditData = JSON.parse(cleanText3);

      // PIPELINE COMPLETE
      jobs.set(jobId, {
        status: 'completed',
        message: 'Pipeline operation execution successful!',
        result: {
          interfaces: typeData.typescriptInterfaces || '// Interfaces auto-extracted',
          issuesFound: typeData.architecturalIssues || ['Refactoring performed'],
          modernizedCode: refactoredResult.text.replace(/\`\`\`typescript/g, '').replace(/\`\`\`/g, '').trim(),
          optimizations: auditData.optimizationsApplied || ['Code modernized']
        }
      });

    } catch (err) {
      console.error("Pipeline failure log trace: ", err);
      jobs.set(jobId, { 
        status: 'failed', 
        message: `Pipeline encountered structural issues: ${err.message}. Please try again.`, 
        result: null 
      });
    }
  })();
});

app.get('/api/modernize/status/:jobId', (req, res) => {
  const currentJobState = jobs.get(req.params.jobId);
  if (!currentJobState) return res.status(404).json({ error: 'Tracking code reference not found.' });
  res.json(currentJobState);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Safe Free-Tier Modernizer core running on port ${PORT}`));
