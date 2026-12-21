import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Middleware to intercept SEO bot rewrites from vercel.json
app.use((req, res, next) => {
  if (req.query.seo_bot === 'true') {
    req.url = '/api/seo-bot';
  }
  next();
});

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function uploadToSupabase(base64Str, filename) {
  if (!base64Str.startsWith('data:image')) return base64Str;

  const matches = base64Str.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) return base64Str;

  const mimeType = matches[1];
  const buffer = Buffer.from(matches[2], 'base64');
  const ext = mimeType.split('/')[1];
  const finalName = `${filename}_${Date.now()}.${ext}`;

  const { data, error } = await supabase.storage
    .from('anthology-images')
    .upload(finalName, buffer, { contentType: mimeType, upsert: true });

  if (error) throw error;

  const { data: publicUrlData } = supabase.storage
    .from('anthology-images')
    .getPublicUrl(finalName);

  return publicUrlData.publicUrl;
}

let connectPromise = null;
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return;
  if (!connectPromise) {
    connectPromise = mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10
    }).then(() => {
      console.log('MongoDB connected');
    }).catch((error) => {
      connectPromise = null;
      console.error('MongoDB connection error:', error);
      throw error;
    });
  }
  return connectPromise;
};

const DB_FREE_PATHS = new Set([
  '/api/login',
  '/api/supabase-creds',
  '/api/upload',
  '/api/upload-token',
  '/api/itunes/lookup'
]);

app.use(async (req, res, next) => {
  if (DB_FREE_PATHS.has(req.path)) return next();
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ error: 'Database connection failed: ' + err.message });
  }
});

function setPublicCache(req, res, maxAge = 30, sMaxAge = 120, swr = 600) {
  if (req.headers.authorization) {
    res.setHeader('Cache-Control', 'no-store');
  } else {
    res.setHeader('Vary', 'Authorization');
    res.setHeader('Cache-Control', `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}`);
  }
}

const itunesCache = new Map();
const ITUNES_CACHE_TTL_MS = 60 * 60 * 1000;
const ITUNES_CACHE_MAX = 200;

// Schemas
const chapterSchema = new mongoose.Schema({
  title: String,
  titleEn: String,
  order: { type: Number, default: 0 },
  image: String,
  imageCredit: { type: String, default: '' },
  isIntermission: { type: Boolean, default: false },
  isVent: { type: Boolean, default: false },
  content: String,
  contentEn: String,
  writersNote: String,
  writersNoteEn: String,
  theme: { type: String, default: 'winter' }
});

chapterSchema.index({ order: 1 });

const poemSchema = new mongoose.Schema({
  title: String,
  titleEn: String,
  content: String,
  contentEn: String,
  chapterId: mongoose.Schema.Types.ObjectId,
  order: { type: Number, default: 0 },
  image: String,
  imageCredit: { type: String, default: '' },
  theme: { type: String, default: 'none' }
});

poemSchema.index({ chapterId: 1, order: 1 });
poemSchema.index({ order: 1 });

const trackSchema = new mongoose.Schema({
  title: String,
  artist: String,
  audioUrl: String,
  category: { type: String, enum: ['production', 'djing'], default: 'production' },
  mixUrl: { type: String, default: '' },
  bpm: { type: String, default: '' },
  order: { type: Number, default: 0 }
});
trackSchema.index({ order: 1 });
trackSchema.index({ category: 1, order: 1 });

const videoSchema = new mongoose.Schema({
  url: String,
  author: String,
  description: String,
  likes: { type: Number, default: 0 },
  comments: { type: Number, default: 0 },
  order: { type: Number, default: 0 }
});
videoSchema.index({ order: 1 });

const visualSchema = new mongoose.Schema({
  titleEn: String,
  titleEs: String,
  techniqueEn: String,
  techniqueEs: String,
  author: String,
  descriptionEn: String,
  descriptionEs: String,
  year: String,
  image: String,
  order: { type: Number, default: 0 }
});
visualSchema.index({ order: 1 });

const devProjectSchema = new mongoose.Schema({
  titleEn: String,
  titleEs: String,
  command: String,
  descriptionEn: String,
  descriptionEs: String,
  techStack: String,
  year: String,
  liveUrl: String,
  repoUrl: String,
  image: String,
  terminalColor: String,
  order: { type: Number, default: 0 }
});
devProjectSchema.index({ order: 1 });

