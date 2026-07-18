## 👔 The Technical Interview Pitch

>> I built an AI tool that automatically translates old JavaScript code into clean, modern TypeScript.To make it highly practical for real developers,
>> I built it two ways: 
>> # A split-screen Web Dashboard where you can paste files manually, 
>> # A global Terminal Command Line Tool (CLI) that can scan and convert a whole repository at once.Under the hood, the terminal tool automatically reads through your  project's folders while skipping heavy folders like node_modules. Instead of making the terminal freeze or timeout while waiting for the AI,
>>  I implemented Live Data Streaming. As the AI thinks, it writes the new code directly onto the computer's hard drive chunk-by-chunk in real-time.I also built in an automatic 3-second delay between files so it respects API limits. This lets you convert an entire project safely, completely for free, using the NVIDIA Nemotron 120B model over OpenRouter."


* **Frontend UI Layer:** Built with **React JS (Vite)** to handle layouts and provide a clean dashboard.
* **Backend Core:** Powered by **Node.js + Express** to manage API endpoints and background processing.
* **AI SDK Framework:** [Vercel AI SDK Core](https://vercel.ai) (`ai`) used to handle streaming token connections seamlessly.

---

## ❓ How the Code Synchronization Works Under the Hood

### 1. The Web Workspace Flow
When a developer pastes code into the web application, the app starts an asynchronous worker routine. Instead of making the web browser freeze while the AI thinks, the Node.js backend immediately sends back a unique `jobId` token. 
The backend handles the AI models in an isolated processing thread. Meanwhile, the React frontend runs a **Long Polling Hook**—pinging the backend status endpoint every 2 seconds to check if the data is complete before rendering the code and unlocking the copy button.

### 2. The Repository CLI Tool Flow
When you run the terminal command `modernize "./src"`, it activates a custom system binary script. 
First, the script starts a **Recursive File Walker** that scans your project folder tree, finding all `.js` files while ignoring heavy folders like `node_modules` or `dist`. 
Second, it uses **Token Stream Piping**. Instead of holding data in memory, it opens a network pipe to OpenRouter. As the AI streams tokens chunk-by-chunk, the script writes them directly to your hard drive in real-time. Finally, it uses an internal throttling timer to pause for 3 seconds between files, allowing you to convert an entire repository for free without getting blocked.

---

## 💻 Step-by-Step Installation & Run Guide

### 📋 Prerequisites
Make sure you have [Node.js](https://nodejs.org) (version 18 or above) installed on your computer.

### 🏁 Step 1: Configure Your Secrets
Go to [OpenRouter.ai](https://openrouter.ai), create a free account, and generate an API key. 
Create a `.env` file inside your **`backend/`** directory and add your key:
```env
PORT=5000
OPENAI_API_KEY=your_openrouter_key_starting_with_sk-or
```

### 🧠 Step 2: Boot Up the Systems Engine (Backend + Web)
Open a terminal panel, navigate to the `backend/` directory, install packages, and start the server:
cd backend
npm install
node server.js

*(You will see a confirmation message stating: `🚀 Safe Free-Tier Modernizer core running on port 5000`)*

### 🎨 Step 3: Start the UI Workspace Dashboard (Frontend)
Open a second, separate terminal window, navigate into your `frontend/` directory, install packages, and boot up Vite:
cd frontend
npm install
npm run dev

*(Open the local link provided by Vite, usually `http://localhost:5173`, to use the web application).*

### 🛠️ Step 4: Register & Run the Repository Terminal Command
To unlock the whole-repository automation features from *any* folder on your computer, link the CLI script globally to your operating system. Open a terminal and run:
cd backend
npm link


Now, open any coding project folder on your computer in your terminal and run the tool on files or whole directories:


# Convert a single utility file
modernize "./src/components/oldCode.js"

# Convert an entire repository source tree completely hands-free!
modernize "./src"

