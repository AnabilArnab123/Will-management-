import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdirSync } from 'fs';
import Anthropic from '@anthropic-ai/sdk';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Middleware
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create uploads directory
try { mkdirSync(join(__dirname, 'uploads'), { recursive: true }); } catch (e) {}

// ==================== ANTHROPIC CLIENT ====================
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
let anthropic = null;
if (ANTHROPIC_API_KEY) {
  anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });
  console.log('✅ Anthropic Claude AI ready');
} else {
  console.log('⚠️  No ANTHROPIC_API_KEY set — AI will use rule-based fallback');
}

// ==================== IN-MEMORY STORAGE ====================
const inMemoryDB = {
  deathEvents: [],
  aiSummaries: new Map(),
  legalFlags: new Map(),
  wills: new Map()
};

const sampleWillId = '66292bd3a0c4f60000000000';
inMemoryDB.wills.set(sampleWillId, {
  willId: sampleWillId,
  documentText: 'Last Will and Testament — This document outlines the final wishes of the testator regarding distribution of assets including properties, bank accounts, and personal belongings to designated beneficiaries.',
  assets: [
    { description: 'Dhaka Commercial Property', assetType: 'real_estate', assignedTo: 'Ahmed & Sons', estimatedValue: 15000000 },
    { description: 'Islami Bank Savings', assetType: 'bank_account', assignedTo: 'Wife', estimatedValue: 2500000 },
    { description: 'Rural Agricultural Land', assetType: 'agricultural_land', assignedTo: 'Elder Son', estimatedValue: 5000000 }
  ],
  beneficiaries: [
    { name: 'Ahmed', relationship: 'Son', share: 70 },
    { name: 'Fatima', relationship: 'Spouse', share: 30 }
  ],
  specialInstructions: [
    'Guardianship of minor children to be assigned to spouse',
    'Property division should follow Bangladeshi inheritance law'
  ],
  executor: 'Ahmed Khan'
});

// ==================== MONGODB ====================
let mongoConnected = false;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/will-management';

mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000, bufferCommands: false })
  .then(() => { mongoConnected = true; console.log('✅ MongoDB Connected'); })
  .catch(() => { console.log('⚠️  MongoDB not available, using in-memory storage'); });

// ==================== MODELS ====================
const deathEventSchema = new mongoose.Schema({
  willId: { type: String, required: true },
  deathDate: { type: Date, required: true },
  verifierNote: String,
  deathCertificatePath: String,
  evidenceFilePaths: [String],
  status: { type: String, default: 'pending' },
  submittedAt: { type: Date, default: Date.now }
}, { timestamps: true });
const DeathEvent = mongoose.model('DeathEvent', deathEventSchema);

const aiSummarySchema = new mongoose.Schema({
  willId: { type: String, required: true, unique: true },
  summaryText: String,
  extractedAssets: [Object],
  extractedBeneficiaries: [Object],
  extractedClauses: [String],
  tokenUsed: Number,
  isCached: { type: Boolean, default: false },
  generatedAt: { type: Date, default: Date.now }
}, { timestamps: true });
const AISummary = mongoose.model('AISummary', aiSummarySchema);

const legalFlagSchema = new mongoose.Schema({
  willId: { type: String, required: true },
  title: { type: String, required: true },
  description: String,
  flagType: { type: String, enum: ['rule_based', 'ai_suggestion'], default: 'rule_based' },
  ruleCode: String,
  severity: { type: String, enum: ['critical', 'warning', 'info'], default: 'info' },
  affectedField: String,
  status: { type: String, enum: ['open', 'needs_human_approval', 'resolved', 'dismissed'], default: 'open' },
  verifierNote: String,
  resolvedAt: Date,
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });
const LegalFlag = mongoose.model('LegalFlag', legalFlagSchema);

const willSchema = new mongoose.Schema({
  willId: { type: String, required: true, unique: true },
  documentText: String,
  assets: [Object],
  beneficiaries: [Object],
  specialInstructions: [String],
  executor: String
}, { timestamps: true });
const Will = mongoose.model('Will', willSchema);

