import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleAIFileManager } from '@google/generative-ai/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import cron from 'node-cron';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3003;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const DEFAULT_PDF_PATH = path.join(__dirname, '../public/documents/default.pdf');
const STORAGE_FILE = path.join(__dirname, 'default-pdf-storage.json');

// ============================================================================
// SUPPORTED MODELS (Removed Gemini 2.5 Pro as requested)
// ============================================================================
const MODEL_MAP = {
  'gemini-2.5-flash': 'gemini-2.5-flash',
  'gemini-2.5-flash-lite': 'gemini-2.5-flash-lite',
};

const getModelName = (modelKey) => {
  return MODEL_MAP[modelKey] || 'gemini-2.5-flash';
};

// ============================================================================
// STORAGE: Only stores DEFAULT PDF info (no user uploads)
// ============================================================================
const loadStorage = () => {
  try {
    if (fs.existsSync(STORAGE_FILE)) {
      const data = fs.readFileSync(STORAGE_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('❌ Error loading storage:', error);
  }
  return { fileUri: null, fileId: null, uploadedAt: null };
};

const saveStorage = (storage) => {
  try {
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(storage, null, 2));
  } catch (error) {
    console.error('❌ Error saving storage:', error);
  }
};

const app = express();
app.use(cors());
app.use(express.json());

if (!GEMINI_API_KEY) {
  console.error('❌ GEMINI_API_KEY is not set! Chat will not work.');
  process.exit(1);
}

const fileManager = new GoogleAIFileManager(GEMINI_API_KEY);
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// ============================================================================
// UPLOAD DEFAULT PDF TO GEMINI (Called on startup and every 48 hours)
// ============================================================================
const uploadDefaultPDF = async () => {
  try {
    console.log('\n🔄 Uploading default PDF to Gemini...');

    if (!fs.existsSync(DEFAULT_PDF_PATH)) {
      console.error('❌ Default PDF not found at:', DEFAULT_PDF_PATH);
      return null;
    }

    // Upload the default PDF
    const uploadResponse = await fileManager.uploadFile(DEFAULT_PDF_PATH, {
      mimeType: 'application/pdf',
      displayName: 'default.pdf',
    });

    // Wait for file to be processed
    let file = uploadResponse.file;
    console.log('⏳ File uploaded, waiting for processing...');
    
    while (file.state === 'PROCESSING') {
      await new Promise(resolve => setTimeout(resolve, 2000));
      file = await fileManager.getFile(file.name);
      console.log('   Status:', file.state);
    }

    if (file.state === 'FAILED') {
      throw new Error('File processing failed');
    }

    // Save the new fileUri
    const storage = {
      fileUri: file.uri,
      fileId: file.name,
      uploadedAt: Date.now(),
    };

    saveStorage(storage);

    console.log('✅ DEFAULT PDF UPLOADED SUCCESSFULLY!');
    console.log('   📄 File URI:', storage.fileUri);
    console.log('   🆔 File ID:', storage.fileId);
    console.log('   ⏰ Uploaded at:', new Date().toISOString());
    console.log('   🔄 Next refresh: 48 hours\n');

    return storage;
  } catch (error) {
    console.error('❌ Error uploading default PDF:', error.message);
    return null;
  }
};

// ============================================================================
// DELETE OLD DEFAULT PDF FROM GEMINI (Before uploading new one)
// ============================================================================
const deleteOldPDF = async (fileId) => {
  if (!fileId) return;
  
  try {
    await fileManager.deleteFile(fileId);
    console.log('🗑️  Deleted old PDF from Gemini:', fileId);
  } catch (error) {
    console.warn('⚠️  Could not delete old PDF (it might have auto-expired):', error.message);
  }
};

// ============================================================================
// REFRESH DEFAULT PDF (Delete old, upload new)
// ============================================================================
const refreshDefaultPDF = async () => {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔄 48-HOUR REFRESH TRIGGERED');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const storage = loadStorage();

  // Delete old file from Gemini if it exists
  if (storage.fileId) {
    await deleteOldPDF(storage.fileId);
  }

  // Upload new version
  await uploadDefaultPDF();

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
};

// ============================================================================
// INITIALIZE: Upload default PDF on server start
// ============================================================================
(async () => {
  console.log('\n🚀 SERVER STARTING...\n');
  await uploadDefaultPDF();
  console.log('✅ Server initialization complete!\n');
})();

// ============================================================================
// CRON JOB: Refresh default PDF every 48 hours
// ============================================================================
// Runs at midnight every 2 days: "0 0 */2 * *"
cron.schedule('0 0 */2 * *', () => {
  refreshDefaultPDF();
});

console.log('⏰ Cron job scheduled: Default PDF will refresh every 48 hours');

// ============================================================================
// CHAT ENDPOINT: Always uses the current default PDF
// ============================================================================
app.post('/chat', async (req, res) => {
  const { message, model: modelKey } = req.body || {};

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const modelName = getModelName(modelKey);
  const storage = loadStorage();

  // Check if default PDF is ready
  if (!storage.fileUri) {
    console.error('❌ Default PDF not initialized');
    return res.status(500).json({ 
      error: 'Something went wrong while generating the answer.' 
    });
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('💬 CHAT REQUEST');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📝 Message:', message.substring(0, 100) + (message.length > 100 ? '...' : ''));
  console.log('🤖 Model:', modelName);
  console.log('📄 Using Default PDF:', storage.fileUri);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  try {
    const model = genAI.getGenerativeModel({ model: modelName });

    const structuredPrompt = `Answer the question using ONLY the content from the provided PDF document. 
Structure your response in the following format using bullet points:

• Overview
  [Provide a brief overview/summary of the answer]

• Key Points/Roles
  [List the key points, roles, or important information relevant to the question as bullet points]

• Page References
  [Cite specific page numbers in the format [Page X] where X is the page number. List all relevant pages mentioned in your answer.]

• Suggested Questions
  [Suggest 2-3 related questions the user might want to ask next]

Important:
- Use ONLY information from the provided PDF document
- Always cite page numbers like [Page X] when referencing specific content
- Be accurate and specific
- Format the response clearly with bullet points (•) for each main section
- Use sub-bullet points (-) for details within each section`;

    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            { text: structuredPrompt },
            {
              fileData: {
                fileUri: storage.fileUri,
                mimeType: 'application/pdf',
              },
            },
            { text: `\n\nQuestion: ${message}` },
          ],
        },
      ],
    });

    const reply = result?.response?.text?.() || 'Unable to generate a response.';

    console.log('✅ Response generated successfully');
    console.log('   Length:', reply.length, 'characters\n');

    return res.json({ reply });
  } catch (error) {
    console.error('❌ Error generating content:', error.message);
    
    return res.status(500).json({ 
      error: 'Something went wrong while generating the answer.',
    });
  }
});

// ============================================================================
// HEALTH CHECK ENDPOINT
// ============================================================================
app.get('/health', (req, res) => {
  const storage = loadStorage();
  res.json({
    status: 'ok',
    defaultPdfLoaded: !!storage.fileUri,
    lastUploadedAt: storage.uploadedAt ? new Date(storage.uploadedAt).toISOString() : null,
  });
});

// ============================================================================
// START SERVER
// ============================================================================
app.listen(PORT, () => {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
});