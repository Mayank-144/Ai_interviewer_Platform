const mongoose = require('mongoose');

const SessionSchema = new mongoose.Schema({
  candidateName: String,
  resumeText: String, // The parsed content
  status: {
    type: String,
    enum: ['pending', 'active', 'completed'],
    default: 'pending',
    index: true // Add index for efficient status queries
  },
  hrId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  candidateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  overallScore: { type: Number, default: null },
  recommendation: { type: String, default: "" },
  reportSummary: { type: String, default: "" },
  fullReport: { type: Object },
  createdAt: { type: Date, default: Date.now, index: true }
});

module.exports = mongoose.model('Session', SessionSchema);