// ==================== FILE UPLOAD ====================
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, join(__dirname, 'uploads')),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// ==================== HELPERS ====================
function getWillData(willId) {
  return inMemoryDB.wills.get(willId) || inMemoryDB.wills.get(sampleWillId);
}

async function getMongoWillData(willId) {
  if (!mongoConnected) return null;
  try { return await Will.findOne({ willId }); } catch { return null; }
}

// ==================== AI FUNCTIONS (Claude) ====================
async function generateAISummary(willId, willData) {
  if (anthropic) {
    try {
      const prompt = `You are a legal document analyzer AI specialized in Bangladeshi inheritance law. Analyze this will document and return ONLY valid JSON (no markdown, no extra text).

Will ID: ${willId}
Document Text: ${willData.documentText || 'Not provided'}
Assets: ${JSON.stringify(willData.assets || [])}
Beneficiaries: ${JSON.stringify(willData.beneficiaries || [])}
Special Instructions: ${JSON.stringify(willData.specialInstructions || [])}
Executor: ${willData.executor || 'Not specified'}

Return this exact JSON structure:
{
  "summaryText": "A clear 3-4 sentence human-readable summary of this will",
  "extractedAssets": [{"description": "", "assetType": "", "assignedTo": "", "estimatedValue": 0}],
  "extractedBeneficiaries": [{"name": "", "relationship": "", "share": 0}],
  "extractedClauses": ["list of key legal clauses identified in the will"]
}`;

      const response = await anthropic.messages.create({
        model: 'claude-opus-4-5',
        max_tokens: 1500,
        system: 'You are a legal document analysis AI. Always respond with valid JSON only. No markdown, no prose outside JSON.',
        messages: [{ role: 'user', content: prompt }]
      });

      const content = response.content[0].text.trim();
      const tokenUsed = response.usage.input_tokens + response.usage.output_tokens;

      // Strip markdown code blocks if present
      const cleaned = content.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();

      try {
        const parsed = JSON.parse(cleaned);
        return { ...parsed, tokenUsed, isCached: false };
      } catch {
        return {
          summaryText: content,
          extractedAssets: willData.assets || [],
          extractedBeneficiaries: willData.beneficiaries || [],
          extractedClauses: willData.specialInstructions || [],
          tokenUsed,
          isCached: false
        };
      }
    } catch (error) {
      console.error('Claude AI Summary Error:', error.message);
    }
  }

  // Rule-based fallback
  const assets = willData.assets || [];
  const beneficiaries = willData.beneficiaries || [];
  const totalValue = assets.reduce((sum, a) => sum + (a.estimatedValue || 0), 0);
  return {
    summaryText: `This will identifies ${assets.length} primary asset(s) totaling BDT ${totalValue.toLocaleString()}. There are ${beneficiaries.length} named beneficiary(ies). ${willData.executor ? `Executor appointed: ${willData.executor}.` : 'No executor explicitly appointed.'} ${willData.specialInstructions?.length ? `${willData.specialInstructions.length} special instruction(s) recorded.` : ''}`,
    extractedAssets: assets,
    extractedBeneficiaries: beneficiaries,
    extractedClauses: willData.specialInstructions || [],
    tokenUsed: 0,
    isCached: false
  };
}

