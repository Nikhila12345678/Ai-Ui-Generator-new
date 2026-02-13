# AI UI Generator – Backend

This is the backend service for the AI UI Generator project. It exposes APIs that use an LLM (Groq - LLaMA 3.1) to generate UI plans and code based on user descriptions. The backend manages UI generation, regeneration, and version history.

## 🚀 Live API
https://ai-ui-generator-backend-3.onrender.com

## 📦 Tech Stack
- Node.js
- Express.js
- Groq SDK (LLaMA 3.1)
- Deployed on Render

## 📌 API Endpoints
- POST `/generate`  
  Generate UI from a natural language description.

- GET `/history/:sessionId`  
  Fetch version history for a session.

- POST `/regenerate`  
  Regenerate the current UI with updates.

## 🛠️ Setup (Local Development)

```bash
git clone <your-backend-repo-url>
cd AI-UI-Generator-backend
npm install
Create a .env file in the project root:
GROQ_API_KEY=your_api_key_here

start the server:
  node <your main server file>.js
The server will run at:
  http://localhost:3001
