const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const socketIo = require('socket.io');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const fs = require('fs');
const fsPromises = require('fs').promises;
const path = require('path');
require('dotenv').config();

// Models
const Session = require('./models/Session');
const Interaction = require('./models/Interaction');

// Routes
const authRoutes = require('./routes/authRoutes');

// Middleware
const { protect, authorize } = require('./middleware/authMiddleware');

// App Setup
const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*", // Allow all origins for the MVP
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());

// Health Check Routes
app.get('/', (req, res) => {
    res.json({ message: 'AI Interviewer Server is running', status: 'ok' });
});

app.get('/api/health', (req, res) => {
    const state = mongoose.connection.readyState;
    const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
    res.json({
        status: 'ok',
        database: states[state] || 'unknown',
        readyState: state
    });
});

// Auth Routes
app.use('/api/auth', authRoutes);

// Database Connection logic is now handled at server startup (bottom of file)
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/drdo_interview_mvp';
let dbConnected = false;

// Mongoose Connection Events
mongoose.connection.on('connected', () => console.log('✅ Mongoose connected to Atlas'));
mongoose.connection.on('error', (err) => console.error('❌ Mongoose connection error:', err.message));
mongoose.connection.on('disconnected', () => console.log('⚠️ Mongoose disconnected'));

// In-Memory Store for Fallback
const memoryStore = {
    sessions: {},
    interactions: []
};

