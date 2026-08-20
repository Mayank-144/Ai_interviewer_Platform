# 🎤 AI Interview Platform

🚀 **Live Demo:** [https://ai-interviewer-platform-1.onrender.com](https://ai-interviewer-platform-1.onrender.com)

An AI-powered interview platform that conducts automated technical interviews with real-time video, speech recognition, and AI-generated questions based on the candidate's resume.

## ✨ Features

- **🔐 User Authentication** - Secure Login and Signup for interviewers
- **📄 Resume Upload** - Upload PDF resumes that get parsed and analyzed
- **🎥 Live Video Interview** - WebRTC-based video streaming between candidate and monitor
- **🎤 Speech Recognition** - Browser-native Web Speech API for real-time transcription
- **🤖 AI Interviewer** - Generates contextual questions based on resume and conversation
- **📊 AI Report Generation** - Comprehensive candidate evaluation upon interview termination
- **🔊 Text-to-Speech** - AI responses are spoken aloud to the candidate
- **🎨 Premium UI/UX** - Clean, minimal, human-designed SaaS interface with a warm neutral and violet palette

## 🏗️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express, Socket.io |
| Database | MongoDB (with in-memory fallback) |
| AI | OpenRouter API (Gemini, Llama, Qwen, Mistral) |
| Video | WebRTC via simple-peer |
| Speech | Web Speech API (browser-native) |

## 📁 Project Structure

```text
minor/
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Login.jsx           # User login page
│   │   │   ├── Signup.jsx          # User registration page
│   │   │   ├── Navbar.jsx          # Navigation bar
│   │   │   ├── ProtectedRoute.jsx  # Auth route guard
│   │   │   ├── UploadResume.jsx    # Resume upload page
│   │   │   ├── InterviewRoom.jsx   # Candidate interview view
│   │   │   └── MonitorView.jsx     # Interviewer monitor view
│   │   ├── index.css              # Global styles
│   │   └── main.jsx               # App entry point
│   └── package.json
│
├── server/                 # Node.js Backend
│   ├── routes/                    # API route handlers
│   ├── middleware/                # Express middleware (e.g., auth)
│   ├── services/
│   │   └── aiService.js           # AI question/report generation
│   ├── models/
│   │   ├── User.js                # MongoDB user model
│   │   └── Session.js             # MongoDB session model
│   ├── server.js                  # Express + Socket.io server
│   └── package.json
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- OpenRouter API key (free tier available)
- MongoDB (optional - has in-memory fallback)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd minor
   ```

2. **Install server dependencies**
   ```bash
   cd server
   npm install
   ```

3. **Install client dependencies**
   ```bash
   cd ../client
   npm install
   ```

4. **Configure environment variables**
   
   Create `.env` file in the `server/` directory:
   ```env
   OPENROUTER_API_KEY=your_openrouter_api_key_here
   MONGODB_URI=mongodb://localhost:27017/ai-interview  # Optional
   PORT=5000
   ```

   > 💡 Get a free API key at [openrouter.ai](https://openrouter.ai)

### Running the Application

1. **Start the backend server**
   ```bash
   cd server
   npm start
   # or with dotenv: npx dotenv -- node server.js
   ```
   Server runs on `http://localhost:5000`

2. **Start the frontend development server**
   ```bash
   cd client
   npm run dev
   ```
   Client runs on `http://localhost:5173`

## 📖 Usage

### For Interviewers (HR/Recruiter)

1. Open `http://localhost:5173`
2. Upload the candidate's resume (PDF)
3. Copy the generated **Candidate Link**
4. Open the **Monitor Dashboard** in a new tab
5. Share the candidate link with the interviewee
6. Watch the live interview and transcript
7. Click **"Terminate & Get Report"** to end and get AI evaluation

### For Candidates

1. Open the interview link provided by the recruiter
2. Allow camera and microphone permissions
3. Click **"Start Recording"** to speak
4. Click **"Stop Recording"** when done speaking
5. Wait for AI to respond, then repeat
6. Type responses using the text input as an alternative

## 🔧 Configuration

### AI Models (Rate Limit Fallback)

The system automatically rotates through free AI models if rate limited:
1. Google Gemini 2.0 Flash
2. Meta Llama 3.2
3. Qwen 2
4. Mistral 7B

### Browser Compatibility

| Feature | Chrome | Firefox | Edge | Safari |
|---------|--------|---------|------|--------|
| WebRTC | ✅ | ✅ | ✅ | ✅ |
| Web Speech API | ✅ | ⚠️ | ✅ | ⚠️ |
| TTS | ✅ | ✅ | ✅ | ✅ |

> ⚠️ Web Speech API works best in Chrome/Edge

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Microphone not working | Check browser permissions, reload page |
| Video not showing | Ensure both candidate and monitor are connected |
| AI not responding | Check OpenRouter API key and rate limits |
| MongoDB error | App will use in-memory storage as fallback |

## 🚀 Deployment

### Deploying the Backend (Render / Heroku)
1. Push your code to GitHub.
2. Create a new **Web Service** on [Render](https://render.com/).
3. Connect your GitHub repository.
4. Set the Root Directory to `server` (or leave blank and use the start command `cd server && npm install && npm start`).
5. Add your Environment Variables (`OPENROUTER_API_KEY`, `MONGODB_URI`).

### Deploying the Frontend (Vercel / Netlify)
1. Create a new Project on [Vercel](https://vercel.com/) or [Netlify](https://netlify.com/).
2. Connect your GitHub repository.
3. Set the **Root Directory** to `client`.
4. The Build Command should be `npm run build` and Output Directory `dist`.
5. Add the Environment Variable `VITE_API_URL` pointing to your deployed backend URL (e.g., `https://your-backend-app.onrender.com`).

## 📝 License

MIT License - See [LICENSE](LICENSE) for details.

---

Built with ❤️ using React, Node.js, and AI