const gameSchema = new mongoose.Schema({
  title: String,
  genreEn: String,
  genreEs: String,
  descriptionEn: String,
  descriptionEs: String,
  previewVideoUrl: String,
  playEmbedUrl: String,
  externalUrl: String,
  externalLabelEn: String,
  externalLabelEs: String,
  order: { type: Number, default: 0 }
});
gameSchema.index({ order: 1 });

const aboutSchema = new mongoose.Schema({
  key: { type: String, default: 'main', unique: true },
  titleEn: { type: String, default: '' },
  titleEs: { type: String, default: '' },
  subtitleEn: { type: String, default: '' },
  subtitleEs: { type: String, default: '' },
  bioEn: { type: String, default: '' },
  bioEs: { type: String, default: '' },
  projectsIntroEn: { type: String, default: '' },
  projectsIntroEs: { type: String, default: '' },
  portraitImage: { type: String, default: '' },
  portraitCredit: { type: String, default: '' },
  projectBlurbs: {
    lettersEn: { type: String, default: '' },
    lettersEs: { type: String, default: '' },
    visualsEn: { type: String, default: '' },
    visualsEs: { type: String, default: '' },
    videoEn: { type: String, default: '' },
    videoEs: { type: String, default: '' },
    gamesEn: { type: String, default: '' },
    gamesEs: { type: String, default: '' },
    devEn: { type: String, default: '' },
    devEs: { type: String, default: '' },
    musicEn: { type: String, default: '' },
    musicEs: { type: String, default: '' }
  },
  writersNoteEn: { type: String, default: '' },
  writersNoteEs: { type: String, default: '' },
  updatedAt: { type: Date, default: Date.now }
});

const cardSchema = new mongoose.Schema({
  key: { type: String, default: 'main', unique: true },
  name: { type: String, default: '' },
  handle: { type: String, default: '' },
  taglineEn: { type: String, default: '' },
  taglineEs: { type: String, default: '' },
  avatarImage: { type: String, default: '' },
  footerNoteEn: { type: String, default: '' },
  footerNoteEs: { type: String, default: '' },
  links: [
    {
      titleEn: { type: String, default: '' },
      titleEs: { type: String, default: '' },
      url: { type: String, default: '' },
      icon: { type: String, default: 'link' },
      enabled: { type: Boolean, default: true }
    }
  ],
  updatedAt: { type: Date, default: Date.now }
});

const Chapter = mongoose.model('Chapter', chapterSchema);
const Poem = mongoose.model('Poem', poemSchema);
const Track = mongoose.model('Track', trackSchema);
const Video = mongoose.model('Video', videoSchema);
const Visual = mongoose.model('Visual', visualSchema);
const DevProject = mongoose.model('DevProject', devProjectSchema);
const Game = mongoose.model('Game', gameSchema);
const About = mongoose.model('About', aboutSchema);
const Card = mongoose.model('Card', cardSchema);

const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization;
  if (token === `Bearer ${process.env.ADMIN_TOKEN}`) {
    next();
  } else {
    res.status(401).json({ error: 'Unauthorized' });
  }
};

app.post('/api/login', (req, res) => {
  const { password } = req.body;
  if (password === process.env.ADMIN_PASSWORD) {
    res.json({ token: process.env.ADMIN_TOKEN });
  } else {
    res.status(401).json({ error: 'Invalid password' });
  }
});

app.get('/api/supabase-creds', authMiddleware, (req, res) => {
  res.json({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY // Actually we don't need this anymore but keeping for compatibility
  });
});