function analyzeLegalFlags(willId, willData) {
  const flags = [];
  const assets = willData.assets || [];
  const beneficiaries = willData.beneficiaries || [];
  const totalValue = assets.reduce((sum, a) => sum + (a.estimatedValue || 0), 0);
  const totalShare = beneficiaries.reduce((sum, b) => sum + (b.share || 0), 0);

  if (totalShare !== 100) {
    flags.push({ _id: 'flag_' + Date.now() + '_1', willId, title: 'Share allocation mismatch', description: `Total share allocated is ${totalShare}%, must be strictly 100%.`, flagType: 'rule_based', ruleCode: 'R11', severity: totalShare > 100 ? 'critical' : 'warning', affectedField: 'beneficiaries', status: 'open', createdAt: new Date() });
  }

  if (totalValue > 5000000 && !willData.executor) {
    flags.push({ _id: 'flag_' + Date.now() + '_2', willId, title: 'Executor missing for large estate', description: `Total assets exceed BDT 50 lakh and no executor is assigned.`, flagType: 'rule_based', ruleCode: 'R8', severity: 'warning', affectedField: 'executor', status: 'needs_human_approval', createdAt: new Date() });
  }

  if (willData.specialInstructions?.some(i => i.toLowerCase().includes('ambiguous') || i.toLowerCase().includes('unclear'))) {
    flags.push({ _id: 'flag_' + Date.now() + '_3', willId, title: 'Ambiguous clause detected', description: 'Special instructions contain potentially ambiguous language requiring human review.', flagType: 'ai_suggestion', ruleCode: 'AI-01', severity: 'info', affectedField: 'specialInstructions', status: 'needs_human_approval', createdAt: new Date() });
  }

  if (beneficiaries.length === 0) {
    flags.push({ _id: 'flag_' + Date.now() + '_4', willId, title: 'No beneficiaries defined', description: 'This will has no named beneficiaries which is legally invalid.', flagType: 'rule_based', ruleCode: 'R02', severity: 'critical', affectedField: 'beneficiaries', status: 'open', createdAt: new Date() });
  }

  if (assets.length === 0) {
    flags.push({ _id: 'flag_' + Date.now() + '_5', willId, title: 'No assets defined', description: 'This will contains no listed assets.', flagType: 'rule_based', ruleCode: 'R03', severity: 'warning', affectedField: 'assets', status: 'open', createdAt: new Date() });
  }

  return flags;
}

// ==================== ROUTES ====================

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Will Management API is running', mongoConnected, aiReady: !!anthropic, timestamp: new Date() });
});