// Multer Setup with file size limit (5MB)
const upload = multer({
    dest: 'uploads/',
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Routes

// Flow A: The Setup - Recruiter Uploads Resume (Protected)
app.post('/api/upload', protect, authorize('hr'), upload.single('resume'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const dataBuffer = await fsPromises.readFile(req.file.path);
        const data = await pdfParse(dataBuffer);
        const resumeText = data.text;

        // Clean up temp file
        await fsPromises.unlink(req.file.path);

        const sessionData = {
            candidateName: req.body.candidateName || 'Candidate',
            resumeText: resumeText,
            status: 'pending',
            createdAt: new Date(),
            hrId: req.user._id // associate with the logged-in HR
        };

        let sessionId;

        if (dbConnected) {
            const newSession = new Session(sessionData);
            await newSession.save();
            sessionId = newSession._id;
        } else {
            console.log("Using In-Memory Store for Session");
            sessionId = new mongoose.Types.ObjectId().toString(); // Generate fake ID
            memoryStore.sessions[sessionId] = { ...sessionData, _id: sessionId };
        }

        res.json({
            sessionId: sessionId,
            inviteLink: `/interview/${sessionId}`
        });

    } catch (error) {
        console.error('Upload Error:', error);
        res.status(500).json({ error: 'Failed to process resume' });
    }
});

// Dashboard: Get HR's sessions
app.get('/api/sessions', protect, authorize('hr'), async (req, res) => {
    try {
        if (!dbConnected) {
            const hrSessions = Object.values(memoryStore.sessions).filter(s => String(s.hrId) === String(req.user._id));
            return res.json(hrSessions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
        }
        
        const sessions = await Session.find({ hrId: req.user._id }).sort({ createdAt: -1 });
        res.json(sessions);
    } catch (error) {
        console.error('Fetch Sessions Error:', error);
        res.status(500).json({ error: 'Failed to fetch sessions' });
    }
});

// Dashboard: Get single session
app.get('/api/sessions/:id', protect, authorize('hr'), async (req, res) => {
    try {
        if (!dbConnected) {
            const session = memoryStore.sessions[req.params.id];
            if (!session) return res.status(404).json({ error: 'Session not found' });
            return res.json(session);
        }
        
        const session = await Session.findById(req.params.id);
        if (!session) return res.status(404).json({ error: 'Session not found' });
        res.json(session);
    } catch (error) {
        console.error('Fetch Session Error:', error);
        res.status(500).json({ error: 'Failed to fetch session' });
    }
});

// Socket.io Logic
const { generateNextQuestion, gradeResponse, generateInterviewReport } = require('./services/aiService');

// Helper to validate MongoDB ObjectId format
const isValidObjectId = (id) => {
    if (!id || typeof id !== 'string') return false;
    return /^[a-fA-F0-9]{24}$/.test(id);
};

io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    // Join Rooms & Presence Logic
    socket.on('join-monitor', (sessionId) => {
        if (!isValidObjectId(sessionId)) {
            console.log(`Invalid sessionId rejected: ${sessionId}`);
            socket.emit('error', 'Invalid session ID');
            return;
        }
        socket.join(sessionId);
        socket.join(`${sessionId}-monitor`);
        console.log(`Monitor joined session: ${sessionId}`);
        // Notify candidate that monitor is here (trigger connection)
        io.to(sessionId).emit('monitor-connected');
    });

    socket.on('join-interview', (sessionId) => {
        if (!isValidObjectId(sessionId)) {
            console.log(`Invalid sessionId rejected: ${sessionId}`);
            socket.emit('error', 'Invalid session ID');
            return;
        }
        socket.join(sessionId);
        console.log(`Candidate joined session: ${sessionId}`);

        // Notify monitor
        io.to(`${sessionId}-monitor`).emit('candidate-joined');

        // Check if monitor is ALREADY here (simplified hack: ask room)
        // Better: Monitor listens to 'candidate-joined' and replies 'monitor-connected'
        // But to be sure, let's just emit 'check-presence' to monitor room
        io.to(`${sessionId}-monitor`).emit('check-presence');
    });

    socket.on('presence-ack', (sessionId) => {
        // Monitor acknowledges presence
        io.to(sessionId).emit('monitor-connected');
    });

    // WebRTC Signaling (Relay)
    socket.on('signal', (data) => {
        // Broadcast to session (recipient will handle)
        socket.to(data.sessionId).emit('signal', {
            signal: data.signal,
            sender: socket.id
        });
    });

    // Cheating / Tab Switch Warning
    socket.on('tab-switch-warning', (data) => {
        const { sessionId, timestamp } = data;
        io.to(`${sessionId}-monitor`).emit('cheating-warning', {
            sessionId,
            timestamp,
            message: "Candidate switched tabs or left the interview window"
        });
    });

    // Speech / AI Loop
    socket.on('candidate-speech', async (data) => {
        const { sessionId, text, history } = data; // history passed from client for simplicity in MVP
        console.log(`Candidate said [${sessionId}]: ${text}`);
        console.log(`History received (${history?.length || 0} items):`, JSON.stringify(history?.slice(-4) || [], null, 2));

        try {
            // 1. Save Candidate Interaction
            if (dbConnected && isValidObjectId(sessionId)) {
                try {
                    await Interaction.create({
                        sessionId: sessionId,
                        role: 'candidate',
                        content: text
                    });
                } catch (e) {
                    console.error("Failed to save candidate interaction to DB", e.message);
                }
            }
            // Emit transcript to monitor
            io.to(sessionId).emit('transcript', { role: 'candidate', content: text });

            // 2. Generate AI Response
            // Fetch resume text - in MVP we might need to pass it or cache it. 
            // For robustness without DB, let's assume client passes relevant context or we fetch if DB up.
            let resumeText = "Candidate Resume Context";
            try {
                if (dbConnected) {
                    const session = await Session.findById(sessionId);
                    if (session) resumeText = session.resumeText;
                } else {
                    const session = memoryStore.sessions[sessionId];
                    if (session) resumeText = session.resumeText;
                }
            } catch (e) { console.log("DB/Store lookup failed, using fallback context"); }

            console.log(`Calling AI with ${history?.length || 0} history items and ${resumeText.length} char resume`);
            const aiQuestion = await generateNextQuestion(history || [], resumeText);

            // 3. Emit AI Response
            io.to(sessionId).emit('ai-response', { text: aiQuestion });
            io.to(sessionId).emit('transcript', { role: 'ai', content: aiQuestion });

            // Save AI Interaction to DB
            if (dbConnected && isValidObjectId(sessionId)) {
                try {
                    await Interaction.create({
                        sessionId: sessionId,
                        role: 'ai',
                        content: aiQuestion
                    });
                } catch (e) {
                    console.error("Failed to save AI interaction to DB", e.message);
                }
            }

            // Auto-terminate interview if AI says conclusion phrase
            if (aiQuestion.includes("That concludes our interview")) {
                console.log(`Auto-terminating interview for session: ${sessionId}`);

                // Get resume text
                let resumeContext = "Candidate Resume";
                try {
                    if (dbConnected) {
                        const session = await Session.findById(sessionId);
                        if (session) resumeContext = session.resumeText;
                    } else {
                        const session = memoryStore.sessions[sessionId];
                        if (session) resumeContext = session.resumeText;
                    }
                } catch (e) { console.log("Session lookup failed for report"); }

                // The history array needs to be constructed. 
                // Since this is driven by candidate speech, we include the new candidate text and ai response.
                const fullHistory = history ? [...history, { role: 'candidate', content: text }, { role: 'ai', content: aiQuestion }] : [];

                try {
                    const report = await generateInterviewReport(fullHistory, resumeContext);
                    socket.emit('interview-report', report); // to candidate (though UI might not show it)
                    io.to(`${sessionId}-monitor`).emit('interview-report', report);

                    io.to(sessionId).emit('interview-ended', { message: 'Interview has been automatically concluded.' });

                    // Update session in DB with final results
                    if (dbConnected && isValidObjectId(sessionId)) {
                        await Session.findByIdAndUpdate(sessionId, {
                            overallScore: report.overallScore,
                            recommendation: report.recommendation,
                            reportSummary: report.summary,
                            fullReport: report,
                            status: 'completed'
                        });
                    } else if (!dbConnected && memoryStore.sessions[sessionId]) {
                        memoryStore.sessions[sessionId].overallScore = report.overallScore;
                        memoryStore.sessions[sessionId].recommendation = report.recommendation;
                        memoryStore.sessions[sessionId].reportSummary = report.summary;
                        memoryStore.sessions[sessionId].fullReport = report;
                        memoryStore.sessions[sessionId].status = 'completed';
                    }
                } catch (err) {
                    console.error("Error auto-generating report:", err);
                }
            }

            // 4. Grade Response (Async)
            // We grade the PREVIOUS answer (the one just spoken) against the PREVIOUS question.
            // For MVP simplicity, detailed grading log might be skipped or just logged.
            if (history && history.length > 0) {
                const lastAiMsg = history[history.length - 1]; // role: ai
                if (lastAiMsg && lastAiMsg.role === 'ai') {
                    gradeResponse(lastAiMsg.content, text).then(async score => {
                        console.log(`Graded answer: ${score.score}/10`);
                        io.to(`${sessionId}-monitor`).emit('grade', { score: score.score });

                        // Update candidate interaction with score
                        if (dbConnected && isValidObjectId(sessionId)) {
                            try {
                                await Interaction.findOneAndUpdate(
                                    { sessionId: sessionId, role: 'candidate', content: text },
                                    { $set: { relevancyScore: score.score } },
                                    { sort: { timestamp: -1 } } // update the most recent one
                                );
                            } catch (e) {
                                console.error("Failed to update relevancyScore", e.message);
                            }
                        }
                    });
                }
            }

        } catch (err) {
            console.error("AI Error:", err);
            socket.emit('error', 'AI processing failed');
        }
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });

    // Terminate Interview and Generate Report
    socket.on('terminate-interview', async (data) => {
        const { sessionId, history } = data;
        console.log(`Terminating interview for session: ${sessionId}`);
        console.log(`Generating report from ${history?.length || 0} messages`);

        try {
            // Get resume text
            let resumeText = "Candidate Resume";
            try {
                if (dbConnected) {
                    const session = await Session.findById(sessionId);
                    if (session) resumeText = session.resumeText;
                } else {
                    const session = memoryStore.sessions[sessionId];
                    if (session) resumeText = session.resumeText;
                }
            } catch (e) { console.log("Session lookup failed for report"); }

            // Generate the AI report
            const report = await generateInterviewReport(history || [], resumeText);
            console.log("Report generated:", report.recommendation);

            // Send report to the monitor (interviewer)
            socket.emit('interview-report', report);

            // Notify candidate that interview ended
            io.to(sessionId).emit('interview-ended', { message: 'Interview has been terminated by the interviewer.' });

            // Update session in DB with final results
            try {
                if (dbConnected && isValidObjectId(sessionId)) {
                    await Session.findByIdAndUpdate(sessionId, {
                        overallScore: report.overallScore,
                        recommendation: report.recommendation,
                        reportSummary: report.summary,
                        fullReport: report,
                        status: 'completed'
                    });
                } else if (!dbConnected && memoryStore.sessions[sessionId]) {
                    memoryStore.sessions[sessionId].overallScore = report.overallScore;
                    memoryStore.sessions[sessionId].recommendation = report.recommendation;
                    memoryStore.sessions[sessionId].reportSummary = report.summary;
                    memoryStore.sessions[sessionId].fullReport = report;
                    memoryStore.sessions[sessionId].status = 'completed';
                }
            } catch (updateErr) {
                console.error("Failed to update session with report:", updateErr);
            }

        } catch (err) {
            console.error("Error generating report:", err);
            socket.emit('interview-report', {
                overallScore: 0,
                recommendation: "ERROR",
                summary: "Failed to generate report. Please try again."
            });
        }
    });
});

// Start Server and Database
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        console.log(`⏳ Attempting to connect to MongoDB...`);
        // Try to connect, but don't crash if it fails
        await mongoose.connect(MONGO_URI, {
            family: 4,
            serverSelectionTimeoutMS: 5000 // Timeout early
        });
        dbConnected = true;
    } catch (error) {
        console.warn('⚠️ WARNING: Failed to connect to MongoDB.');
        console.warn(`Detailed Error: ${error.message}`);
        console.warn('🚀 Falling back to In-Memory store. Data will not be saved across restarts.');
        dbConnected = false;
    }

    // Start server regardless of DB connection
    server.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
    });
};

startServer();
