#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

// 1. Locate the .env file dynamically from the backend directory
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

// 2. Setup OpenRouter Client Configurations
const openrouter = createOpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENAI_API_KEY, 
});
const STABLE_FREE_MODEL = 'nvidia/nemotron-3-super-120b-a12b:free';

// Helper Function: Recursively find all JS and JSX files in a directory
function getFilesRecursively(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const name = path.join(dir, file);
    if (fs.statSync(name).isDirectory()) {
      // Ignore dependencies and build folders to prevent performance lag
      if (!file.includes('node_modules') && !file.includes('dist') && !file.includes('.next') && !file.includes('build')) {
        getFilesRecursively(name, fileList);
      }
    } else {
      if (file.endsWith('.js') || file.endsWith('.jsx')) {
        fileList.push(name);
      }
    }
  }
  return fileList;
}

// Core function to modernize a single file path
async function processFile(absoluteFilePath) {
  const legacyCode = fs.readFileSync(absoluteFilePath, 'utf8');

  // Skip completely blank files to save API rate limits
  if (!legacyCode.trim()) {
    console.log(`  ⚠️ Skipped empty file: ${path.basename(absoluteFilePath)}`);
    return;
  }

  const parsedPath = path.parse(absoluteFilePath);
  // Keep React files as .tsx and basic utility files as .ts
  const extension = parsedPath.ext === '.jsx' ? '.tsx' : '.ts';
  const newTSFile = path.join(parsedPath.dir, `${parsedPath.name}${extension}`);
  
  // Wipe out any old data from a previous run
  fs.writeFileSync(newTSFile, '', 'utf8');

  const { textStream } = await streamText({
    model: openrouter(STABLE_FREE_MODEL),
    prompt: `You are an elite TypeScript systems engineer. Refactor this legacy code into modern strict TypeScript.
    If the code contains React components, ensure proper React typings are imported and assigned.
    
    Legacy Code Base:
    ${legacyCode}
    
    Rules:
    - Convert old callback patterns into clean async/await Promises.
    - Replace 'var' with 'const' and 'let'.
    - Inject explicit parameter typings.
    - Return ONLY raw compilable code text. Do NOT wrap your answer in markdown code ticks (\`\`\`typescript).`
  });

  for await (const textChunk of textStream) {
    // Dynamically filter out markdown artifacts if the model returns them
    const cleanChunk = textChunk
      .replace(/```typescript/gi, '')
      .replace(/```javascript/gi, '')
      .replace(/```tsx/gi, '')
      .replace(/```/g, '');
    fs.appendFileSync(newTSFile, cleanChunk, 'utf8');
  }

  console.log(`  ✅ Success! Generated: ${path.basename(newTSFile)}`);
}

// Main operational runner function
async function main() {
  // Join Windows arguments safely to handle paths with spaces
  const argumentInput = process.argv.slice(2).join(' ');
  if (!argumentInput) {
    console.error('❌ Please specify a file or directory! Usage: modernize <path>');
    process.exit(1);
  }

  const cleanPath = argumentInput.replace(/^"|"+$/g, '').trim();
  const targetPath = path.resolve(cleanPath);

  if (!fs.existsSync(targetPath)) {
    console.error(`❌ File or folder not found at location: ${targetPath}`);
    process.exit(1);
  }

  const pathDetails = fs.statSync(targetPath);
  let taskQueue = [];

  if (pathDetails.isFile()) {
    taskQueue.push(targetPath);
  } else if (pathDetails.isDirectory()) {
    console.log(`📁 Scanning directory tree for JavaScript source components...`);
    taskQueue = getFilesRecursively(targetPath);
  }

  console.log(`🚀 Queue built! Found ${taskQueue.length} targets ready for modernization.`);

  for (let i = 0; i < taskQueue.length; i++) {
    const activeFile = taskQueue[i];
    console.log(`\n📦 [${i + 1}/${taskQueue.length}] Modernizing: ${path.relative(targetPath, activeFile)}`);
    
    try {
      // Pass the precise file path from the loop directly to the code engine
      await processFile(activeFile);
      
      // Delay processing by 3 seconds for batch processes to respect OpenRouter's free-tier limits
      if (i < taskQueue.length - 1) {
        console.log('⏳ Respecting free-tier API rate limits, pausing 3 seconds...');
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    } catch (error) {
      console.error(`  ❌ Critical failure processing file targets: ${error.message}`);
    }
  }

  console.log('\n🎉 Complete repository transformation operations completed successfully!');
}

main();