// ==================== DEATH EVENT ROUTES ====================
app.post('/api/v1/death-events/submit', upload.fields([{ name: 'deathCertificate', maxCount: 1 }, { name: 'evidenceFiles', maxCount: 3 }]), async (req, res) => {
  try {
    const { willId, deathDate, verifierNote } = req.body;
    if (!willId || !deathDate) return res.status(400).json({ success: false, message: 'willId and deathDate are required.' });

    const deathEvent = {
      _id: 'de_' + Date.now(),
      willId,
      deathDate: new Date(deathDate),
      verifierNote,
      deathCertificatePath: req.files?.['deathCertificate']?.[0]?.path || null,
      evidenceFilePaths: req.files?.['evidenceFiles']?.map(f => f.path) || [],
      status: 'pending',
      submittedAt: new Date()
    };

    if (mongoConnected) {
      const event = new DeathEvent(deathEvent);
      await event.save();
    } else {
      inMemoryDB.deathEvents.push(deathEvent);
    }

    res.json({ success: true, message: 'Death event reported successfully.', data: deathEvent });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/v1/death-events/:willId', async (req, res) => {
  try {
    let events;
    if (mongoConnected) {
      events = await DeathEvent.find({ willId: req.params.willId }).sort({ createdAt: -1 });
    } else {
      events = inMemoryDB.deathEvents.filter(e => e.willId === req.params.willId);
    }
    res.json({ success: true, data: events });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== AI SUMMARY ROUTES ====================
app.get('/api/v1/ai/will-summary/:willId', async (req, res) => {
  try {
    const { willId } = req.params;

    if (inMemoryDB.aiSummaries.has(willId)) {
      const cached = { ...inMemoryDB.aiSummaries.get(willId), isCached: true };
      return res.json({ success: true, data: cached });
    }

    if (mongoConnected) {
      const summary = await AISummary.findOne({ willId });
      if (summary) {
        const cached = { ...summary.toObject(), isCached: true };
        inMemoryDB.aiSummaries.set(willId, cached);
        return res.json({ success: true, data: cached });
      }
    }

    let willData = getWillData(willId);
    if (!willData && mongoConnected) willData = await getMongoWillData(willId);
    if (!willData) willData = inMemoryDB.wills.get(sampleWillId);

    const aiResult = await generateAISummary(willId, willData);
    const record = { willId, ...aiResult, generatedAt: new Date() };

    if (mongoConnected) {
      await AISummary.findOneAndUpdate({ willId }, record, { upsert: true, new: true });
    }
    inMemoryDB.aiSummaries.set(willId, record);

    res.json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/v1/ai/will-summary/:willId', async (req, res) => {
  try {
    const { willId } = req.params;

    let willData = getWillData(willId);
    if (!willData && mongoConnected) willData = await getMongoWillData(willId);
    if (!willData) willData = inMemoryDB.wills.get(sampleWillId);

    const aiResult = await generateAISummary(willId, willData);
    const record = { willId, ...aiResult, generatedAt: new Date() };

    if (mongoConnected) {
      await AISummary.findOneAndUpdate({ willId }, record, { upsert: true, new: true });
    }
    inMemoryDB.aiSummaries.set(willId, record);

    res.json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== AI CHATBOT ROUTE (Claude) ====================
app.post('/api/v1/ai/chat', async (req, res) => {
  try {
    const { messages, willId } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ success: false, message: 'messages array is required.' });
    }

    // Build context about the will if willId provided
    let willContext = '';
    if (willId) {
      const willData = getWillData(willId);
      if (willData) {
        willContext = `\n\nContext about the will being reviewed:\n- Assets: ${willData.assets?.length || 0} items totaling BDT ${willData.assets?.reduce((s, a) => s + (a.estimatedValue || 0), 0).toLocaleString() || 0}\n- Beneficiaries: ${willData.beneficiaries?.map(b => `${b.name} (${b.share}%)`).join(', ') || 'None'}\n- Executor: ${willData.executor || 'Not assigned'}\n- Special Instructions: ${willData.specialInstructions?.join('; ') || 'None'}`;
      }
    }

    if (anthropic) {
      const systemPrompt = `You are a knowledgeable AI legal assistant specialized in Bangladeshi will and estate law. You help legal verifiers understand will documents, answer questions about inheritance law, asset distribution, and legal compliance. Be concise, professional, and helpful. If asked about specific legal advice, remind the user to consult a licensed lawyer.${willContext}`;

      const claudeMessages = messages
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => ({ role: m.role, content: m.content }));

      const response = await anthropic.messages.create({
        model: 'claude-opus-4-5',
        max_tokens: 600,
        system: systemPrompt,
        messages: claudeMessages
      });

      const reply = response.content[0].text;
      return res.json({ success: true, reply });
    }

    // Fallback when no API key
    const lastUser = messages.filter(m => m.role === 'user').pop();
    const question = lastUser?.content?.toLowerCase() || '';
    let reply = 'I am here to help with will and estate questions. Please set up your Anthropic API key for full AI assistance.';

    if (question.includes('beneficiar')) {
      reply = 'A beneficiary is a person or entity named in a will to receive assets. Under Bangladeshi law, the Succession Act 1925 governs inheritance for non-Muslims, while Muslim personal law applies to Muslims.';
    } else if (question.includes('executor')) {
      reply = 'An executor is the person appointed to carry out the instructions in a will. For estates exceeding BDT 50 lakh, it is strongly recommended to appoint a trusted executor.';
    } else if (question.includes('asset') || question.includes('propert')) {
      reply = 'Assets in a will include real estate, bank accounts, investments, agricultural land, and personal property. Each must be clearly described and assigned to a beneficiary.';
    }

    res.json({ success: true, reply });
  } catch (error) {
    console.error('Chat error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== LEGAL FLAGS ROUTES ====================
app.get('/api/v1/flags/:willId', async (req, res) => {
  try {
    let flags;
    if (mongoConnected) {
      flags = await LegalFlag.find({ willId: req.params.willId }).sort({ createdAt: -1 });
    } else {
      flags = inMemoryDB.legalFlags.get(req.params.willId) || [];
    }
    res.json({ success: true, data: flags });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/v1/flags/:willId/summary', async (req, res) => {
  try {
    let flags;
    if (mongoConnected) {
      flags = await LegalFlag.find({ willId: req.params.willId });
    } else {
      flags = inMemoryDB.legalFlags.get(req.params.willId) || [];
    }
    const summary = {
      critical: flags.filter(f => f.severity === 'critical' && f.status === 'open').length,
      warning: flags.filter(f => f.severity === 'warning' && (f.status === 'open' || f.status === 'needs_human_approval')).length,
      info: flags.filter(f => f.severity === 'info' && f.status === 'open').length,
      resolved: flags.filter(f => f.status === 'resolved' || f.status === 'dismissed').length
    };
    res.json({ success: true, data: summary });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/v1/flags/scan/:willId', async (req, res) => {
  try {
    const { willId } = req.params;
    let willData = getWillData(willId);
    if (!willData && mongoConnected) willData = await getMongoWillData(willId);
    if (!willData) willData = inMemoryDB.wills.get(sampleWillId);

    const newFlags = analyzeLegalFlags(willId, willData);

    if (mongoConnected) {
      await LegalFlag.deleteMany({ willId, status: { $in: ['open', 'needs_human_approval'] } });
      if (newFlags.length > 0) await LegalFlag.insertMany(newFlags);
    }
    inMemoryDB.legalFlags.set(willId, newFlags);

    res.json({ success: true, message: 'Scan completed.', data: newFlags });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.patch('/api/v1/flags/:flagId/resolve', async (req, res) => {
  try {
    const { status, verifierNote } = req.body;
    const { flagId } = req.params;

    if (mongoConnected) {
      const flag = await LegalFlag.findByIdAndUpdate(
        flagId,
        { status, verifierNote, resolvedAt: ['resolved', 'dismissed'].includes(status) ? new Date() : undefined },
        { new: true }
      );
      return res.json({ success: true, data: flag });
    }

    for (const [, flags] of inMemoryDB.legalFlags) {
      const idx = flags.findIndex(f => f._id === flagId);
      if (idx !== -1) {
        flags[idx].status = status;
        flags[idx].verifierNote = verifierNote;
        if (['resolved', 'dismissed'].includes(status)) flags[idx].resolvedAt = new Date();
        return res.json({ success: true, data: flags[idx] });
      }
    }
    res.status(404).json({ success: false, message: 'Flag not found' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all death events (admin view)
app.get('/api/v1/death-events', async (req, res) => {
  try {
    let events;
    if (mongoConnected) {
      events = await DeathEvent.find().sort({ createdAt: -1 });
    } else {
      events = inMemoryDB.deathEvents;
    }
    res.json({ success: true, data: events });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== WILL ROUTES ====================
app.get('/api/v1/wills/:willId', async (req, res) => {
  try {
    const { willId } = req.params;
    let willData = getWillData(willId);
    if (!willData && mongoConnected) willData = await getMongoWillData(willId);
    if (!willData) return res.status(404).json({ success: false, message: 'Will not found' });
    res.json({ success: true, data: willData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/v1/wills', async (req, res) => {
  try {
    let wills;
    if (mongoConnected) {
      wills = await Will.find().sort({ createdAt: -1 });
    } else {
      wills = Array.from(inMemoryDB.wills.values());
    }
    res.json({ success: true, data: wills });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== SEED ROUTE ====================
app.post('/api/v1/seed', async (req, res) => {
  try {
    if (mongoConnected) {
      await Will.findOneAndUpdate({ willId: sampleWillId }, inMemoryDB.wills.get(sampleWillId), { upsert: true });
    }
    res.json({ success: true, message: 'Sample data seeded successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🤖 AI Provider: ${anthropic ? 'Anthropic Claude' : 'Rule-based fallback'}`);
  console.log(`📦 Storage: ${mongoConnected ? 'MongoDB' : 'In-memory'}`);
});
