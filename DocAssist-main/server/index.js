import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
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
const USER_STORAGE_FILE = path.join(__dirname, 'user-pdf-storage.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Create uploads directory if it doesn't exist
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// ============================================================================
// MULTER CONFIGURATION FOR FILE UPLOADS
// ============================================================================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// ============================================================================
// SUPPORTED MODELS
// ============================================================================
const MODEL_MAP = {
  'gemini-2.5-flash': 'gemini-2.5-flash',
  'gemini-2.5-flash-lite': 'gemini-2.5-flash-lite',
};

const getModelName = (modelKey) => {
  return MODEL_MAP[modelKey] || 'gemini-2.5-flash';
};

// ============================================================================
// STORAGE: Default PDF and User PDF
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

const loadUserStorage = () => {
  try {
    if (fs.existsSync(USER_STORAGE_FILE)) {
      const data = fs.readFileSync(USER_STORAGE_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('❌ Error loading user storage:', error);
  }
  return { fileUri: null, fileId: null, uploadedAt: null, localPath: null, originalName: null };
};

const saveUserStorage = (storage) => {
  try {
    fs.writeFileSync(USER_STORAGE_FILE, JSON.stringify(storage, null, 2));
  } catch (error) {
    console.error('❌ Error saving user storage:', error);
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
// UPLOAD DEFAULT PDF TO GEMINI
// ============================================================================
const uploadDefaultPDF = async () => {
  try {
    console.log('\n🔄 Uploading default PDF to Gemini...');

    if (!fs.existsSync(DEFAULT_PDF_PATH)) {
      console.error('❌ Default PDF not found at:', DEFAULT_PDF_PATH);
      return null;
    }

    const uploadResponse = await fileManager.uploadFile(DEFAULT_PDF_PATH, {
      mimeType: 'application/pdf',
      displayName: 'default.pdf',
    });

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
// DELETE OLD PDF FROM GEMINI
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
// DELETE USER PDF (Local + Gemini)
// ============================================================================
const deleteUserPDF = async () => {
  const userStorage = loadUserStorage();
  
  if (!userStorage.fileUri) {
    console.log('ℹ️  No user PDF to delete');
    return;
  }

  console.log('\n🗑️  DELETING USER PDF');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  // Delete from Gemini
  if (userStorage.fileId) {
    await deleteOldPDF(userStorage.fileId);
  }

  // Delete local file
  if (userStorage.localPath && fs.existsSync(userStorage.localPath)) {
    try {
      fs.unlinkSync(userStorage.localPath);
      console.log('🗑️  Deleted local file:', userStorage.localPath);
    } catch (error) {
      console.error('❌ Error deleting local file:', error.message);
    }
  }

  // Clear user storage
  saveUserStorage({ 
    fileUri: null, 
    fileId: null, 
    uploadedAt: null, 
    localPath: null,
    originalName: null 
  });

  console.log('✅ User PDF deleted successfully');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
};

// ============================================================================
// REFRESH DEFAULT PDF (Delete old, upload new)
// ============================================================================
const refreshDefaultPDF = async () => {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔄 48-HOUR DEFAULT PDF REFRESH TRIGGERED');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const storage = loadStorage();

  if (storage.fileId) {
    await deleteOldPDF(storage.fileId);
  }

  await uploadDefaultPDF();

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
};

// ============================================================================
// CHECK USER PDF EXPIRY (Runs every hour)
// ============================================================================
const checkUserPDFExpiry = async () => {
  const userStorage = loadUserStorage();
  
  if (!userStorage.uploadedAt) return;

  const uploadTime = userStorage.uploadedAt;
  const now = Date.now();
  const hoursPassed = (now - uploadTime) / (1000 * 60 * 60);

  // Delete after 48 hours
  if (hoursPassed >= 48) {
    console.log('\n⏰ User PDF has expired (48 hours passed)');
    await deleteUserPDF();
  }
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
// CRON JOBS
// ============================================================================
// Refresh default PDF every 48 hours (at midnight every 2 days)
cron.schedule('0 0 */2 * *', () => {
  refreshDefaultPDF();
});

// Check user PDF expiry every hour
cron.schedule('0 * * * *', () => {
  checkUserPDFExpiry();
});

console.log('⏰ Cron jobs scheduled:');
console.log('   - Default PDF refresh: every 48 hours');
console.log('   - User PDF expiry check: every hour\n');

// ============================================================================
// UPLOAD USER PDF ENDPOINT
// ============================================================================
app.post('/upload-pdf', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📤 USER PDF UPLOAD REQUEST');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📄 File:', req.file.originalname);
    console.log('📦 Size:', (req.file.size / 1024 / 1024).toFixed(2), 'MB');

    // Delete old user PDF if exists
    const oldUserStorage = loadUserStorage();
    if (oldUserStorage.fileUri) {
      console.log('🗑️  Deleting previous user PDF...');
      await deleteUserPDF();
    }

    // Upload to Gemini
    console.log('⏳ Uploading to Gemini File API...');
    const uploadResponse = await fileManager.uploadFile(req.file.path, {
      mimeType: 'application/pdf',
      displayName: req.file.originalname,
    });

    let file = uploadResponse.file;
    console.log('⏳ Processing file...');
    
    while (file.state === 'PROCESSING') {
      await new Promise(resolve => setTimeout(resolve, 2000));
      file = await fileManager.getFile(file.name);
    }

    if (file.state === 'FAILED') {
      throw new Error('File processing failed');
    }

    // Save user PDF info
    const userStorage = {
      fileUri: file.uri,
      fileId: file.name,
      uploadedAt: Date.now(),
      localPath: req.file.path,
      originalName: req.file.originalname,
    };

    saveUserStorage(userStorage);

    console.log('✅ USER PDF UPLOADED SUCCESSFULLY!');
    console.log('   📄 File URI:', userStorage.fileUri);
    console.log('   🆔 File ID:', userStorage.fileId);
    console.log('   ⏰ Will expire in: 48 hours');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    res.json({
      success: true,
      fileUri: userStorage.fileUri,
      fileName: req.file.originalname,
      expiresIn: '48 hours',
    });

  } catch (error) {
    console.error('❌ Upload error:', error);
    
    // Clean up local file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({ 
      error: 'Failed to upload PDF',
      details: error.message 
    });
  }
});

// ============================================================================
// DELETE USER PDF ENDPOINT (Manual delete)
// ============================================================================
app.delete('/delete-user-pdf', async (req, res) => {
  try {
    await deleteUserPDF();
    res.json({ success: true, message: 'User PDF deleted successfully' });
  } catch (error) {
    console.error('❌ Delete error:', error);
    res.status(500).json({ 
      error: 'Failed to delete user PDF',
      details: error.message 
    });
  }
});

// ============================================================================
// GET ACTIVE PDF INFO
// ============================================================================
app.get('/active-pdf', (req, res) => {
  const userStorage = loadUserStorage();
  const defaultStorage = loadStorage();

  // If user PDF exists and is not expired, use it
  if (userStorage.fileUri && userStorage.uploadedAt) {
    const hoursPassed = (Date.now() - userStorage.uploadedAt) / (1000 * 60 * 60);
    if (hoursPassed < 48) {
      return res.json({
        type: 'user',
        fileUri: userStorage.fileUri,
        fileName: userStorage.originalName,
        uploadedAt: new Date(userStorage.uploadedAt).toISOString(),
        expiresAt: new Date(userStorage.uploadedAt + 48 * 60 * 60 * 1000).toISOString(),
      });
    }
  }

  // Otherwise use default PDF
  res.json({
    type: 'default',
    fileUri: defaultStorage.fileUri,
    fileName: 'default.pdf',
    uploadedAt: defaultStorage.uploadedAt ? new Date(defaultStorage.uploadedAt).toISOString() : null,
  });
});

// ============================================================================
// CHAT ENDPOINT: Uses user PDF if available, otherwise default PDF
// ============================================================================
app.post('/chat', async (req, res) => {
  const { message, model: modelKey } = req.body || {};

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const modelName = getModelName(modelKey);
  
  // Determine which PDF to use
  const userStorage = loadUserStorage();
  const defaultStorage = loadStorage();
  
  let activeFileUri = null;
  let pdfType = 'default';

  // Check if user PDF exists and is not expired
  if (userStorage.fileUri && userStorage.uploadedAt) {
    const hoursPassed = (Date.now() - userStorage.uploadedAt) / (1000 * 60 * 60);
    if (hoursPassed < 48) {
      activeFileUri = userStorage.fileUri;
      pdfType = 'user';
    }
  }

  // Fallback to default PDF
  if (!activeFileUri) {
    activeFileUri = defaultStorage.fileUri;
  }

  if (!activeFileUri) {
    console.error('❌ No PDF available');
    return res.status(500).json({ 
      error: 'No PDF document available. Please upload a PDF or wait for default PDF to load.' 
    });
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('💬 CHAT REQUEST');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📝 Message:', message.substring(0, 100) + (message.length > 100 ? '...' : ''));
  console.log('🤖 Model:', modelName);
  console.log('📄 PDF Type:', pdfType.toUpperCase());
  console.log('📎 File URI:', activeFileUri);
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
                fileUri: activeFileUri,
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
  const defaultStorage = loadStorage();
  const userStorage = loadUserStorage();
  
  let userPdfStatus = 'none';
  if (userStorage.fileUri) {
    const hoursPassed = (Date.now() - userStorage.uploadedAt) / (1000 * 60 * 60);
    userPdfStatus = hoursPassed < 48 ? 'active' : 'expired';
  }

  res.json({
    status: 'ok',
    defaultPdf: {
      loaded: !!defaultStorage.fileUri,
      uploadedAt: defaultStorage.uploadedAt ? new Date(defaultStorage.uploadedAt).toISOString() : null,
    },
    userPdf: {
      status: userPdfStatus,
      fileName: userStorage.originalName || null,
      uploadedAt: userStorage.uploadedAt ? new Date(userStorage.uploadedAt).toISOString() : null,
      expiresAt: userStorage.uploadedAt ? new Date(userStorage.uploadedAt + 48 * 60 * 60 * 1000).toISOString() : null,
    },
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