app.post('/api/upload', authMiddleware, async (req, res) => {
  try {
    const { image, filename } = req.body;
    if (!image) return res.status(400).json({ error: 'No image provided' });
    const url = await uploadToSupabase(image, filename || 'upload');
    res.json({ url });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/upload-token', authMiddleware, async (req, res) => {
  try {
    const { filename, ext } = req.body;
    const finalName = `${filename || 'upload'}_${Date.now()}.${ext || 'jpg'}`;
    
    const { data, error } = await supabase.storage
      .from('anthology-images')
      .createSignedUploadUrl(finalName);
      
    if (error) throw error;
    
    res.json({ token: data.token, path: data.path });
  } catch (error) {
    console.error('Signed URL error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/chapters', async (req, res) => {
  try {
    setPublicCache(req, res);
    if (req.query.lean === 'true') {
      const chapters = await Chapter.find().select('-content -contentEn').lean().sort({ order: 1 }).allowDiskUse(true);
      const mapped = chapters.map(c => {
        const hasImage = !!c.image;
        delete c.image;
        return { ...c, hasImage };
      });
      return res.json(mapped);
    }
    const chapters = await Chapter.find().lean().sort({ order: 1 }).allowDiskUse(true);
    res.json(chapters);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/chapters/:id', async (req, res) => {
  try {
    setPublicCache(req, res);
    const chapter = await Chapter.findById(req.params.id).lean();
    res.json(chapter);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/chapters', authMiddleware, async (req, res) => {
  try {
    if (req.body.image && req.body.image.startsWith('data:image')) {
      const chapterId = new mongoose.Types.ObjectId();
      req.body._id = chapterId;
      req.body.image = await uploadToSupabase(req.body.image, `chapter_${chapterId}`);
    }
    const chapter = new Chapter(req.body);
    await chapter.save();
    res.json(chapter);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/chapters/reorder', authMiddleware, async (req, res) => {
  try {
    const { orderedIds } = req.body;
    const promises = orderedIds.map((id, index) => 
      Chapter.findByIdAndUpdate(id, { order: index })
    );
    await Promise.all(promises);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/chapters/:id', authMiddleware, async (req, res) => {
  try {
    if (req.body.image && req.body.image.startsWith('data:image')) {
      req.body.image = await uploadToSupabase(req.body.image, `chapter_${req.params.id}`);
    }
    const chapter = await Chapter.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    res.json(chapter);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/chapters/:id', authMiddleware, async (req, res) => {
  try {
    await Chapter.findByIdAndDelete(req.params.id);
    await Poem.deleteMany({ chapterId: req.params.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/poems', async (req, res) => {
  try {
    setPublicCache(req, res);
    const filter = req.query.chapterId ? { chapterId: req.query.chapterId } : {};
    if (req.query.lean === 'true') {
      const poems = await Poem.find(filter).select('-content -contentEn').lean().sort({ order: 1 }).allowDiskUse(true);
      const mapped = poems.map(p => {
        const hasImage = !!p.image;
        delete p.image;
        return { ...p, hasImage };
      });
      return res.json(mapped);
    }
    const poems = await Poem.find(filter).lean().sort({ order: 1 }).allowDiskUse(true);
    res.json(poems);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/poems/:id', async (req, res) => {
  try {
    setPublicCache(req, res);
    const poem = await Poem.findById(req.params.id).lean();
    res.json(poem);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/poems', authMiddleware, async (req, res) => {
  try {
    if (req.body.image && req.body.image.startsWith('data:image')) {
      const poemId = new mongoose.Types.ObjectId();
      req.body._id = poemId;
      req.body.image = await uploadToSupabase(req.body.image, `poem_${poemId}`);
    }
    const poem = new Poem(req.body);
    await poem.save();
    res.json(poem);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/poems/reorder', authMiddleware, async (req, res) => {
  try {
    const { orderedIds } = req.body;
    const promises = orderedIds.map((id, index) => 
      Poem.findByIdAndUpdate(id, { order: index })
    );
    await Promise.all(promises);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/poems/:id', authMiddleware, async (req, res) => {
  try {
    if (req.body.image && req.body.image.startsWith('data:image')) {
      req.body.image = await uploadToSupabase(req.body.image, `poem_${req.params.id}`);
    }
    const poem = await Poem.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    res.json(poem);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/poems/:id', authMiddleware, async (req, res) => {
  try {
    await Poem.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Tracks ---
app.get('/api/tracks', async (req, res) => {
  try {
    setPublicCache(req, res);
    let filter = {};
    if (req.query.category === 'djing') {
      filter = { category: 'djing' };
    } else if (req.query.category === 'production') {
      filter = { $or: [{ category: 'production' }, { category: { $exists: false } }] };
    }
    const tracks = await Track.find(filter).lean().sort({ order: 1 });
    res.json(tracks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/tracks', authMiddleware, async (req, res) => {
  try {
    const track = new Track(req.body);
    await track.save();
    res.json(track);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/tracks/reorder', authMiddleware, async (req, res) => {
  try {
    const { orderedIds } = req.body;
    const promises = orderedIds.map((id, index) => 
      Track.findByIdAndUpdate(id, { order: index })
    );
    await Promise.all(promises);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/tracks/:id', authMiddleware, async (req, res) => {
  try {
    const track = await Track.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    res.json(track);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/tracks/:id', authMiddleware, async (req, res) => {
  try {
    await Track.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Videos ---
app.get('/api/videos', async (req, res) => {
  try {
    setPublicCache(req, res);
    const videos = await Video.find().lean().sort({ order: 1 });
    res.json(videos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/videos', authMiddleware, async (req, res) => {
  try {
    const video = new Video(req.body);
    await video.save();
    res.json(video);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/videos/reorder', authMiddleware, async (req, res) => {
  try {
    const { orderedIds } = req.body;
    const promises = orderedIds.map((id, index) => 
      Video.findByIdAndUpdate(id, { order: index })
    );
    await Promise.all(promises);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/videos/:id', authMiddleware, async (req, res) => {
  try {
    const video = await Video.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    res.json(video);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/videos/:id', authMiddleware, async (req, res) => {
  try {
    await Video.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Visuals ---
app.get('/api/visuals', async (req, res) => {
  try {
    setPublicCache(req, res);
    const visuals = await Visual.find().lean().sort({ order: 1 });
    res.json(visuals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/visuals', authMiddleware, async (req, res) => {
  try {
    if (req.body.image && req.body.image.startsWith('data:image')) {
      const visualId = new mongoose.Types.ObjectId();
      req.body._id = visualId;
      req.body.image = await uploadToSupabase(req.body.image, `visual_${visualId}`);
    }
    const visual = new Visual(req.body);
    await visual.save();
    res.json(visual);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/visuals/reorder', authMiddleware, async (req, res) => {
  try {
    const { orderedIds } = req.body;
    const promises = orderedIds.map((id, index) => 
      Visual.findByIdAndUpdate(id, { order: index })
    );
    await Promise.all(promises);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/visuals/:id', authMiddleware, async (req, res) => {
  try {
    if (req.body.image && req.body.image.startsWith('data:image')) {
      req.body.image = await uploadToSupabase(req.body.image, `visual_${req.params.id}`);
    }
    const visual = await Visual.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    res.json(visual);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/visuals/:id', authMiddleware, async (req, res) => {
  try {
    await Visual.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Dev Projects ---
app.get('/api/dev-projects', async (req, res) => {
  try {
    setPublicCache(req, res);
    const devProjects = await DevProject.find().lean().sort({ order: 1 });
    res.json(devProjects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/dev-projects', authMiddleware, async (req, res) => {
  try {
    if (req.body.image && req.body.image.startsWith('data:image')) {
      const devId = new mongoose.Types.ObjectId();
      req.body._id = devId;
      req.body.image = await uploadToSupabase(req.body.image, `dev_${devId}`);
    }
    const devProject = new DevProject(req.body);
    await devProject.save();
    res.json(devProject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/dev-projects/reorder', authMiddleware, async (req, res) => {
  try {
    const { orderedIds } = req.body;
    const promises = orderedIds.map((id, index) =>
      DevProject.findByIdAndUpdate(id, { order: index })
    );
    await Promise.all(promises);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/dev-projects/:id', authMiddleware, async (req, res) => {
  try {
    if (req.body.image && req.body.image.startsWith('data:image')) {
      req.body.image = await uploadToSupabase(req.body.image, `dev_${req.params.id}`);
    }
    const devProject = await DevProject.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    res.json(devProject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/dev-projects/:id', authMiddleware, async (req, res) => {
  try {
    await DevProject.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Games ---
app.get('/api/games', async (req, res) => {
  try {
    setPublicCache(req, res);
    const games = await Game.find().lean().sort({ order: 1 });
    res.json(games);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/games', authMiddleware, async (req, res) => {
  try {
    const game = new Game(req.body);
    await game.save();
    res.json(game);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/games/reorder', authMiddleware, async (req, res) => {
  try {
    const { orderedIds } = req.body;
    const promises = orderedIds.map((id, index) =>
      Game.findByIdAndUpdate(id, { order: index })
    );
    await Promise.all(promises);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/games/:id', authMiddleware, async (req, res) => {
  try {
    const game = await Game.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    res.json(game);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/games/:id', authMiddleware, async (req, res) => {
  try {
    await Game.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- About Entry (Singleton) ---
app.get('/api/about', async (req, res) => {
  try {
    setPublicCache(req, res);
    const about = await About.findOne({ key: 'main' }).lean();
    res.json(about || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/about', authMiddleware, async (req, res) => {
  try {
    const payload = { ...req.body, key: 'main', updatedAt: new Date() };
    delete payload._id;
    const about = await About.findOneAndUpdate(
      { key: 'main' },
      { $set: payload },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    res.json(about);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Card View Entry (Singleton) ---
app.get('/api/card', async (req, res) => {
  try {
    setPublicCache(req, res);
    const card = await Card.findOne({ key: 'main' }).lean();
    res.json(card || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/card', authMiddleware, async (req, res) => {
  try {
    const payload = { ...req.body, key: 'main', updatedAt: new Date() };
    delete payload._id;
    const card = await Card.findOneAndUpdate(
      { key: 'main' },
      { $set: payload },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    res.json(card);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/images/random', async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const count = parseInt(req.query.count) || 5;
    const [chapters, poems] = await Promise.all([
      Chapter.aggregate([
        { $match: { image: { $exists: true, $ne: '' } } },
        { $sample: { size: count } },
        { $project: { image: 1 } }
      ]),
      Poem.aggregate([
        { $match: { image: { $exists: true, $ne: '' } } },
        { $sample: { size: count } },
        { $project: { image: 1 } }
      ])
    ]);
    const allImages = [...chapters.map(c => c.image), ...poems.map(p => p.image)];
    const shuffled = allImages.sort(() => 0.5 - Math.random()).slice(0, count);
    res.json(shuffled);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.get('/api/itunes/lookup', async (req, res) => {
  try {
    const { id, entity, limit } = req.query;
    const cacheKey = `${id}|${entity}|${limit || ''}`;
    const now = Date.now();
    const cached = itunesCache.get(cacheKey);
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
    if (cached && now - cached.ts < ITUNES_CACHE_TTL_MS) {
      return res.json(cached.data);
    }
    let url = `https://itunes.apple.com/lookup?id=${encodeURIComponent(id || '')}&entity=${encodeURIComponent(entity || '')}`;
    if (limit) url += `&limit=${encodeURIComponent(limit)}`;
    const response = await fetch(url);
    const data = await response.json();
    if (itunesCache.size >= ITUNES_CACHE_MAX) {
      const oldestKey = itunesCache.keys().next().value;
      itunesCache.delete(oldestKey);
    }
    itunesCache.set(cacheKey, { ts: now, data });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/seo-bot', async (req, res) => {
  // Extract path from X-Forwarded-URI or req.url, but since Vercel rewrites preserve the original path in req.url in some cases,
  // or we can pass it explicitly. Wait, Vercel rewrite preserves original path!
  // But let's check req.headers['x-now-route-matches'] or similar? No, easiest is to pass it.
  // Actually, wait, if we rewrite in vercel.json:
  // destination: "/api/seo-bot?path=$1" (we need to pass the original path!)
  const path = req.query.path || '/';
  
  let ogTitle = 'PATHS By J Violet Luna';
  let ogDescription = 'ART ANTHOLOGY first edition';
  let ogImage = '';
  
  const protocol = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers.host || 'paths.jvluna.com';
  const baseUrl = `${protocol}://${host}`;
  ogImage = `${baseUrl}/android-chrome-512x512.png`;

  try {
    if (path.startsWith('/chapter/')) {
      const id = path.split('/')[2];
      const chapter = await Chapter.findById(id).lean();
      if (chapter) {
        ogTitle = `${chapter.titleEn || chapter.title} - PATHS`;
        ogDescription = chapter.contentEn || chapter.content || ogDescription;
        if (chapter.image) ogImage = chapter.image;
      }
    } else if (path.startsWith('/poem/')) {
      const id = path.split('/')[2];
      const poem = await Poem.findById(id).lean();
      if (poem) {
        ogTitle = `${poem.titleEn || poem.title} - PATHS`;
        ogDescription = poem.contentEn || poem.content || ogDescription;
        if (poem.image) ogImage = poem.image;
      }
    } else if (path.startsWith('/vent/')) {
      const id = path.split('/')[2];
      const vent = await Chapter.findById(id).lean();
      if (vent) {
        ogTitle = `${vent.titleEn || vent.title} - PATHS`;
        ogDescription = vent.contentEn || vent.content || ogDescription;
        if (vent.image) ogImage = vent.image;
      }
    } else if (path.startsWith('/visuals')) {
      ogTitle = 'Visuals - PATHS By J Violet Luna';
      ogDescription = 'Digital Paintings, Drawings & Illustrations.';
    } else if (path.startsWith('/games') || path.startsWith('/gamedev')) {
      ogTitle = 'Games - PATHS By J Violet Luna';
      ogDescription = 'Game Development Projects & Interactive Media.';
    } else if (path.startsWith('/dev')) {
      ogTitle = 'Dev - PATHS By J Violet Luna';
      ogDescription = 'Web Applications, Software Engineering & Dev Projects.';
    } else if (path.startsWith('/music')) {
      ogTitle = 'Music - PATHS By J Violet Luna';
      ogDescription = 'Music Production, Singles & Discography.';
    } else if (path.startsWith('/video')) {
      ogTitle = 'Video - PATHS By J Violet Luna';
      ogDescription = 'Filmmaking, Cinematography & Video Projects.';
    } else if (path.startsWith('/about')) {
      const about = await About.findOne({ key: 'main' }).lean();
      ogTitle = `${about?.titleEn || 'Who is J Violet Luna?'} - PATHS`;
      ogDescription = about?.subtitleEn || about?.bioEn || 'Mixed-media artist dossier and anthology overview by J Violet Luna.';
      if (about?.portraitImage) ogImage = about.portraitImage;
    } else if (path.startsWith('/card')) {
      const card = await Card.findOne({ key: 'main' }).lean();
      ogTitle = `${card?.name || 'J Violet Luna'} - Card`;
      ogDescription = card?.taglineEn || 'Links, socials, and creative paths of J Violet Luna.';
      if (card?.avatarImage) ogImage = card.avatarImage;
    }
  } catch (e) {
    console.error('Error fetching SEO data:', e);
  }

  // Strip HTML tags FIRST so we don't accidentally cut a tag in half with substring
  if (ogDescription) {
    ogDescription = ogDescription.replace(/<[^>]*>?/gm, '');
    // Also remove newlines and excessive whitespace
    ogDescription = ogDescription.replace(/\s+/g, ' ').trim();
  }

  // Then clamp the string length for Discord/Twitter compatibility (typically ~150-200 chars)
  if (ogDescription && ogDescription.length > 160) {
    ogDescription = ogDescription.substring(0, 157) + '...';
  }

  // Escape quotes so we don't break the HTML meta tags
  const safeTitle = ogTitle ? ogTitle.replace(/"/g, '&quot;') : '';
  const safeDesc = ogDescription ? ogDescription.replace(/"/g, '&quot;') : '';
  
  let absoluteImage = ogImage;
  if (absoluteImage && absoluteImage.startsWith('/')) {
    absoluteImage = `${baseUrl}${absoluteImage}`;
  }
  const safeImage = absoluteImage ? absoluteImage.replace(/"/g, '&quot;') : '';

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="theme-color" content="#000000" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${baseUrl}${path}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="twitter:card" content="summary_large_image" />
    <meta property="twitter:url" content="${baseUrl}${path}" />
    <meta property="twitter:title" content="${safeTitle}" />
    <meta property="twitter:description" content="${safeDesc}" />
    <meta property="twitter:image" content="${safeImage}" />
  </head>
  <body>
    <h1>${safeTitle}</h1>
    <p>${safeDesc}</p>
    <img src="${safeImage}" alt="Preview" style="max-width: 100%; height: auto;" />
  </body>
</html>`;

  res.setHeader('Content-Type', 'text/html');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(html);
});

export default app;
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}
