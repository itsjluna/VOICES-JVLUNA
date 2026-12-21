import React, { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import Editor from 'react-simple-wysiwyg';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBookOpen, FaTicketAlt, FaFileAlt, FaArrowUp, FaArrowDown, FaImage, FaStickyNote, FaChevronDown, FaChevronRight, FaPlus, FaExpand, FaCompress, FaMusic, FaTerminal, FaGamepad, FaUser, FaIdCard } from 'react-icons/fa';
import { createClient } from '@supabase/supabase-js';
import api from '../api';

function getAdminYouTubeEmbedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return `https://www.youtube.com/embed/${trimmed}`;
  }
  const match = trimmed.match(
    /(?:(?:www\.|m\.)?(?:youtube\.com|youtube-nocookie\.com)\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match && match[1] ? `https://www.youtube.com/embed/${match[1]}` : null;
}

function AdminDashboard() {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(localStorage.getItem('admin_token'));
  const [password, setPassword] = useState('');
  
  const [chapters, setChapters] = useState([]);
  const [poems, setPoems] = useState([]);
  const [tracks, setTracks] = useState([]);
  const [videos, setVideos] = useState([]);
  const [visuals, setVisuals] = useState([]);
  const [devProjects, setDevProjects] = useState([]);
  const [games, setGames] = useState([]);
  
  const [newChapterTitle, setNewChapterTitle] = useState('');
  
  const [poemForm, setPoemForm] = useState({ _id: null, title: '', titleEn: '', content: '', contentEn: '', chapterId: '', image: '', imageCredit: '' });
  const [isPoemModalOpen, setIsPoemModalOpen] = useState(false);

  const [intermissionForm, setIntermissionForm] = useState({ _id: null, title: '', titleEn: '', content: '', contentEn: '', image: '', imageCredit: '', isIntermission: true });
  const [isIntermissionModalOpen, setIsIntermissionModalOpen] = useState(false);

  const [ventForm, setVentForm] = useState({ _id: null, title: '', titleEn: '', content: '', contentEn: '', image: '', imageCredit: '', isVent: true });
  const [isVentModalOpen, setIsVentModalOpen] = useState(false);

  const [trackForm, setTrackForm] = useState({ _id: null, title: '', artist: '', audioUrl: '', category: 'production', bpm: '', mixUrl: '' });
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);

  const [chapterForm, setChapterForm] = useState({ _id: null, title: '', titleEn: '', image: '', imageCredit: '', theme: 'winter', writersNote: '', writersNoteEn: '' });
  const [isChapterModalOpen, setIsChapterModalOpen] = useState(false);

  const [videoForm, setVideoForm] = useState({ _id: null, url: '', author: '', description: '', likes: 0, comments: 0 });
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  const [visualForm, setVisualForm] = useState({ _id: null, titleEn: '', titleEs: '', techniqueEn: '', techniqueEs: '', author: '', descriptionEn: '', descriptionEs: '', year: '', image: '' });
  const [isVisualModalOpen, setIsVisualModalOpen] = useState(false);

  const [devForm, setDevForm] = useState({ _id: null, titleEn: '', titleEs: '', command: '', descriptionEn: '', descriptionEs: '', techStack: '', year: '', liveUrl: '', repoUrl: '', image: '', terminalColor: '' });
  const [isDevModalOpen, setIsDevModalOpen] = useState(false);

  const [gameForm, setGameForm] = useState({ _id: null, title: '', genreEn: '', genreEs: '', descriptionEn: '', descriptionEs: '', previewVideoUrl: '', playEmbedUrl: '', externalUrl: '', externalLabelEn: '', externalLabelEs: '' });
  const [isGameModalOpen, setIsGameModalOpen] = useState(false);

  const [aboutForm, setAboutForm] = useState({
    titleEn: '',
    titleEs: '',
    subtitleEn: '',
    subtitleEs: '',
    bioEn: '',
    bioEs: '',
    projectsIntroEn: '',
    projectsIntroEs: '',
    portraitImage: '',
    portraitCredit: '',
    writersNoteEn: '',
    writersNoteEs: '',
    projectBlurbs: {
      lettersEn: '', lettersEs: '',
      visualsEn: '', visualsEs: '',
      videoEn: '', videoEs: '',
      gamesEn: '', gamesEs: '',
      devEn: '', devEs: '',
      musicEn: '', musicEs: ''
    }
  });
  const [isSavingAbout, setIsSavingAbout] = useState(false);
  const [aboutSavedNotice, setAboutSavedNotice] = useState('');

  const [cardForm, setCardForm] = useState({
    name: '',
    handle: '',
    taglineEn: '',
    taglineEs: '',
    avatarImage: '',
    footerNoteEn: '',
    footerNoteEs: '',
    links: []
  });
  const [isSavingCard, setIsSavingCard] = useState(false);
  const [cardSavedNotice, setCardSavedNotice] = useState('');

  const [expandedChapters, setExpandedChapters] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [activeTab, setActiveTab] = useState('main'); // 'main' or 'vents'
  const [previewImages, setPreviewImages] = useState({});
  const [undoState, setUndoState] = useState(null);

  const togglePreview = async (type, id, e) => {
    e.stopPropagation();
    const key = `${type}-${id}`;
    if (previewImages[key]) {
      setPreviewImages(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    } else {
      try {
        const res = await api.get(`/${type}s/${id}`);
        if (res.data.image) {
          setPreviewImages(prev => ({ ...prev, [key]: res.data.image }));
        } else {
          alert('No image found.');
        }
      } catch (err) {
        console.error('Error fetching preview:', err);
      }
    }
  };

  const toggleSelection = (e, id, type) => {
    e.stopPropagation();
    const key = `${type}:${id}`;
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Are you sure you want to delete ${selectedItems.size} selected item(s)?`)) return;
    await Promise.all(
      Array.from(selectedItems).map((key) => {
        const [type, id] = key.split(':');
        if (type === 'chapter') return api.delete(`/chapters/${id}`);
        if (type === 'poem') return api.delete(`/poems/${id}`);
        return Promise.resolve();
      })
    );
    setSelectedItems(new Set());
    fetchData();
  };

  const toggleChapter = (chapterId) => {
    setExpandedChapters(prev => {
      const next = new Set(prev);
      if (next.has(chapterId)) next.delete(chapterId);
      else next.add(chapterId);
      return next;
    });
  };

  const expandAll = () => setExpandedChapters(new Set(chapters.map(c => c._id)));
  const collapseAll = () => setExpandedChapters(new Set());

  const [isScrolled, setIsScrolled] = useState(false);
  const [isDark, setIsDark] = useState(false);

  // Drafts logic (debounced to avoid JSON parse/stringify on every keystroke)
  useEffect(() => {
    const hasOpenNew =
      (isChapterModalOpen && !chapterForm._id) ||
      (isPoemModalOpen && !poemForm._id) ||
      (isIntermissionModalOpen && !intermissionForm._id) ||
      (isVentModalOpen && !ventForm._id) ||
      (isVisualModalOpen && !visualForm._id) ||
      (isDevModalOpen && !devForm._id) ||
      (isGameModalOpen && !gameForm._id);
    if (!hasOpenNew) return;

    const timer = setTimeout(() => {
      try {
        const drafts = JSON.parse(localStorage.getItem('admin_drafts') || '{}');
        if (isChapterModalOpen && !chapterForm._id) drafts.chapter = chapterForm;
        if (isPoemModalOpen && !poemForm._id) drafts.poem = poemForm;
        if (isIntermissionModalOpen && !intermissionForm._id) drafts.intermission = intermissionForm;
        if (isVentModalOpen && !ventForm._id) drafts.vent = ventForm;
        if (isVisualModalOpen && !visualForm._id) drafts.visual = visualForm;
        if (isDevModalOpen && !devForm._id) drafts.dev = devForm;
        if (isGameModalOpen && !gameForm._id) drafts.game = gameForm;
        localStorage.setItem('admin_drafts', JSON.stringify(drafts));
      } catch {}
    }, 400);

    return () => clearTimeout(timer);
  }, [chapterForm, poemForm, intermissionForm, ventForm, visualForm, devForm, gameForm, isChapterModalOpen, isPoemModalOpen, isIntermissionModalOpen, isVentModalOpen, isVisualModalOpen, isDevModalOpen, isGameModalOpen]);

  const clearDraft = (type) => {
    try {
      const drafts = JSON.parse(localStorage.getItem('admin_drafts') || '{}');
      delete drafts[type];
      localStorage.setItem('admin_drafts', JSON.stringify(drafts));
    } catch(e) {}
  };

  const loadDraft = (type, defaultForm) => {
    try {
      const drafts = JSON.parse(localStorage.getItem('admin_drafts') || '{}');
      const draft = drafts[type];
      if (draft && (draft.title || draft.content || draft.titleEn)) {
        if (confirm(`You have an unsaved draft for a ${type}. Would you like to load it?`)) {
          return { ...defaultForm, ...draft };
        } else {
          clearDraft(type);
        }
      }
    } catch(e) {}
    return defaultForm;
  };

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  const uploadFileToSupabase = async (rawFile, idPrefix) => {
    try {
      let file = rawFile;
      let ext = file.name.split('.').pop().toLowerCase() || 'jpg';
      
      if (ext === 'heic' || ext === 'heif') {
        try {
          const heic2any = (await import('heic2any')).default;
          const convertedBlob = await heic2any({
            blob: file,
            toType: 'image/jpeg',
            quality: 0.8
          });
          const blob = Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob;
          file = new File([blob], file.name.replace(/\.(heic|heif)$/i, '.jpg'), { type: 'image/jpeg' });
          ext = 'jpg';
        } catch (convertErr) {
          console.error("HEIC conversion failed:", convertErr);
          alert("Could not process HEIC image. Please try converting to JPEG manually.");
          return null;
        }
      }
      
      const [tokenRes, credsRes] = await Promise.all([
        api.post('/upload-token', { filename: idPrefix, ext }),
        api.get('/supabase-creds')
      ]);
      const { token, path } = tokenRes.data;
      const { url, anonKey } = credsRes.data;
      const supabase = createClient(url, anonKey);

      const { data, error } = await supabase.storage
        .from('anthology-images')
        .uploadToSignedUrl(path, token, file, { upsert: true });

      if (error) throw error;
      
      const { data: publicUrlData } = supabase.storage
        .from('anthology-images')
        .getPublicUrl(path);

      return publicUrlData.publicUrl;
    } catch (err) {
      console.error('Failed to upload via signed URL:', err);
      alert('Upload failed: ' + (err.response?.data?.error || err.message));
      return null;
    }
  };

  const fetchData = async () => {
    try {
      const [chapRes, poemRes, trackRes, videoRes, visualRes, devRes, gameRes, aboutRes, cardRes] = await Promise.all([
        api.get('/chapters?lean=true'),
        api.get('/poems?lean=true'),
        api.get('/tracks'),
        api.get('/videos'),
        api.get('/visuals'),
        api.get('/dev-projects'),
        api.get('/games'),
        api.get('/about'),
        api.get('/card')
      ]);
      setChapters(chapRes.data);
      setPoems(poemRes.data);
      setTracks(trackRes.data);
      setVideos(videoRes.data);
      setVisuals(visualRes.data);
      setDevProjects(devRes.data);
      setGames(gameRes.data);
      if (aboutRes.data) {
        const a = aboutRes.data;
        setAboutForm({
          titleEn: a.titleEn || '',
          titleEs: a.titleEs || '',
          subtitleEn: a.subtitleEn || '',
          subtitleEs: a.subtitleEs || '',
          bioEn: a.bioEn || '',
          bioEs: a.bioEs || '',
          projectsIntroEn: a.projectsIntroEn || '',
          projectsIntroEs: a.projectsIntroEs || '',
          portraitImage: a.portraitImage || '',
          portraitCredit: a.portraitCredit || '',
          writersNoteEn: a.writersNoteEn || '',
          writersNoteEs: a.writersNoteEs || '',
          projectBlurbs: {
            lettersEn: a.projectBlurbs?.lettersEn || '',
            lettersEs: a.projectBlurbs?.lettersEs || '',
            visualsEn: a.projectBlurbs?.visualsEn || '',
            visualsEs: a.projectBlurbs?.visualsEs || '',
            videoEn: a.projectBlurbs?.videoEn || '',
            videoEs: a.projectBlurbs?.videoEs || '',
            gamesEn: a.projectBlurbs?.gamesEn || '',
            gamesEs: a.projectBlurbs?.gamesEs || '',
            devEn: a.projectBlurbs?.devEn || '',
            devEs: a.projectBlurbs?.devEs || '',
            musicEn: a.projectBlurbs?.musicEn || '',
            musicEs: a.projectBlurbs?.musicEs || ''
          }
        });
      }
      if (cardRes.data) {
        const c = cardRes.data;
        setCardForm({
          name: c.name || '',
          handle: c.handle || '',
          taglineEn: c.taglineEn || '',
          taglineEs: c.taglineEs || '',
          avatarImage: c.avatarImage || '',
          footerNoteEn: c.footerNoteEn || '',
          footerNoteEs: c.footerNoteEs || '',
          links: Array.isArray(c.links) ? c.links : []
        });
      }
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) handleLogout();
    }
  };

  const handleCardAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      alert('File is too large (max 15MB)');
      return;
    }
    setCardForm(prev => ({ ...prev, avatarImage: 'Uploading...' }));
    const url = await uploadFileToSupabase(file, 'card_avatar');
    setCardForm(prev => ({ ...prev, avatarImage: url || '' }));
  };

  const addCardLink = () => {
    setCardForm(prev => ({
      ...prev,
      links: [...prev.links, { titleEn: '', titleEs: '', url: '', icon: 'link', enabled: true }]
    }));
  };

  const updateCardLink = (index, field, value) => {
    setCardForm(prev => {
      const next = [...prev.links];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, links: next };
    });
  };

  const moveCardLink = (index, direction) => {
    setCardForm(prev => {
      const next = [...prev.links];
      if (direction === 'up' && index > 0) {
        [next[index - 1], next[index]] = [next[index], next[index - 1]];
      } else if (direction === 'down' && index < next.length - 1) {
        [next[index + 1], next[index]] = [next[index], next[index + 1]];
      }
      return { ...prev, links: next };
    });
  };

  const removeCardLink = (index) => {
    setCardForm(prev => ({
      ...prev,
      links: prev.links.filter((_, i) => i !== index)
    }));
  };

  const saveCard = async (e) => {
    e.preventDefault();
    setIsSavingCard(true);
    setCardSavedNotice('');
    try {
      const res = await api.put('/card', cardForm);
      queryClient.setQueryData(['card'], res.data);
      queryClient.invalidateQueries({ queryKey: ['card'] });
      setCardSavedNotice('Saved /card view!');
      setTimeout(() => setCardSavedNotice(''), 3500);
    } catch (err) {
      console.error('Failed to save card:', err);
      alert('Failed to save Card view.');
    } finally {
      setIsSavingCard(false);
    }
  };

  const handleAboutPortraitChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      alert('File is too large (max 15MB)');
      return;
    }
    setAboutForm(prev => ({ ...prev, portraitImage: 'Uploading...' }));
    const url = await uploadFileToSupabase(file, 'about_portrait');
    setAboutForm(prev => ({ ...prev, portraitImage: url || '' }));
  };

  const saveAbout = async (e) => {
    e.preventDefault();
    setIsSavingAbout(true);
    setAboutSavedNotice('');
    try {
      const res = await api.put('/about', aboutForm);
      queryClient.setQueryData(['about'], res.data);
      queryClient.invalidateQueries({ queryKey: ['about'] });
      setAboutSavedNotice('Saved /about entry!');
      setTimeout(() => setAboutSavedNotice(''), 3500);
    } catch (err) {
      console.error('Failed to save about:', err);
      alert('Failed to save About entry.');
    } finally {
      setIsSavingAbout(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/login', { password });
      localStorage.setItem('admin_token', res.data.token);
      setToken(res.data.token);
    } catch (err) {
      alert('Login failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    setToken(null);
  };

  const handleFileChange = async (e, setter) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        alert("File is too large (max 15MB)");
        return;
      }
      setter(prev => ({ ...prev, image: 'Uploading...' }));
      const url = await uploadFileToSupabase(file, 'upload');
      if (url) {
        setter(prev => ({ ...prev, image: url }));
      } else {
        setter(prev => ({ ...prev, image: '' }));
      }
    }
  };

  const handleAudioChange = async (e, setter) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        alert("File is too large (max 50MB)");
        return;
      }
      setter(prev => ({ ...prev, audioUrl: 'Uploading...' }));
      const url = await uploadFileToSupabase(file, 'audio_upload');
      if (url) {
        setter(prev => ({ ...prev, audioUrl: url }));
      } else {
        setter(prev => ({ ...prev, audioUrl: '' }));
      }
    }
  };

  const handleVideoChange = async (e, setter, fieldName = 'url') => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 150 * 1024 * 1024) {
        alert("File is too large (max 150MB)");
        return;
      }
      setter(prev => ({ ...prev, [fieldName]: 'Uploading...' }));
      const url = await uploadFileToSupabase(file, 'video_upload');
      if (url) {
        setter(prev => ({ ...prev, [fieldName]: url }));
      } else {
        setter(prev => ({ ...prev, [fieldName]: '' }));
      }
    }
  };

  // --- Visual Actions ---
  const saveVisual = async (e) => {
    e.preventDefault();
    if (visualForm._id) await api.put(`/visuals/${visualForm._id}`, visualForm);
    else await api.post('/visuals', visualForm);
    clearDraft('visual');
    setIsVisualModalOpen(false);
    fetchData();
  };

  const deleteVisual = async (id) => {
    if (confirm('Delete this artwork?')) {
      await api.delete(`/visuals/${id}`);
      fetchData();
    }
  };

  const moveVisual = async (visualId, direction) => {
    const index = visuals.findIndex(v => v._id === visualId);
    if (index === -1) return;
    const newVisuals = [...visuals];
    if (direction === 'up' && index > 0) {
      [newVisuals[index - 1], newVisuals[index]] = [newVisuals[index], newVisuals[index - 1]];
    } else if (direction === 'down' && index < newVisuals.length - 1) {
      [newVisuals[index + 1], newVisuals[index]] = [newVisuals[index], newVisuals[index + 1]];
    } else return;
    
    setVisuals(newVisuals);
    await api.put('/visuals/reorder', { orderedIds: newVisuals.map(v => v._id) });
  };

  const openVisualModalForNew = () => {
    setVisualForm(loadDraft('visual', { _id: null, titleEn: '', titleEs: '', techniqueEn: '', techniqueEs: '', author: '', descriptionEn: '', descriptionEs: '', year: '', image: '' }));
    setIsVisualModalOpen(true);
  };

  const openVisualModalForEdit = (visual) => {
    setVisualForm(visual);
    setIsVisualModalOpen(true);
  };

  // --- Dev Project Actions ---
  const saveDevProject = async (e) => {
    e.preventDefault();
    if (devForm._id) await api.put(`/dev-projects/${devForm._id}`, devForm);
    else await api.post('/dev-projects', devForm);
    clearDraft('dev');
    setIsDevModalOpen(false);
    fetchData();
  };

  const deleteDevProject = async (id) => {
    if (confirm('Delete this dev project?')) {
      await api.delete(`/dev-projects/${id}`);
      fetchData();
    }
  };

  const moveDevProject = async (devId, direction) => {
    const index = devProjects.findIndex(d => d._id === devId);
    if (index === -1) return;
    const newProjects = [...devProjects];
    if (direction === 'up' && index > 0) {
      [newProjects[index - 1], newProjects[index]] = [newProjects[index], newProjects[index - 1]];
    } else if (direction === 'down' && index < newProjects.length - 1) {
      [newProjects[index + 1], newProjects[index]] = [newProjects[index], newProjects[index + 1]];
    } else return;

    setDevProjects(newProjects);
    await api.put('/dev-projects/reorder', { orderedIds: newProjects.map(d => d._id) });
  };

  const openDevModalForNew = () => {
    setDevForm(loadDraft('dev', { _id: null, titleEn: '', titleEs: '', command: '', descriptionEn: '', descriptionEs: '', techStack: '', year: '', liveUrl: '', repoUrl: '', image: '', terminalColor: '' }));
    setIsDevModalOpen(true);
  };

  const openDevModalForEdit = (devProject) => {
    setDevForm({
      _id: devProject._id,
      titleEn: devProject.titleEn || '',
      titleEs: devProject.titleEs || '',
      command: devProject.command || '',
      descriptionEn: devProject.descriptionEn || '',
      descriptionEs: devProject.descriptionEs || '',
      techStack: devProject.techStack || '',
      year: devProject.year || '',
      liveUrl: devProject.liveUrl || '',
      repoUrl: devProject.repoUrl || '',
      image: devProject.image || '',
      terminalColor: devProject.terminalColor || ''
    });
    setIsDevModalOpen(true);
  };

  // --- Game Actions ---
  const saveGame = async (e) => {
    e.preventDefault();
    if (gameForm._id) await api.put(`/games/${gameForm._id}`, gameForm);
    else await api.post('/games', gameForm);
    clearDraft('game');
    setIsGameModalOpen(false);
    fetchData();
  };

  const deleteGame = async (id) => {
    if (confirm('Delete this game?')) {
      await api.delete(`/games/${id}`);
      fetchData();
    }
  };

  const moveGame = async (gameId, direction) => {
    const index = games.findIndex(g => g._id === gameId);
    if (index === -1) return;
    const newGames = [...games];
    if (direction === 'up' && index > 0) {
      [newGames[index - 1], newGames[index]] = [newGames[index], newGames[index - 1]];
    } else if (direction === 'down' && index < newGames.length - 1) {
      [newGames[index + 1], newGames[index]] = [newGames[index], newGames[index + 1]];
    } else return;

    setGames(newGames);
    await api.put('/games/reorder', { orderedIds: newGames.map(g => g._id) });
  };

  const openGameModalForNew = () => {
    setGameForm(loadDraft('game', { _id: null, title: '', genreEn: '', genreEs: '', descriptionEn: '', descriptionEs: '', previewVideoUrl: '', playEmbedUrl: '', externalUrl: '', externalLabelEn: '', externalLabelEs: '' }));
    setIsGameModalOpen(true);
  };

  const openGameModalForEdit = (game) => {
    setGameForm({
      _id: game._id,
      title: game.title || '',
      genreEn: game.genreEn || '',
      genreEs: game.genreEs || '',
      descriptionEn: game.descriptionEn || '',
      descriptionEs: game.descriptionEs || '',
      previewVideoUrl: game.previewVideoUrl || '',
      playEmbedUrl: game.playEmbedUrl || '',
      externalUrl: game.externalUrl || '',
      externalLabelEn: game.externalLabelEn || '',
      externalLabelEs: game.externalLabelEs || ''
    });
    setIsGameModalOpen(true);
  };

  // --- Track Actions ---
  const saveTrack = async (e) => {
    e.preventDefault();
    if (trackForm._id) await api.put(`/tracks/${trackForm._id}`, trackForm);
    else await api.post('/tracks', trackForm);
    setIsTrackModalOpen(false);
    fetchData();
  };

  const deleteTrack = async (id) => {
    if (confirm('Delete this track?')) {
      await api.delete(`/tracks/${id}`);
      fetchData();
    }
  };

  const moveTrack = async (trackId, direction) => {
    const index = tracks.findIndex(t => t._id === trackId);
    if (index === -1) return;
    const newTracks = [...tracks];
    if (direction === 'up' && index > 0) {
      [newTracks[index - 1], newTracks[index]] = [newTracks[index], newTracks[index - 1]];
    } else if (direction === 'down' && index < newTracks.length - 1) {
      [newTracks[index + 1], newTracks[index]] = [newTracks[index], newTracks[index + 1]];
    } else return;
    
    setTracks(newTracks);
    await api.put('/tracks/reorder', { orderedIds: newTracks.map(t => t._id) });
  };

  const openTrackModalForNew = () => {
    setTrackForm({ _id: null, title: '', artist: '', audioUrl: '', category: 'production', bpm: '', mixUrl: '' });
    setIsTrackModalOpen(true);
  };

  const openTrackModalForEdit = (track) => {
    setTrackForm({
      _id: track._id,
      title: track.title || '',
      artist: track.artist || '',
      audioUrl: track.audioUrl || '',
      category: track.category || 'production',
      bpm: track.bpm || '',
      mixUrl: track.mixUrl || ''
    });
    setIsTrackModalOpen(true);
  };

  // --- Video Actions ---
  const saveVideo = async (e) => {
    e.preventDefault();
    if (videoForm._id) await api.put(`/videos/${videoForm._id}`, videoForm);
    else await api.post('/videos', videoForm);
    queryClient.invalidateQueries({ queryKey: ['videos'] });
    setIsVideoModalOpen(false);
    fetchData();
  };

  const deleteVideo = async (id) => {
    if (confirm('Delete this video?')) {
      await api.delete(`/videos/${id}`);
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      fetchData();
    }
  };

  const moveVideo = async (videoId, direction) => {
    const index = videos.findIndex(v => v._id === videoId);
    if (index === -1) return;
    const newVideos = [...videos];
    if (direction === 'up' && index > 0) {
      [newVideos[index - 1], newVideos[index]] = [newVideos[index], newVideos[index - 1]];
    } else if (direction === 'down' && index < newVideos.length - 1) {
      [newVideos[index + 1], newVideos[index]] = [newVideos[index], newVideos[index + 1]];
    } else return;
    
    setVideos(newVideos);
    await api.put('/videos/reorder', { orderedIds: newVideos.map(v => v._id) });
  };

  const openVideoModalForNew = () => {
    setVideoForm({ _id: null, url: '', author: '', description: '', likes: 0, comments: 0 });
    setIsVideoModalOpen(true);
  };

  const openVideoModalForEdit = (video) => {
    setVideoForm(video);
    setIsVideoModalOpen(true);
  };

  // --- Chapter Actions ---
  const saveChapter = async (e) => {
    e.preventDefault();
    if (chapterForm._id) await api.put(`/chapters/${chapterForm._id}`, chapterForm);
    else await api.post('/chapters', { ...chapterForm, isIntermission: false });
    clearDraft('chapter');
    setIsChapterModalOpen(false);
    fetchData();
  };

  const openChapterModalForEdit = async (c) => {
    const res = await api.get(`/chapters/${c._id}`);
    const full = res.data;
    setChapterForm({ _id: full._id, title: full.title, titleEn: full.titleEn || '', image: full.image || '', imageCredit: full.imageCredit || '', theme: full.theme || 'winter', writersNote: full.writersNote || '', writersNoteEn: full.writersNoteEn || '' });
    setIsChapterModalOpen(true);
  };

  const deleteChapter = async (id) => {
    if (confirm('Delete this item? If it is a chapter, all poems inside will be deleted.')) {
      await api.delete(`/chapters/${id}`);
      fetchData();
    }
  };

  const moveChapter = async (chapterId, direction) => {
    const index = chapters.findIndex(c => c._id === chapterId);
    if (index === -1) return;
    const newChapters = [...chapters];
    if (direction === 'up' && index > 0) {
      [newChapters[index - 1], newChapters[index]] = [newChapters[index], newChapters[index - 1]];
    } else if (direction === 'down' && index < newChapters.length - 1) {
      [newChapters[index + 1], newChapters[index]] = [newChapters[index], newChapters[index + 1]];
    } else return;
    
    setChapters(newChapters);
    await api.put('/chapters/reorder', { orderedIds: newChapters.map(c => c._id) });
  };

  // --- Clean Formatting Helper ---
  const cleanHtmlFormatting = (htmlString) => {
    if (!htmlString) return '';
    let cleaned = htmlString;
    // Strip all inline styles and classes that mess up standard fonts
    cleaned = cleaned.replace(/\s+(style|class)="[^"]*"/gi, '');
    cleaned = cleaned.replace(/\s+(style|class)='[^']*'/gi, '');
    
    // Normalize divs to paragraphs (WYSIWYG sometimes uses divs)
    cleaned = cleaned.replace(/<div/gi, '<p').replace(/<\/div>/gi, '</p>');
    
    // Fix drop cap: if the text starts with empty paragraphs or divs, remove them completely
    cleaned = cleaned.replace(/^(<p[^>]*>(\s|&nbsp;|<br\/?\s*>)*<\/p>\s*)+/gi, '');
    cleaned = cleaned.replace(/^(<br\/?\s*>\s*)+/gi, '');
    
    // Fix poetry line-spacing by merging all lines into a single <p> block
    // 1. Empty paragraphs become completely empty (strip inner <br> or &nbsp;)
    cleaned = cleaned.replace(/<p[^>]*>(\s*|<br\/?\s*>|&nbsp;)*<\/p>/gi, '<p></p>');
    // 2. Merge adjacent closing and opening paragraphs with a single <br>
    cleaned = cleaned.replace(/<\/p>\s*<p[^>]*>/gi, '<br>');
    
    // Ensure raw text is wrapped in a <p> tag for standard styling and drop-cap
    if (cleaned.trim() !== '' && !cleaned.trim().startsWith('<p') && !cleaned.trim().startsWith('<h') && !cleaned.trim().startsWith('<div')) {
      cleaned = `<p>${cleaned.trim()}</p>`;
    }
    
    return cleaned;
  };

  const handleUndoClean = () => {
    if (!undoState) return;
    if (undoState.type === 'poem') setPoemForm(undoState.form);
    if (undoState.type === 'chapter') setChapterForm(undoState.form);
    if (undoState.type === 'intermission') setIntermissionForm(undoState.form);
    if (undoState.type === 'vent') setVentForm(undoState.form);
    setUndoState(null);
  };

  const handleCleanPoem = () => {
    setUndoState({ type: 'poem', form: { ...poemForm } });
    setPoemForm({
      ...poemForm,
      content: cleanHtmlFormatting(poemForm.content),
      contentEn: cleanHtmlFormatting(poemForm.contentEn)
    });
  };

  const handleCleanChapter = () => {
    setUndoState({ type: 'chapter', form: { ...chapterForm } });
    setChapterForm({
      ...chapterForm,
      content: cleanHtmlFormatting(chapterForm.content),
      contentEn: cleanHtmlFormatting(chapterForm.contentEn)
    });
  };

  const handleCleanIntermission = () => {
    setUndoState({ type: 'intermission', form: { ...intermissionForm } });
    setIntermissionForm({
      ...intermissionForm,
      content: cleanHtmlFormatting(intermissionForm.content),
      contentEn: cleanHtmlFormatting(intermissionForm.contentEn)
    });
  };

  const handleCleanVent = () => {
    setUndoState({ type: 'vent', form: { ...ventForm } });
    setVentForm({
      ...ventForm,
      content: cleanHtmlFormatting(ventForm.content),
      contentEn: cleanHtmlFormatting(ventForm.contentEn)
    });
  };

  // --- Poem Actions ---
  const savePoem = async (e) => {
    e.preventDefault();
    if (poemForm._id) await api.put(`/poems/${poemForm._id}`, poemForm);
    else await api.post('/poems', poemForm);
    clearDraft('poem');
    setIsPoemModalOpen(false);
    fetchData();
  };

  const deletePoem = async (id) => {
    if (confirm('Delete poem?')) {
      await api.delete(`/poems/${id}`);
      fetchData();
    }
  };

  const movePoem = async (poem, direction) => {
    const chapterPoems = poems.filter(p => p.chapterId === poem.chapterId);
    const index = chapterPoems.findIndex(p => p._id === poem._id);
    let target = null;
    if (direction === 'up' && index > 0) target = chapterPoems[index - 1];
    else if (direction === 'down' && index < chapterPoems.length - 1) target = chapterPoems[index + 1];
    
    if (target) {
      const newPoems = [...poems];
      const i1 = newPoems.findIndex(p => p._id === poem._id);
      const i2 = newPoems.findIndex(p => p._id === target._id);
      [newPoems[i1], newPoems[i2]] = [newPoems[i2], newPoems[i1]];
      setPoems(newPoems);
      await api.put('/poems/reorder', { orderedIds: newPoems.map(p => p._id) });
    }
  };

  const openPoemModalForNew = (chapterId) => {
    setUndoState(null);
    setPoemForm(loadDraft('poem', { _id: null, title: '', titleEn: '', content: '', contentEn: '', chapterId: chapterId, image: '', imageCredit: '' }));
    setIsPoemModalOpen(true);
  };

  const openPoemModalForEdit = async (poem) => {
    const res = await api.get(`/poems/${poem._id}`);
    setUndoState(null);
    setPoemForm(res.data);
    setIsPoemModalOpen(true);
  };

  // --- Intermission Actions ---
  const saveIntermission = async (e) => {
    e.preventDefault();
    if (intermissionForm._id) await api.put(`/chapters/${intermissionForm._id}`, intermissionForm);
    else await api.post('/chapters', intermissionForm);
    clearDraft('intermission');
    setIsIntermissionModalOpen(false);
    fetchData();
  };

  const openIntermissionModalForNew = () => {
    setUndoState(null);
    setIntermissionForm(loadDraft('intermission', { _id: null, title: '', titleEn: '', content: '', contentEn: '', image: '', imageCredit: '', isIntermission: true }));
    setIsIntermissionModalOpen(true);
  };

  const openIntermissionModalForEdit = async (chap) => {
    const res = await api.get(`/chapters/${chap._id}`);
    setUndoState(null);
    setIntermissionForm(res.data);
    setIsIntermissionModalOpen(true);
  };

  // --- Vent Actions ---
  const saveVent = async (e) => {
    e.preventDefault();
    if (ventForm._id) await api.put(`/chapters/${ventForm._id}`, ventForm);
    else await api.post('/chapters', ventForm);
    clearDraft('vent');
    setIsVentModalOpen(false);
    fetchData();
  };

  const openVentModalForNew = () => {
    setUndoState(null);
    setVentForm(loadDraft('vent', { _id: null, title: '', titleEn: '', content: '', contentEn: '', image: '', imageCredit: '', isVent: true }));
    setIsVentModalOpen(true);
  };

  const openVentModalForEdit = async (chap) => {
    const res = await api.get(`/chapters/${chap._id}`);
    setUndoState(null);
    setVentForm(res.data);
    setIsVentModalOpen(true);
  };

  if (!token) {
    return (
      <div style={{ padding: '4rem 0', maxWidth: '400px', margin: '0 auto' }}>
        <h2>Admin Login</h2>
        <form onSubmit={handleLogin} className="admin-form">
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required />
          <button type="submit">Login</button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem 1rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2>Anthology Structure</h2>
        <button onClick={handleLogout}>Logout</button>
      </div>

      <div style={{ position: 'sticky', top: '1rem', zIndex: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', marginBottom: '2rem', width: '100%' }}>

      <motion.div 
        className="admin-toolbar"
        initial={false}
        animate={{
          padding: isScrolled ? '0.5rem 1.5rem' : '0.5rem 2rem',
          gap: isScrolled ? '1.5rem' : '1.5rem'
        }}
        transition={{ duration: 0.3 }}
        style={{ 
          display: 'flex', 
          justifyContent: 'center',
          alignItems: 'center',
          borderRadius: '35px',
          background: isDark ? 'rgba(30, 30, 30, 0.6)' : 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(15px)',
          WebkitBackdropFilter: 'blur(15px)',
          boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
          width: 'fit-content'
        }}
      >
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button 
            onClick={() => { setChapterForm(loadDraft('chapter', { _id: null, title: '', titleEn: '', image: '', imageCredit: '', theme: 'winter', writersNote: '', writersNoteEn: '' })); setIsChapterModalOpen(true); }} 
            style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }}
            title="Add Chapter"
          >
            <FaBookOpen size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Add Chapter</span>}
          </button>
          <button 
            onClick={openIntermissionModalForNew} 
            style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }}
            title="Add Intermission"
          >
            <FaTicketAlt size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Add Intermission</span>}
          </button>
          <button 
            onClick={openVentModalForNew} 
            style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }}
            title="Add Vent"
          >
            <FaStickyNote size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Add Vent</span>}
          </button>
          <button 
            onClick={openVisualModalForNew} 
            style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }}
            title="Add Visual Art"
          >
            <FaImage size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Add Artwork</span>}
          </button>
          <button 
            onClick={openTrackModalForNew} 
            style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }}
            title="Add Track"
          >
            <FaPlus size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Add Track</span>}
          </button>
          <button 
            onClick={openVideoModalForNew} 
            style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }}
            title="Add Video"
          >
            <FaPlus size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Add Video</span>}
          </button>
          <button 
            onClick={openDevModalForNew} 
            style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }}
            title="Add Dev Project"
          >
            <FaTerminal size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Add Dev</span>}
          </button>
          <button 
            onClick={openGameModalForNew} 
            style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }}
            title="Add Game"
          >
            <FaGamepad size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Add Game</span>}
          </button>
          <button 
            onClick={() => setActiveTab('about')} 
            style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }}
            title="Edit About Entry"
          >
            <FaUser size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>About</span>}
          </button>
          <button 
            onClick={() => setActiveTab('card')} 
            style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }}
            title="Edit Card View"
          >
            <FaIdCard size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Card</span>}
          </button>
          {selectedItems.size > 0 && (
            <button 
              onClick={handleBulkDelete}
              style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#ff4d4d', color: '#fff', border: 'none', cursor: 'pointer', borderRadius: '15px' }}
              title={`Delete ${selectedItems.size} items`}
            >
              {!isScrolled ? <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Delete {selectedItems.size} items</span> : <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{selectedItems.size}</span>}
            </button>
          )}
        </div>
        
        <div style={{ width: '1px', height: '24px', background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)' }} />

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button onClick={expandAll} style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }} title="Expand All">
            <FaExpand size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Expand</span>}
          </button>
          <button onClick={collapseAll} style={{ padding: isScrolled ? '0.5rem' : '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer' }} title="Collapse All">
            <FaCompress size={16} /> {!isScrolled && <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Collapse</span>}
          </button>
        </div>
      </motion.div>

        <div style={{ display: 'flex', gap: '0.5rem', background: isDark ? 'rgba(30,30,30,0.6)' : 'rgba(255,255,255,0.7)', padding: '0.3rem', borderRadius: '25px', backdropFilter: 'blur(10px)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`, overflowX: 'auto', maxWidth: '100vw' }}>
          <button 
            onClick={() => setActiveTab('main')}
            style={{ padding: '0.6rem 1.2rem', borderRadius: '20px', border: 'none', background: activeTab === 'main' ? 'var(--text-color)' : 'transparent', color: activeTab === 'main' ? 'var(--bg-color)' : 'var(--text-color)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, transition: 'all 0.2s', whiteSpace: 'nowrap' }}
          >
            Chapters
          </button>
          <button 
            onClick={() => setActiveTab('vents')}
            style={{ padding: '0.6rem 1.2rem', borderRadius: '20px', border: 'none', background: activeTab === 'vents' ? 'var(--text-color)' : 'transparent', color: activeTab === 'vents' ? 'var(--bg-color)' : 'var(--text-color)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, transition: 'all 0.2s' }}
          >
            Vents
          </button>
          <button 
            onClick={() => setActiveTab('visuals')}
            style={{ padding: '0.6rem 1.2rem', borderRadius: '20px', border: 'none', background: activeTab === 'visuals' ? 'var(--text-color)' : 'transparent', color: activeTab === 'visuals' ? 'var(--bg-color)' : 'var(--text-color)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, transition: 'all 0.2s' }}
          >
            Visual Arts
          </button>
          <button 
            onClick={() => setActiveTab('tracks')}
            style={{ padding: '0.6rem 1.2rem', borderRadius: '20px', border: 'none', background: activeTab === 'tracks' ? 'var(--text-color)' : 'transparent', color: activeTab === 'tracks' ? 'var(--bg-color)' : 'var(--text-color)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, transition: 'all 0.2s', whiteSpace: 'nowrap' }}
          >
            Music
          </button>
          <button 
            onClick={() => setActiveTab('videos')}
            style={{ padding: '0.6rem 1.2rem', borderRadius: '20px', border: 'none', background: activeTab === 'videos' ? 'var(--text-color)' : 'transparent', color: activeTab === 'videos' ? 'var(--bg-color)' : 'var(--text-color)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, transition: 'all 0.2s' }}
          >
            Videos
          </button>
          <button 
            onClick={() => setActiveTab('dev')}
            style={{ padding: '0.6rem 1.2rem', borderRadius: '20px', border: 'none', background: activeTab === 'dev' ? 'var(--text-color)' : 'transparent', color: activeTab === 'dev' ? 'var(--bg-color)' : 'var(--text-color)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, transition: 'all 0.2s', whiteSpace: 'nowrap' }}
          >
            Dev
          </button>
          <button 
            onClick={() => setActiveTab('games')}
            style={{ padding: '0.6rem 1.2rem', borderRadius: '20px', border: 'none', background: activeTab === 'games' ? 'var(--text-color)' : 'transparent', color: activeTab === 'games' ? 'var(--bg-color)' : 'var(--text-color)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, transition: 'all 0.2s', whiteSpace: 'nowrap' }}
          >
            Games
          </button>
          <button 
            onClick={() => setActiveTab('about')}
            style={{ padding: '0.6rem 1.2rem', borderRadius: '20px', border: 'none', background: activeTab === 'about' ? 'var(--text-color)' : 'transparent', color: activeTab === 'about' ? 'var(--bg-color)' : 'var(--text-color)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, transition: 'all 0.2s', whiteSpace: 'nowrap' }}
          >
            About
          </button>
          <button 
            onClick={() => setActiveTab('card')}
            style={{ padding: '0.6rem 1.2rem', borderRadius: '20px', border: 'none', background: activeTab === 'card' ? 'var(--text-color)' : 'transparent', color: activeTab === 'card' ? 'var(--bg-color)' : 'var(--text-color)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, transition: 'all 0.2s', whiteSpace: 'nowrap' }}
          >
            Card
          </button>
        </div>

        <input 
          type="text" 
          placeholder="Search items..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ 
            width: '100%', 
            maxWidth: '500px', 
            padding: '0.8rem 1.5rem', 
            borderRadius: '25px',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'}`,
            background: isDark ? 'rgba(30,30,30,0.6)' : 'rgba(255,255,255,0.7)',
            backdropFilter: 'blur(10px)',
            color: 'var(--text-color)',
            outline: 'none',
            fontSize: '1rem',
            boxSizing: 'border-box'
          }}
        />
      </div>

      <ul className="admin-list" style={{ padding: 0 }}>
        {activeTab === 'visuals' ? (
          visuals.map((v, index) => (
            <li key={v._id} style={{ display: 'block', padding: 0, marginBottom: '1rem', border: 'none' }}>
              <div className="admin-list-item" style={{ 
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
                padding: '1rem 1.5rem', 
                userSelect: 'none',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.06)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.03)'; }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ display: 'flex', gap: '0.2rem' }}>
                    <button onClick={() => moveVisual(v._id, 'up')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Up"><FaArrowUp /></button>
                    <button onClick={() => moveVisual(v._id, 'down')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Down"><FaArrowDown /></button>
                  </div>
                  
                  <strong style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <FaImage /> {v.titleEn || v.titleEs} <span style={{ fontWeight: 'normal', opacity: 0.8, fontSize: '0.9rem' }}>by {v.author}</span>
                  </strong>
                </div>

                <div className="admin-list-item-actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button onClick={() => openVisualModalForEdit(v)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>Edit</button>
                    <button onClick={() => deleteVisual(v._id)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}>Delete</button>
                  </div>
                </div>
              </div>
            </li>
          ))
        ) : activeTab === 'tracks' ? (
          tracks.map((t, index) => (
            <li key={t._id} style={{ display: 'block', padding: 0, marginBottom: '1rem', border: 'none' }}>
              <div className="admin-list-item" style={{ 
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
                padding: '1rem 1.5rem', 
                userSelect: 'none',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.06)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.03)'; }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ display: 'flex', gap: '0.2rem' }}>
                    <button onClick={() => moveTrack(t._id, 'up')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Up"><FaArrowUp /></button>
                    <button onClick={() => moveTrack(t._id, 'down')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Down"><FaArrowDown /></button>
                  </div>
                  
                  <strong style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <FaMusic /> {t.title} <span style={{ fontWeight: 'normal', opacity: 0.8, fontSize: '0.9rem' }}>by {t.artist}</span>
                    <span style={{ fontSize: '0.7rem', letterSpacing: '0.08em', padding: '0.15rem 0.45rem', borderRadius: '10px', border: '1px solid var(--border-color)', opacity: 0.8, textTransform: 'uppercase' }}>
                      {t.category === 'djing' ? 'DJing' : 'Production'}
                    </span>
                  </strong>
                </div>

                <div className="admin-list-item-actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div className="desktop-inline-actions" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginRight: '1rem' }}>
                    <select
                      value={t.category || 'production'}
                      onChange={async (e) => {
                        await api.put(`/tracks/${t._id}`, { category: e.target.value });
                        fetchData();
                      }}
                      style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem', borderRadius: '4px', background: 'transparent', color: 'var(--text-color)', border: '1px solid var(--border-color)' }}
                    >
                      <option value="production">Production</option>
                      <option value="djing">DJing</option>
                    </select>
                    <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.5rem', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                      <FaMusic /> {t.audioUrl ? 'Change Audio' : 'Upload Audio'}
                      <input 
                        type="file" 
                        accept="audio/*" 
                        style={{ display: 'none' }} 
                        onChange={async (e) => {
                          e.target.parentElement.style.opacity = 0.5;
                          await handleAudioChange(e, (updater) => {
                            const result = typeof updater === 'function' ? updater(t) : updater;
                            if (result.audioUrl && result.audioUrl !== 'Uploading...') {
                              api.put(`/tracks/${t._id}`, { audioUrl: result.audioUrl }).then(fetchData);
                            }
                          });
                          e.target.parentElement.style.opacity = 1;
                        }} 
                      />
                    </label>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button onClick={() => openTrackModalForEdit(t)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>Edit Details</button>
                    <button onClick={() => deleteTrack(t._id)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}>Delete</button>
                  </div>
                </div>
              </div>
            </li>
          ))
        ) : activeTab === 'videos' ? (
          videos.map((v, index) => (
            <li key={v._id} style={{ display: 'block', padding: 0, marginBottom: '1rem', border: 'none' }}>
              <div className="admin-list-item" style={{ 
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
                padding: '1rem 1.5rem', 
                userSelect: 'none',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.06)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.03)'; }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ display: 'flex', gap: '0.2rem' }}>
                    <button onClick={() => moveVideo(v._id, 'up')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Up"><FaArrowUp /></button>
                    <button onClick={() => moveVideo(v._id, 'down')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Down"><FaArrowDown /></button>
                  </div>
                  
                  <strong style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    @{v.author} <span style={{ fontWeight: 'normal', opacity: 0.8, fontSize: '0.9rem' }}>{v.description.substring(0, 30)}...</span>
                  </strong>
                </div>

                <div className="admin-list-item-actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button onClick={() => openVideoModalForEdit(v)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>Edit Details</button>
                    <button onClick={() => deleteVideo(v._id)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}>Delete</button>
                  </div>
                </div>
              </div>
            </li>
          ))
        ) : activeTab === 'dev' ? (
          devProjects
            .filter(d => {
              if (!searchQuery) return true;
              const q = searchQuery.toLowerCase();
              return (
                (d.titleEn && d.titleEn.toLowerCase().includes(q)) ||
                (d.titleEs && d.titleEs.toLowerCase().includes(q)) ||
                (d.techStack && d.techStack.toLowerCase().includes(q)) ||
                (d.descriptionEn && d.descriptionEn.toLowerCase().includes(q))
              );
            })
            .map((d) => (
              <li key={d._id} style={{ display: 'block', padding: 0, marginBottom: '1rem', border: 'none' }}>
                <div className="admin-list-item" style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '1rem 1.5rem',
                  userSelect: 'none',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.06)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.03)'; }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ display: 'flex', gap: '0.2rem' }}>
                      <button onClick={() => moveDevProject(d._id, 'up')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Up"><FaArrowUp /></button>
                      <button onClick={() => moveDevProject(d._id, 'down')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Down"><FaArrowDown /></button>
                    </div>
                    <strong style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <FaTerminal style={{ color: d.terminalColor || 'inherit' }} /> {d.titleEn || d.titleEs}
                      {d.year && <span style={{ fontWeight: 'normal', opacity: 0.7, fontSize: '0.85rem' }}>({d.year})</span>}
                      {d.image && <FaImage title="Has Screenshot" style={{ color: '#888', fontSize: '0.9rem' }} />}
                    </strong>
                  </div>

                  <div className="admin-list-item-actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => openDevModalForEdit(d)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>Edit</button>
                      <button onClick={() => deleteDevProject(d._id)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}>Delete</button>
                    </div>
                  </div>
                </div>
              </li>
            ))
        ) : activeTab === 'games' ? (
          games
            .filter(g => {
              if (!searchQuery) return true;
              const q = searchQuery.toLowerCase();
              return (
                (g.title && g.title.toLowerCase().includes(q)) ||
                (g.genreEn && g.genreEn.toLowerCase().includes(q)) ||
                (g.genreEs && g.genreEs.toLowerCase().includes(q)) ||
                (g.descriptionEn && g.descriptionEn.toLowerCase().includes(q))
              );
            })
            .map((g) => (
              <li key={g._id} style={{ display: 'block', padding: 0, marginBottom: '1rem', border: 'none' }}>
                <div className="admin-list-item" style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '1rem 1.5rem',
                  userSelect: 'none',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.06)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.03)'; }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ display: 'flex', gap: '0.2rem' }}>
                      <button onClick={() => moveGame(g._id, 'up')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Up"><FaArrowUp /></button>
                      <button onClick={() => moveGame(g._id, 'down')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Down"><FaArrowDown /></button>
                    </div>
                    <strong style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <FaGamepad /> {g.title}
                      {(g.genreEn || g.genreEs) && (
                        <span style={{ fontWeight: 'normal', opacity: 0.75, fontSize: '0.85rem' }}>
                          — {g.genreEn || g.genreEs}
                        </span>
                      )}
                    </strong>
                  </div>

                  <div className="admin-list-item-actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => openGameModalForEdit(g)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>Edit</button>
                      <button onClick={() => deleteGame(g._id)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}>Delete</button>
                    </div>
                  </div>
                </div>
              </li>
            ))
        ) : activeTab === 'about' ? (
          <li style={{ display: 'block', padding: 0, border: 'none' }}>
            <form onSubmit={saveAbout} className="admin-form glass-panel" style={{ borderRadius: '16px', padding: '2rem', marginBottom: '4rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h3 style={{ margin: 0 }}>About Page Entry (/about)</h3>
                <a href="/about" target="_blank" rel="noreferrer" style={{ fontSize: '0.85rem', textDecoration: 'underline' }}>
                  Preview /about &rarr;
                </a>
              </div>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Heading (EN) — e.g. Who is J Violet Luna?"
                  value={aboutForm.titleEn}
                  onChange={e => setAboutForm({ ...aboutForm, titleEn: e.target.value })}
                  style={{ flex: '1 1 260px' }}
                />
                <input
                  type="text"
                  placeholder="Heading (ES) — e.g. ¿Quién es J Violet Luna?"
                  value={aboutForm.titleEs}
                  onChange={e => setAboutForm({ ...aboutForm, titleEs: e.target.value })}
                  style={{ flex: '1 1 260px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Subtitle / Tagline (EN)"
                  value={aboutForm.subtitleEn}
                  onChange={e => setAboutForm({ ...aboutForm, subtitleEn: e.target.value })}
                  style={{ flex: '1 1 260px' }}
                />
                <input
                  type="text"
                  placeholder="Subtitle / Tagline (ES)"
                  value={aboutForm.subtitleEs}
                  onChange={e => setAboutForm({ ...aboutForm, subtitleEs: e.target.value })}
                  style={{ flex: '1 1 260px' }}
                />
              </div>

              <label style={{ fontWeight: 600, marginTop: '0.5rem' }}>Polaroid Portrait Image (Max 15MB)</label>
              <input type="file" accept="image/*" onChange={handleAboutPortraitChange} />
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Or paste portrait image URL"
                  value={aboutForm.portraitImage}
                  onChange={e => setAboutForm({ ...aboutForm, portraitImage: e.target.value })}
                  style={{ flex: '2 1 260px' }}
                />
                <input
                  type="text"
                  placeholder="Polaroid Marker Credit (e.g. J.V.L.)"
                  value={aboutForm.portraitCredit}
                  onChange={e => setAboutForm({ ...aboutForm, portraitCredit: e.target.value })}
                  style={{ flex: '1 1 180px' }}
                />
              </div>
              {aboutForm.portraitImage && aboutForm.portraitImage !== 'Uploading...' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <img
                    src={aboutForm.portraitImage}
                    alt="About portrait preview"
                    style={{ width: '160px', maxHeight: '200px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-color)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setAboutForm({ ...aboutForm, portraitImage: '' })}
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.78rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}
                  >
                    Remove Picture
                  </button>
                </div>
              )}

              <label style={{ fontWeight: 600, marginTop: '0.75rem' }}>Who is J Violet Luna? — Biography (EN)</label>
              <Editor
                value={aboutForm.bioEn}
                onChange={e => setAboutForm({ ...aboutForm, bioEn: e.target.value })}
                containerProps={{ style: { minHeight: '180px', background: 'transparent' } }}
              />

              <label style={{ fontWeight: 600, marginTop: '0.75rem' }}>¿Quién es J Violet Luna? — Biografía (ES)</label>
              <Editor
                value={aboutForm.bioEs}
                onChange={e => setAboutForm({ ...aboutForm, bioEs: e.target.value })}
                containerProps={{ style: { minHeight: '180px', background: 'transparent' } }}
              />

              <label style={{ fontWeight: 600, marginTop: '0.75rem' }}>All My Work (EN)</label>
              <Editor
                value={aboutForm.projectsIntroEn}
                onChange={e => setAboutForm({ ...aboutForm, projectsIntroEn: e.target.value })}
                containerProps={{ style: { minHeight: '160px', background: 'transparent' } }}
              />

              <label style={{ fontWeight: 600, marginTop: '0.75rem' }}>Todo Mi Trabajo (ES)</label>
              <Editor
                value={aboutForm.projectsIntroEs}
                onChange={e => setAboutForm({ ...aboutForm, projectsIntroEs: e.target.value })}
                containerProps={{ style: { minHeight: '160px', background: 'transparent' } }}
              />

              <label style={{ fontWeight: 600, marginTop: '0.75rem' }}>Author&apos;s Note / Colophon (optional)</label>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <textarea
                  rows="3"
                  placeholder="Author's Note (EN)"
                  value={aboutForm.writersNoteEn}
                  onChange={e => setAboutForm({ ...aboutForm, writersNoteEn: e.target.value })}
                  style={{ flex: '1 1 240px' }}
                />
                <textarea
                  rows="3"
                  placeholder="Nota del Autor (ES)"
                  value={aboutForm.writersNoteEs}
                  onChange={e => setAboutForm({ ...aboutForm, writersNoteEs: e.target.value })}
                  style={{ flex: '1 1 240px' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '1rem' }}>
                <button
                  type="submit"
                  disabled={isSavingAbout}
                  style={{ padding: '1rem 2rem', background: 'var(--text-color)', color: 'var(--bg-color)' }}
                >
                  {isSavingAbout ? 'Saving...' : 'Save About Entry'}
                </button>
                {aboutSavedNotice && (
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#2ecc71' }}>{aboutSavedNotice}</span>
                )}
              </div>
            </form>
          </li>
        ) : activeTab === 'card' ? (
          <li style={{ display: 'block', padding: 0, border: 'none' }}>
            <form onSubmit={saveCard} className="admin-form glass-panel" style={{ borderRadius: '16px', padding: '2rem', marginBottom: '4rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h3 style={{ margin: 0 }}>Card View Editor (/card)</h3>
                <a href="/card" target="_blank" rel="noreferrer" style={{ fontSize: '0.85rem', textDecoration: 'underline' }}>
                  Preview /card &rarr;
                </a>
              </div>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Display Name (e.g. J Violet Luna)"
                  value={cardForm.name}
                  onChange={e => setCardForm({ ...cardForm, name: e.target.value })}
                  style={{ flex: '1 1 240px' }}
                />
                <input
                  type="text"
                  placeholder="Handle / Kicker (e.g. @jvioletluna)"
                  value={cardForm.handle}
                  onChange={e => setCardForm({ ...cardForm, handle: e.target.value })}
                  style={{ flex: '1 1 240px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <textarea
                  rows="2"
                  placeholder="Bio / Tagline (EN)"
                  value={cardForm.taglineEn}
                  onChange={e => setCardForm({ ...cardForm, taglineEn: e.target.value })}
                  style={{ flex: '1 1 240px' }}
                />
                <textarea
                  rows="2"
                  placeholder="Bio / Tagline (ES)"
                  value={cardForm.taglineEs}
                  onChange={e => setCardForm({ ...cardForm, taglineEs: e.target.value })}
                  style={{ flex: '1 1 240px' }}
                />
              </div>

              <label style={{ fontWeight: 600, marginTop: '0.5rem' }}>Card Profile Image (Max 15MB)</label>
              <input type="file" accept="image/*" onChange={handleCardAvatarChange} />
              <input
                type="text"
                placeholder="Or paste avatar image URL (leave blank to fallback to About portrait / emblem)"
                value={cardForm.avatarImage}
                onChange={e => setCardForm({ ...cardForm, avatarImage: e.target.value })}
              />
              {cardForm.avatarImage && cardForm.avatarImage !== 'Uploading...' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <img
                    src={cardForm.avatarImage}
                    alt="Card avatar preview"
                    style={{ width: '96px', height: '96px', objectFit: 'cover', borderRadius: '50%', border: '2px solid var(--border-color)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setCardForm({ ...cardForm, avatarImage: '' })}
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.78rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}
                  >
                    Remove Picture
                  </button>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <label style={{ fontWeight: 600 }}>Card Links</label>
                <button type="button" onClick={addCardLink} style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <FaPlus size={12} /> Add Link
                </button>
              </div>

              {cardForm.links.length === 0 && (
                <p style={{ opacity: 0.65, fontSize: '0.85rem', margin: 0 }}>
                  No custom links saved yet (default PATHS links are shown until you add links here).
                </p>
              )}

              {cardForm.links.map((link, idx) => (
                <div
                  key={idx}
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.85rem' }}>Link #{idx + 1}</strong>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', marginRight: '0.5rem' }}>
                        <input
                          type="checkbox"
                          checked={link.enabled !== false}
                          onChange={e => updateCardLink(idx, 'enabled', e.target.checked)}
                        />
                        Visible
                      </label>
                      <button type="button" onClick={() => moveCardLink(idx, 'up')} style={{ padding: '0.25rem 0.45rem', fontSize: '0.75rem' }} title="Move Up"><FaArrowUp /></button>
                      <button type="button" onClick={() => moveCardLink(idx, 'down')} style={{ padding: '0.25rem 0.45rem', fontSize: '0.75rem' }} title="Move Down"><FaArrowDown /></button>
                      <button type="button" onClick={() => removeCardLink(idx)} style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}>Remove</button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      placeholder="Label (EN)"
                      value={link.titleEn || ''}
                      onChange={e => updateCardLink(idx, 'titleEn', e.target.value)}
                      style={{ flex: '1 1 180px' }}
                    />
                    <input
                      type="text"
                      placeholder="Label (ES)"
                      value={link.titleEs || ''}
                      onChange={e => updateCardLink(idx, 'titleEs', e.target.value)}
                      style={{ flex: '1 1 180px' }}
                    />
                    <select
                      value={link.icon || 'link'}
                      onChange={e => updateCardLink(idx, 'icon', e.target.value)}
                      style={{ flex: '0 1 140px' }}
                    >
                      <option value="link">Link</option>
                      <option value="instagram">Instagram</option>
                      <option value="tiktok">TikTok</option>
                      <option value="youtube">YouTube</option>
                      <option value="spotify">Spotify</option>
                      <option value="soundcloud">SoundCloud</option>
                      <option value="github">GitHub</option>
                      <option value="twitter">X / Twitter</option>
                      <option value="email">Email</option>
                      <option value="globe">Website</option>
                      <option value="user">About / Profile</option>
                      <option value="compass">Anthology</option>
                      <option value="book">Letters</option>
                      <option value="palette">Visuals</option>
                      <option value="film">Videos</option>
                      <option value="gamepad">Games</option>
                      <option value="terminal">Dev</option>
                      <option value="music">Music</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    placeholder="URL (e.g. https://instagram.com/... , mailto:... , or /about)"
                    value={link.url || ''}
                    onChange={e => updateCardLink(idx, 'url', e.target.value)}
                  />
                </div>
              ))}

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="Footer Note (EN, optional)"
                  value={cardForm.footerNoteEn}
                  onChange={e => setCardForm({ ...cardForm, footerNoteEn: e.target.value })}
                  style={{ flex: '1 1 240px' }}
                />
                <input
                  type="text"
                  placeholder="Footer Note (ES, optional)"
                  value={cardForm.footerNoteEs}
                  onChange={e => setCardForm({ ...cardForm, footerNoteEs: e.target.value })}
                  style={{ flex: '1 1 240px' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '1rem' }}>
                <button
                  type="submit"
                  disabled={isSavingCard}
                  style={{ padding: '1rem 2rem', background: 'var(--text-color)', color: 'var(--bg-color)' }}
                >
                  {isSavingCard ? 'Saving...' : 'Save Card View'}
                </button>
                {cardSavedNotice && (
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#2ecc71' }}>{cardSavedNotice}</span>
                )}
              </div>
            </form>
          </li>
        ) : (
          chapters.filter(c => {
            if (activeTab === 'vents' && !c.isVent) return false;
            if (activeTab === 'main' && c.isVent) return false;

          if (!searchQuery) return true;
          const query = searchQuery.toLowerCase();
          if (c.title && c.title.toLowerCase().includes(query)) return true;
          if (c.titleEn && c.titleEn.toLowerCase().includes(query)) return true;
          const chapterPoems = poems.filter(p => p.chapterId === c._id);
          return chapterPoems.some(p => (p.title && p.title.toLowerCase().includes(query)) || (p.titleEn && p.titleEn.toLowerCase().includes(query)));
        }).map((c, index) => {
          const chapterPoems = poems.filter(p => p.chapterId === c._id);
          const isExpanded = expandedChapters.has(c._id);
          const hasPoems = !c.isIntermission && !c.isVent;
          
          return (
            <li key={c._id} style={{ display: 'block', padding: 0, marginBottom: '1rem', border: 'none' }}>
              <div className="admin-list-item" style={{ 
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
                padding: '1rem 1.5rem', 
                cursor: hasPoems ? 'pointer' : 'default',
                userSelect: 'none',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.06)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.03)'; }}
              onClick={() => { if(hasPoems) toggleChapter(c._id); }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <input 
                    type="checkbox" 
                    checked={selectedItems.has(`chapter:${c._id}`)} 
                    onChange={(e) => toggleSelection(e, c._id, 'chapter')} 
                    onClick={e => e.stopPropagation()}
                    style={{ transform: 'scale(1.2)' }}
                  />
                  <div style={{ display: 'flex', gap: '0.2rem' }} onClick={e => e.stopPropagation()}>
                    <button onClick={() => moveChapter(c._id, 'up')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Up"><FaArrowUp /></button>
                    <button onClick={() => moveChapter(c._id, 'down')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Down"><FaArrowDown /></button>
                  </div>
                  
                  <strong style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {hasPoems && (
                      <span style={{ color: '#888', display: 'flex', alignItems: 'center' }}>
                        {isExpanded ? <FaChevronDown size={14} /> : <FaChevronRight size={14} />}
                      </span>
                    )}
                    {c.isIntermission ? <><FaTicketAlt /> Intermission: {c.title}</> : c.isVent ? <><FaStickyNote /> Vent: {c.title}</> : <><FaBookOpen /> Chapter: {c.title}</>}
                    {c.hasImage && <FaImage title="Has Image" style={{ marginLeft: '0.5rem', color: '#888', fontSize: '0.9rem' }} />}
                  </strong>
                </div>

                <div className="admin-list-item-actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  {hasPoems && !isExpanded && (
                    <span style={{ fontSize: '0.8rem', background: 'rgba(0,0,0,0.1)', padding: '0.2rem 0.6rem', borderRadius: '12px' }}>
                      {chapterPoems.length} poem{chapterPoems.length !== 1 ? 's' : ''}
                    </span>
                  )}
                  
                  {/* Desktop Inline Actions */}
                  <div className="desktop-inline-actions" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginRight: '1rem' }} onClick={e => e.stopPropagation()}>
                    {!c.isIntermission && !c.isVent && (
                      <select 
                        value={c.theme || 'winter'} 
                        onChange={async (e) => {
                          await api.put(`/chapters/${c._id}`, { theme: e.target.value });
                          fetchData();
                        }}
                        style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem', borderRadius: '4px', background: 'transparent', color: 'var(--text-color)', border: '1px solid var(--border-color)' }}
                      >
                        <option value="winter">Winter</option>
                        <option value="spring">Spring</option>
                        <option value="summer">Summer</option>
                        <option value="autumn">Autumn</option>
                      </select>
                    )}
                    
                    <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.5rem', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                      <FaImage /> {c.hasImage ? 'Change Image' : 'Add Image'}
                      <input 
                        type="file" 
                        accept="image/*" 
                        style={{ display: 'none' }} 
                        onChange={async (e) => {
                          const file = e.target.files[0];
                          if (!file) return;
                          
                          if (file.size > 15 * 1024 * 1024) {
                            alert("File is too large (max 15MB)");
                            return;
                          }
                          
                          e.target.parentElement.style.opacity = 0.5; // optimistic UI
                          const url = await uploadFileToSupabase(file, `chapter_${c._id}`);
                          e.target.parentElement.style.opacity = 1;
                          
                          if (url) {
                            await api.put(`/chapters/${c._id}`, { image: url });
                            fetchData();
                          }
                        }} 
                      />
                    </label>
                    {c.hasImage && (
                      <button 
                        onClick={(e) => togglePreview('chapter', c._id, e)}
                        style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-color)', cursor: 'pointer' }}
                      >
                        {previewImages[`chapter-${c._id}`] ? 'Hide Preview' : 'Preview'}
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }} onClick={e => e.stopPropagation()}>
                    {c.isIntermission ? (
                      <button onClick={() => openIntermissionModalForEdit(c)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>Edit</button>
                    ) : c.isVent ? (
                      <button onClick={() => openVentModalForEdit(c)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>Edit</button>
                    ) : activeTab === 'dev' ? (
          devProjects
            .filter(d => {
              if (!searchQuery) return true;
              const q = searchQuery.toLowerCase();
              return (
                (d.titleEn && d.titleEn.toLowerCase().includes(q)) ||
                (d.titleEs && d.titleEs.toLowerCase().includes(q)) ||
                (d.techStack && d.techStack.toLowerCase().includes(q)) ||
                (d.descriptionEn && d.descriptionEn.toLowerCase().includes(q))
              );
            })
            .map((d) => (
              <li key={d._id} style={{ display: 'block', padding: 0, marginBottom: '1rem', border: 'none' }}>
                <div className="admin-list-item" style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '1rem 1.5rem',
                  userSelect: 'none',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.06)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.03)'; }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ display: 'flex', gap: '0.2rem' }}>
                      <button onClick={() => moveDevProject(d._id, 'up')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Up"><FaArrowUp /></button>
                      <button onClick={() => moveDevProject(d._id, 'down')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Down"><FaArrowDown /></button>
                    </div>
                    <strong style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <FaTerminal style={{ color: d.terminalColor || 'inherit' }} /> {d.titleEn || d.titleEs}
                      {d.year && <span style={{ fontWeight: 'normal', opacity: 0.7, fontSize: '0.85rem' }}>({d.year})</span>}
                      {d.image && <FaImage title="Has Screenshot" style={{ color: '#888', fontSize: '0.9rem' }} />}
                    </strong>
                  </div>

                  <div className="admin-list-item-actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => openDevModalForEdit(d)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>Edit</button>
                      <button onClick={() => deleteDevProject(d._id)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}>Delete</button>
                    </div>
                  </div>
                </div>
              </li>
            ))
        ) : activeTab === 'games' ? (
          games
            .filter(g => {
              if (!searchQuery) return true;
              const q = searchQuery.toLowerCase();
              return (
                (g.title && g.title.toLowerCase().includes(q)) ||
                (g.genreEn && g.genreEn.toLowerCase().includes(q)) ||
                (g.genreEs && g.genreEs.toLowerCase().includes(q)) ||
                (g.descriptionEn && g.descriptionEn.toLowerCase().includes(q))
              );
            })
            .map((g) => (
              <li key={g._id} style={{ display: 'block', padding: 0, marginBottom: '1rem', border: 'none' }}>
                <div className="admin-list-item" style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '1rem 1.5rem',
                  userSelect: 'none',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.06)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.03)'; }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ display: 'flex', gap: '0.2rem' }}>
                      <button onClick={() => moveGame(g._id, 'up')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Up"><FaArrowUp /></button>
                      <button onClick={() => moveGame(g._id, 'down')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }} title="Move Down"><FaArrowDown /></button>
                    </div>
                    <strong style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <FaGamepad /> {g.title}
                      {(g.genreEn || g.genreEs) && (
                        <span style={{ fontWeight: 'normal', opacity: 0.75, fontSize: '0.85rem' }}>
                          — {g.genreEn || g.genreEs}
                        </span>
                      )}
                    </strong>
                  </div>

                  <div className="admin-list-item-actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => openGameModalForEdit(g)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>Edit</button>
                      <button onClick={() => deleteGame(g._id)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}>Delete</button>
                    </div>
                  </div>
                </div>
              </li>
            ))
        ) : (
                      <button onClick={() => openChapterModalForEdit(c)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>Edit Details</button>
                    )}
                    <button onClick={() => deleteChapter(c._id)} style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}>Delete</button>
                  </div>
                </div>
              </div>
              
              <AnimatePresence>
                {previewImages[`chapter-${c._id}`] && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    style={{ background: 'rgba(0,0,0,0.02)', padding: '1rem', display: 'flex', justifyContent: 'center', borderBottom: '1px solid rgba(0,0,0,0.05)' }}
                  >
                    <img src={previewImages[`chapter-${c._id}`]} style={{ maxHeight: '300px', objectFit: 'contain', borderRadius: '4px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} alt="Preview" />
                  </motion.div>
                )}
              </AnimatePresence>

              {hasPoems && isExpanded && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }} 
                  animate={{ opacity: 1, height: 'auto' }} 
                  style={{ padding: '1rem 0 1rem 2.5rem', borderLeft: '2px solid var(--border-color)', marginLeft: '1.5rem', marginTop: '0.5rem' }}
                >
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {chapterPoems.map(p => (
                      <React.Fragment key={p._id}>
                        <li className="admin-list-poem-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                            <input 
                              type="checkbox" 
                              checked={selectedItems.has(`poem:${p._id}`)} 
                              onChange={(e) => toggleSelection(e, p._id, 'poem')} 
                              style={{ transform: 'scale(1.1)' }}
                            />
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: 0.9 }}>
                              <FaFileAlt style={{ color: 'var(--text-color)', opacity: 0.7 }} /> 
                              {p.title} 
                              {p.hasImage && <FaImage title="Has Image" style={{ color: '#888', fontSize: '0.8rem' }} />}
                            </span>
                          </span>
                          <div className="admin-list-poem-actions" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.1rem 0.4rem', fontSize: '0.7rem', borderRadius: '4px', border: '1px solid var(--border-color)', marginRight: '0.5rem' }}>
                              <FaImage /> {p.hasImage ? 'Change' : 'Add Image'}
                              <input 
                                type="file" 
                                accept="image/*" 
                                style={{ display: 'none' }} 
                                onChange={async (e) => {
                                  const file = e.target.files[0];
                                  if (!file) return;

                                  if (file.size > 15 * 1024 * 1024) {
                                    alert("File is too large (max 15MB)");
                                    return;
                                  }

                                  e.target.parentElement.style.opacity = 0.5; // optimistic UI
                                  const url = await uploadFileToSupabase(file, `poem_${p._id}`);
                                  e.target.parentElement.style.opacity = 1;
                                  
                                  if (url) {
                                    await api.put(`/poems/${p._id}`, { image: url });
                                    fetchData();
                                  }
                                }} 
                              />
                            </label>
                            {p.hasImage && (
                              <button 
                                onClick={(e) => togglePreview('poem', p._id, e)}
                                style={{ padding: '0.1rem 0.4rem', fontSize: '0.7rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-color)', cursor: 'pointer', marginRight: '0.5rem' }}
                              >
                                {previewImages[`poem-${p._id}`] ? 'Hide Preview' : 'Preview'}
                              </button>
                            )}
                            <button onClick={() => movePoem(p, 'up')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }}><FaArrowUp /></button>
                            <button onClick={() => movePoem(p, 'down')} style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }}><FaArrowDown /></button>
                            <button onClick={() => openPoemModalForEdit(p)} style={{ padding: '0.1rem 0.4rem', marginRight: '0.5rem', fontSize: '0.7rem' }}>Edit</button>
                            <button onClick={() => deletePoem(p._id)} style={{ padding: '0.1rem 0.4rem', fontSize: '0.7rem', color: '#ff4d4d', borderColor: '#ff4d4d' }}>Delete</button>
                          </div>
                        </li>
                        <AnimatePresence>
                          {previewImages[`poem-${p._id}`] && (
                            <motion.li
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              style={{ background: 'rgba(0,0,0,0.02)', padding: '0.5rem', display: 'flex', justifyContent: 'center', borderBottom: '1px solid rgba(0,0,0,0.05)', listStyle: 'none' }}
                            >
                              <img src={previewImages[`poem-${p._id}`]} style={{ maxHeight: '200px', objectFit: 'contain', borderRadius: '4px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} alt="Preview" />
                            </motion.li>
                          )}
                        </AnimatePresence>
                      </React.Fragment>
                    ))}
                    {chapterPoems.length === 0 && (
                      <li style={{ fontStyle: 'italic', color: '#888', padding: '0.5rem 0', borderBottom: 'none' }}>No poems in this chapter.</li>
                    )}
                  </ul>
                  <button onClick={() => openPoemModalForNew(c._id)} style={{ marginTop: '1rem', fontSize: '0.85rem', padding: '0.5rem 1rem', background: 'transparent', border: `1px dashed ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'}`, borderRadius: '8px', color: 'var(--text-color)', cursor: 'pointer', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', transition: 'background 0.2s ease' }} onMouseEnter={e => e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <FaPlus size={10} /> Add New Poem to Chapter
                  </button>
                </motion.div>
              )}
            </li>
          );
        }))}
      </ul>

      {/* CHAPTER MODAL */}
      <AnimatePresence>
        {isChapterModalOpen && (
          <motion.div 
            className="modal-overlay"
            onClick={(e) => { if (e.target === e.currentTarget) setIsChapterModalOpen(false); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div 
              className="modal-content"
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            >
              <button className="modal-close" onClick={() => setIsChapterModalOpen(false)}>&times;</button>
              <h2 style={{ marginBottom: '2rem' }}>{chapterForm._id ? 'Edit Chapter' : 'Create Chapter'}</h2>
              <form onSubmit={saveChapter} className="admin-form" style={{ border: 'none', padding: 0 }}>
                <input type="text" placeholder="Chapter Title (ES)" value={chapterForm.title} onChange={e => setChapterForm({...chapterForm, title: e.target.value})} required />
                <input type="text" placeholder="Chapter Title (EN)" value={chapterForm.titleEn} onChange={e => setChapterForm({...chapterForm, titleEn: e.target.value})} />
                
                <label>Room Aesthetic Theme</label>
                <select value={chapterForm.theme || 'winter'} onChange={e => setChapterForm({...chapterForm, theme: e.target.value})} required>
                  <option value="winter">Winter</option>
                  <option value="spring">Spring</option>
                  <option value="summer">Summer</option>
                  <option value="autumn">Autumn</option>
                </select>

                <label>Writer's Note (ES)</label>
                <textarea placeholder="Writer's Note (ES) (optional)..." value={chapterForm.writersNote} onChange={e => setChapterForm({...chapterForm, writersNote: e.target.value})} rows="3" style={{ width: '100%', marginBottom: '1rem', padding: '0.5rem', borderRadius: '4px', border: '1px solid rgba(0,0,0,0.2)', background: 'rgba(255,255,255,0.8)' }} />
                
                <label>Writer's Note (EN)</label>
                <textarea placeholder="Writer's Note (EN) (optional)..." value={chapterForm.writersNoteEn} onChange={e => setChapterForm({...chapterForm, writersNoteEn: e.target.value})} rows="3" style={{ width: '100%', marginBottom: '1rem', padding: '0.5rem', borderRadius: '4px', border: '1px solid rgba(0,0,0,0.2)', background: 'rgba(255,255,255,0.8)' }} />

                <label>Chapter Cover Polaroid (optional)</label>
                <input type="file" accept="image/*" onChange={e => handleFileChange(e, setChapterForm)} />
                <input type="text" placeholder="Image Credit (e.g. Photo by John Doe)" value={chapterForm.imageCredit || ''} onChange={e => setChapterForm({...chapterForm, imageCredit: e.target.value})} />
                {chapterForm.image && <img src={chapterForm.image} alt="preview" style={{ width: '150px' }} />}
                
                <button type="submit" style={{ marginTop: '2rem', padding: '1rem', background: 'var(--text-color)', color: 'var(--bg-color)' }}>
                  {chapterForm._id ? 'Save Changes' : 'Create Chapter'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* POEM MODAL */}
      <AnimatePresence>
        {isPoemModalOpen && (
          <motion.div 
            className="modal-overlay"
            onClick={(e) => { if (e.target === e.currentTarget) setIsPoemModalOpen(false); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div 
              className="modal-content"
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            >
              <button className="modal-close" onClick={() => setIsPoemModalOpen(false)}>&times;</button>
              <h2 style={{ marginBottom: '2rem' }}>{poemForm._id ? 'Edit Poem' : 'Create Poem'}</h2>
              <form onSubmit={savePoem} className="admin-form" style={{ border: 'none', padding: 0 }}>
                <input type="text" placeholder="Poem Title (ES)" value={poemForm.title} onChange={e => setPoemForm({...poemForm, title: e.target.value})} required />
                <input type="text" placeholder="Poem Title (EN)" value={poemForm.titleEn} onChange={e => setPoemForm({...poemForm, titleEn: e.target.value})} />
                
                <div style={{ display: 'flex', gap: '1rem', margin: '1rem 0' }}>
                  <div style={{ flex: 1 }}>
                    <label>Chapter</label>
                    <select value={poemForm.chapterId} onChange={e => setPoemForm({...poemForm, chapterId: e.target.value})} required style={{ width: '100%' }}>
                      {chapters.filter(c => !c.isIntermission && !c.isVent).map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label>Background Animation</label>
                    <select value={poemForm.theme || 'none'} onChange={e => setPoemForm({...poemForm, theme: e.target.value})} required style={{ width: '100%' }}>
                      <option value="none">None (Default)</option>
                      <option value="winter">Winter (Snow)</option>
                      <option value="spring">Spring (Dandelions)</option>
                      <option value="summer">Summer (Fireflies)</option>
                      <option value="autumn">Autumn (Leaves)</option>
                      <option value="ambient">Ambient Dust</option>
                      <option value="digital">Digital Rain</option>
                      <option value="embers">Floating Embers</option>
                      <option value="clocks">Time & Clocks</option>
                      <option value="dawn">Dawn Light</option>
                      <option value="lgbt">Pride (Rainbow)</option>
                      <option value="class-actress">Class Actress</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem', marginTop: '1rem', gap: '0.5rem' }}>
                  {undoState?.type === 'poem' && (
                    <button type="button" onClick={handleUndoClean} style={{ background: '#555', color: '#fff', padding: '0.5rem 1rem', fontSize: '0.8rem', borderRadius: '4px', border: 'none' }}>Undo Rollback</button>
                  )}
                  <button type="button" onClick={handleCleanPoem} style={{ background: '#333', color: '#fff', padding: '0.5rem 1rem', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid #555' }} title="Removes inline fonts/sizes and fixes drop-cap issues while keeping bold/italics/linebreaks">✨ Standardize Typography</button>
                </div>

                <div style={{ background: 'white', color: 'black', marginBottom: '1.5rem', minHeight: '300px' }}>
                  <label style={{color: '#111'}}>Content (ES)</label>
                  <Editor value={poemForm.content} onChange={e => setPoemForm({...poemForm, content: e.target.value})} style={{ height: 'clamp(300px, 50vh, 600px)', overflowY: 'auto' }} />
                </div>
                <div style={{ background: 'white', color: 'black', marginBottom: '1.5rem', minHeight: '300px' }}>
                  <label style={{color: '#111'}}>Content (EN)</label>
                  <Editor value={poemForm.contentEn} onChange={e => setPoemForm({...poemForm, contentEn: e.target.value})} style={{ height: 'clamp(300px, 50vh, 600px)', overflowY: 'auto' }} />
                </div>
                <label>Image (optional)</label>
                <input type="file" accept="image/*" onChange={e => handleFileChange(e, setPoemForm)} />
                <input type="text" placeholder="Image Credit (e.g. Photo by John Doe)" value={poemForm.imageCredit || ''} onChange={e => setPoemForm({...poemForm, imageCredit: e.target.value})} />
                {poemForm.image && <img src={poemForm.image} alt="preview" style={{ width: '150px' }} />}
                <button type="submit" style={{ marginTop: '2rem', padding: '1rem', background: 'var(--text-color)', color: 'var(--bg-color)' }}>
                  {poemForm._id ? 'Save Changes' : 'Create Poem'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* INTERMISSION MODAL */}
      <AnimatePresence>
        {isIntermissionModalOpen && (
          <motion.div 
            className="modal-overlay"
            onClick={(e) => { if (e.target === e.currentTarget) setIsIntermissionModalOpen(false); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div 
              className="modal-content"
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            >
              <button className="modal-close" onClick={() => setIsIntermissionModalOpen(false)}>&times;</button>
              <h2 style={{ marginBottom: '2rem' }}>{intermissionForm._id ? 'Edit Intermission' : 'Create Intermission'}</h2>
              <form onSubmit={saveIntermission} className="admin-form" style={{ border: 'none', padding: 0 }}>
                <input type="text" placeholder="Intermission Title (ES)" value={intermissionForm.title} onChange={e => setIntermissionForm({...intermissionForm, title: e.target.value})} required />
                <input type="text" placeholder="Intermission Title (EN)" value={intermissionForm.titleEn} onChange={e => setIntermissionForm({...intermissionForm, titleEn: e.target.value})} />
                
                <label>Transport Type</label>
                <select value={intermissionForm.theme || 'plane'} onChange={e => setIntermissionForm({...intermissionForm, theme: e.target.value})} required>
                  <option value="plane">Plane (Midnight Radar)</option>
                  <option value="train">Train (Metro Map)</option>
                  <option value="bus">Bus (Highway)</option>
                  <option value="train-cherry">Train (Cherry Yum Yum)</option>
                </select>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem', marginTop: '1rem', gap: '0.5rem' }}>
                  {undoState?.type === 'intermission' && (
                    <button type="button" onClick={handleUndoClean} style={{ background: '#555', color: '#fff', padding: '0.5rem 1rem', fontSize: '0.8rem', borderRadius: '4px', border: 'none' }}>Undo Rollback</button>
                  )}
                  <button type="button" onClick={handleCleanIntermission} style={{ background: '#333', color: '#fff', padding: '0.5rem 1rem', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid #555' }} title="Removes inline fonts/sizes and fixes drop-cap issues while keeping bold/italics/linebreaks">✨ Standardize Typography</button>
                </div>

                <div style={{ background: 'white', color: 'black', margin: '1.5rem 0', minHeight: '300px' }}>
                  <label style={{color: '#111'}}>Content (ES)</label>
                  <Editor value={intermissionForm.content} onChange={e => setIntermissionForm({...intermissionForm, content: e.target.value})} style={{ height: 'clamp(300px, 50vh, 600px)', overflowY: 'auto' }} />
                </div>
                <div style={{ background: 'white', color: 'black', margin: '1.5rem 0', minHeight: '300px' }}>
                  <label style={{color: '#111'}}>Content (EN)</label>
                  <Editor value={intermissionForm.contentEn} onChange={e => setIntermissionForm({...intermissionForm, contentEn: e.target.value})} style={{ height: 'clamp(300px, 50vh, 600px)', overflowY: 'auto' }} />
                </div>
                <label>Image (optional)</label>
                <input type="file" accept="image/*" onChange={e => handleFileChange(e, setIntermissionForm)} />
                <input type="text" placeholder="Image Credit (e.g. Photo by John Doe)" value={intermissionForm.imageCredit || ''} onChange={e => setIntermissionForm({...intermissionForm, imageCredit: e.target.value})} />
                {intermissionForm.image && <img src={intermissionForm.image} alt="preview" style={{ width: '150px', display: 'block', marginTop: '1rem' }} />}
                <button type="submit" style={{ marginTop: '2rem', padding: '1rem', background: 'var(--text-color)', color: 'var(--bg-color)' }}>
                  {intermissionForm._id ? 'Save Changes' : 'Create Intermission'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* VENT MODAL */}
      <AnimatePresence>
        {isVentModalOpen && (
          <motion.div 
            className="modal-overlay"
            onClick={(e) => { if (e.target === e.currentTarget) setIsVentModalOpen(false); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div 
              className="modal-content"
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            >
              <button className="modal-close" onClick={() => setIsVentModalOpen(false)}>&times;</button>
              <h2 style={{ marginBottom: '2rem' }}>{ventForm._id ? 'Edit Vent' : 'Create Vent'}</h2>
              <form onSubmit={saveVent} className="admin-form" style={{ border: 'none', padding: 0 }}>
                <input type="text" placeholder="Vent Title (ES)" value={ventForm.title} onChange={e => setVentForm({...ventForm, title: e.target.value})} required />
                <input type="text" placeholder="Vent Title (EN)" value={ventForm.titleEn} onChange={e => setVentForm({...ventForm, titleEn: e.target.value})} />
                
                <label>Vent Aesthetic Theme</label>
                <select value={ventForm.theme || 'notebook'} onChange={e => setVentForm({...ventForm, theme: e.target.value})} required>
                  <option value="notebook">Notebook (Stacked Pages)</option>
                  <option value="postits">Post-its (Scattered)</option>
                </select>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem', marginTop: '1rem', gap: '0.5rem' }}>
                  {undoState?.type === 'vent' && (
                    <button type="button" onClick={handleUndoClean} style={{ background: '#555', color: '#fff', padding: '0.5rem 1rem', fontSize: '0.8rem', borderRadius: '4px', border: 'none' }}>Undo Rollback</button>
                  )}
                  <button type="button" onClick={handleCleanVent} style={{ background: '#333', color: '#fff', padding: '0.5rem 1rem', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid #555' }} title="Removes inline fonts/sizes and fixes drop-cap issues while keeping bold/italics/linebreaks">✨ Standardize Typography</button>
                </div>

                <div style={{ background: 'white', color: 'black', margin: '1.5rem 0', minHeight: '300px' }}>
                  <label style={{color: '#111'}}>Content (ES)</label>
                  <Editor value={ventForm.content} onChange={e => setVentForm({...ventForm, content: e.target.value})} style={{ height: 'clamp(300px, 50vh, 600px)', overflowY: 'auto' }} />
                </div>
                <div style={{ background: 'white', color: 'black', margin: '1.5rem 0', minHeight: '300px' }}>
                  <label style={{color: '#111'}}>Content (EN)</label>
                  <Editor value={ventForm.contentEn} onChange={e => setVentForm({...ventForm, contentEn: e.target.value})} style={{ height: 'clamp(300px, 50vh, 600px)', overflowY: 'auto' }} />
                </div>
                <label>Cover Image (optional)</label>
                <input type="file" accept="image/*" onChange={e => handleFileChange(e, setVentForm)} />
                <input type="text" placeholder="Image Credit (e.g. Photo by John Doe)" value={ventForm.imageCredit || ''} onChange={e => setVentForm({...ventForm, imageCredit: e.target.value})} />
                {ventForm.image && <img src={ventForm.image} alt="preview" style={{ width: '150px', display: 'block', marginTop: '1rem' }} />}
                <button type="submit" style={{ marginTop: '2rem', padding: '1rem', background: '#fdfd96', color: '#111', border: '1px solid #111' }}>
                  {ventForm._id ? 'Save Vent' : 'Create Vent'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TRACK MODAL */}
      <AnimatePresence>
        {isTrackModalOpen && (
          <motion.div 
            className="modal-overlay"
            onClick={(e) => { if (e.target === e.currentTarget) setIsTrackModalOpen(false); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div 
              className="modal-content"
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            >
              <button className="modal-close" onClick={() => setIsTrackModalOpen(false)}>&times;</button>
              <h2 style={{ marginBottom: '2rem' }}>{trackForm._id ? 'Edit Track' : 'Create Track'}</h2>
              <form onSubmit={saveTrack} className="admin-form" style={{ border: 'none', padding: 0 }}>
                <input type="text" placeholder="Track / Mix Title" value={trackForm.title} onChange={e => setTrackForm({...trackForm, title: e.target.value})} required />
                <input type="text" placeholder="Artist / Alias" value={trackForm.artist} onChange={e => setTrackForm({...trackForm, artist: e.target.value})} required />

                <label>Category</label>
                <select value={trackForm.category || 'production'} onChange={e => setTrackForm({...trackForm, category: e.target.value})} required>
                  <option value="production">Production (Original / Stems / Cassette)</option>
                  <option value="djing">DJing (Sets / Mixes / Decks)</option>
                </select>

                <input type="text" placeholder="BPM / Venue / Duration Note (optional, e.g. 132 BPM · 45m)" value={trackForm.bpm || ''} onChange={e => setTrackForm({...trackForm, bpm: e.target.value})} />
                <input type="url" placeholder="External Set / Mix Link (optional — SoundCloud, YouTube, Mixcloud)" value={trackForm.mixUrl || ''} onChange={e => setTrackForm({...trackForm, mixUrl: e.target.value})} />
                
                <label>Audio File</label>
                <input type="file" accept="audio/*" onChange={e => handleAudioChange(e, setTrackForm)} />
                {trackForm.audioUrl && (
                  <div style={{ marginTop: '1rem' }}>
                    <audio controls src={trackForm.audioUrl} style={{ width: '100%' }} />
                    <p style={{ fontSize: '0.8rem', opacity: 0.7, wordBreak: 'break-all' }}>{trackForm.audioUrl}</p>
                  </div>
                )}
                
                <button type="submit" style={{ marginTop: '2rem', padding: '1rem', background: 'var(--text-color)', color: 'var(--bg-color)' }}>
                  {trackForm._id ? 'Save Track' : 'Create Track'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* VIDEO MODAL */}
      <AnimatePresence>
        {isVideoModalOpen && (
          <motion.div 
            className="modal-overlay"
            onClick={(e) => { if (e.target === e.currentTarget) setIsVideoModalOpen(false); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div 
              className="modal-content"
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            >
              <button className="modal-close" onClick={() => setIsVideoModalOpen(false)}>&times;</button>
              <h2 style={{ marginBottom: '2rem' }}>{videoForm._id ? 'Edit Video' : 'Add Video'}</h2>
              <form onSubmit={saveVideo} className="admin-form" style={{ border: 'none', padding: 0 }}>
                <input type="text" placeholder="Video URL (YouTube link, Shorts, ID, or direct MP4/WebM URL)" value={videoForm.url} onChange={e => setVideoForm({...videoForm, url: e.target.value})} required />
                <label>Or Upload Video File (Max 150MB)</label>
                <input type="file" accept="video/*" onChange={e => handleVideoChange(e, setVideoForm)} style={{ marginBottom: '1rem' }} />
                
                <input type="text" placeholder="Author (e.g. username)" value={videoForm.author} onChange={e => setVideoForm({...videoForm, author: e.target.value})} required />
                <textarea placeholder="Description" value={videoForm.description} onChange={e => setVideoForm({...videoForm, description: e.target.value})} required style={{ padding: '0.8rem', borderRadius: '10px', minHeight: '100px', border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-color)', fontFamily: 'inherit' }} />
                
                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <label>Likes</label>
                    <input type="number" value={videoForm.likes} onChange={e => setVideoForm({...videoForm, likes: parseInt(e.target.value) || 0})} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label>Comments</label>
                    <input type="number" value={videoForm.comments} onChange={e => setVideoForm({...videoForm, comments: parseInt(e.target.value) || 0})} />
                  </div>
                </div>

                {videoForm.url && videoForm.url !== 'Uploading...' && (
                  <div style={{ marginTop: '1rem' }}>
                    {getAdminYouTubeEmbedUrl(videoForm.url) ? (
                      <iframe
                        src={getAdminYouTubeEmbedUrl(videoForm.url)}
                        title="YouTube preview"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{ width: '100%', height: '220px', border: 'none', borderRadius: '8px', background: '#000' }}
                      />
                    ) : (
                      <video controls src={videoForm.url} style={{ width: '100%', maxHeight: '200px', background: '#000' }} />
                    )}
                  </div>
                )}
                
                <button type="submit" style={{ marginTop: '2rem', padding: '1rem', background: 'var(--text-color)', color: 'var(--bg-color)' }}>
                  {videoForm._id ? 'Save Video' : 'Add Video'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* VISUAL MODAL */}
      <AnimatePresence>
        {isVisualModalOpen && (
          <motion.div 
            className="modal-overlay"
            onClick={(e) => { if (e.target === e.currentTarget) setIsVisualModalOpen(false); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div 
              className="modal-content"
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            >
              <button className="modal-close" onClick={() => setIsVisualModalOpen(false)}>&times;</button>
              <h2 style={{ marginBottom: '2rem' }}>{visualForm._id ? 'Edit Artwork' : 'Add Artwork'}</h2>
              <form onSubmit={saveVisual} className="admin-form" style={{ border: 'none', padding: 0 }}>
                <input type="text" placeholder="Title (EN)" value={visualForm.titleEn} onChange={e => setVisualForm({...visualForm, titleEn: e.target.value})} required />
                <input type="text" placeholder="Title (ES)" value={visualForm.titleEs} onChange={e => setVisualForm({...visualForm, titleEs: e.target.value})} />
                
                <input type="text" placeholder="Author" value={visualForm.author} onChange={e => setVisualForm({...visualForm, author: e.target.value})} required />
                
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <input type="text" placeholder="Technique (EN)" value={visualForm.techniqueEn} onChange={e => setVisualForm({...visualForm, techniqueEn: e.target.value})} style={{ flex: 1 }} />
                  <input type="text" placeholder="Technique (ES)" value={visualForm.techniqueEs} onChange={e => setVisualForm({...visualForm, techniqueEs: e.target.value})} style={{ flex: 1 }} />
                </div>
                
                <input type="text" placeholder="Year" value={visualForm.year} onChange={e => setVisualForm({...visualForm, year: e.target.value})} />
                
                <textarea placeholder="Description (EN)" value={visualForm.descriptionEn} onChange={e => setVisualForm({...visualForm, descriptionEn: e.target.value})} style={{ width: '100%', marginBottom: '1rem', padding: '0.5rem', borderRadius: '4px', border: '1px solid rgba(0,0,0,0.2)', background: 'rgba(255,255,255,0.8)' }} rows="3" />
                <textarea placeholder="Description (ES)" value={visualForm.descriptionEs} onChange={e => setVisualForm({...visualForm, descriptionEs: e.target.value})} style={{ width: '100%', marginBottom: '1rem', padding: '0.5rem', borderRadius: '4px', border: '1px solid rgba(0,0,0,0.2)', background: 'rgba(255,255,255,0.8)' }} rows="3" />
                
                <label>Artwork Image (Max 15MB)</label>
                <input type="file" accept="image/*" onChange={e => handleFileChange(e, setVisualForm)} />
                {visualForm.image && <img src={visualForm.image} alt="preview" style={{ width: '150px', display: 'block', marginTop: '1rem' }} />}
                
                <button type="submit" style={{ marginTop: '2rem', padding: '1rem', background: 'var(--text-color)', color: 'var(--bg-color)' }}>
                  {visualForm._id ? 'Save Artwork' : 'Add Artwork'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DEV PROJECT MODAL */}
      <AnimatePresence>
        {isDevModalOpen && (
          <motion.div 
            className="modal-overlay"
            onClick={(e) => { if (e.target === e.currentTarget) setIsDevModalOpen(false); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div 
              className="modal-content"
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            >
              <button className="modal-close" onClick={() => setIsDevModalOpen(false)}>&times;</button>
              <h2 style={{ marginBottom: '2rem' }}>{devForm._id ? 'Edit Dev Project' : 'Add Dev Project'}</h2>
              <form onSubmit={saveDevProject} className="admin-form" style={{ border: 'none', padding: 0 }}>
                <input type="text" placeholder="Project Title (EN)" value={devForm.titleEn} onChange={e => setDevForm({...devForm, titleEn: e.target.value})} required />
                <input type="text" placeholder="Project Title (ES, optional)" value={devForm.titleEs} onChange={e => setDevForm({...devForm, titleEs: e.target.value})} />

                <input type="text" placeholder="Custom Terminal Command (optional, e.g. ./launch myapp)" value={devForm.command} onChange={e => setDevForm({...devForm, command: e.target.value})} style={{ fontFamily: 'monospace' }} />

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <input type="text" placeholder="Tech Stack (e.g. React, Node, Postgres)" value={devForm.techStack} onChange={e => setDevForm({...devForm, techStack: e.target.value})} style={{ flex: 2 }} />
                  <input type="text" placeholder="Year / Version" value={devForm.year} onChange={e => setDevForm({...devForm, year: e.target.value})} style={{ flex: 1 }} />
                </div>

                <textarea placeholder="Short Brief / Explanation (EN)" value={devForm.descriptionEn} onChange={e => setDevForm({...devForm, descriptionEn: e.target.value})} required rows="4" />
                <textarea placeholder="Short Brief / Explanation (ES, optional)" value={devForm.descriptionEs} onChange={e => setDevForm({...devForm, descriptionEs: e.target.value})} rows="4" />

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <input type="url" placeholder="Live App URL (optional)" value={devForm.liveUrl} onChange={e => setDevForm({...devForm, liveUrl: e.target.value})} style={{ flex: 1 }} />
                  <input type="url" placeholder="GitHub / Repo URL (optional)" value={devForm.repoUrl} onChange={e => setDevForm({...devForm, repoUrl: e.target.value})} style={{ flex: 1 }} />
                </div>

                <label>Default Terminal Text Color (optional)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <input type="color" value={devForm.terminalColor || '#39ff6e'} onChange={e => setDevForm({...devForm, terminalColor: e.target.value})} style={{ width: '50px', height: '40px', padding: '0.2rem', cursor: 'pointer' }} />
                  <input type="text" placeholder="#39ff6e (leave empty to inherit)" value={devForm.terminalColor} onChange={e => setDevForm({...devForm, terminalColor: e.target.value})} style={{ flex: 1, fontFamily: 'monospace' }} />
                  {devForm.terminalColor && (
                    <button type="button" onClick={() => setDevForm({...devForm, terminalColor: ''})} style={{ padding: '0.5rem 0.8rem', fontSize: '0.75rem' }}>Clear</button>
                  )}
                </div>

                <label>App Screenshot / Image (Max 15MB)</label>
                <input type="file" accept="image/*" onChange={e => handleFileChange(e, setDevForm)} />
                <input type="text" placeholder="Or paste screenshot image URL directly" value={devForm.image} onChange={e => setDevForm({...devForm, image: e.target.value})} />
                {devForm.image && devForm.image !== 'Uploading...' && (
                  <img src={devForm.image} alt="preview" style={{ width: '220px', maxHeight: '160px', objectFit: 'cover', display: 'block', marginTop: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)' }} />
                )}

                <button type="submit" style={{ marginTop: '2rem', padding: '1rem', background: 'var(--text-color)', color: 'var(--bg-color)' }}>
                  {devForm._id ? 'Save Dev Project' : 'Add Dev Project'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GAME MODAL */}
      <AnimatePresence>
        {isGameModalOpen && (
          <motion.div 
            className="modal-overlay"
            onClick={(e) => { if (e.target === e.currentTarget) setIsGameModalOpen(false); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div 
              className="modal-content"
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
            >
              <button className="modal-close" onClick={() => setIsGameModalOpen(false)}>&times;</button>
              <h2 style={{ marginBottom: '2rem' }}>{gameForm._id ? 'Edit Game' : 'Add Game'}</h2>
              <form onSubmit={saveGame} className="admin-form" style={{ border: 'none', padding: 0 }}>
                <input type="text" placeholder="Game Title (e.g. JAM-DOG)" value={gameForm.title} onChange={e => setGameForm({...gameForm, title: e.target.value})} required />

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <input type="text" placeholder="Genre (EN)" value={gameForm.genreEn} onChange={e => setGameForm({...gameForm, genreEn: e.target.value})} style={{ flex: 1 }} />
                  <input type="text" placeholder="Genre (ES)" value={gameForm.genreEs} onChange={e => setGameForm({...gameForm, genreEs: e.target.value})} style={{ flex: 1 }} />
                </div>

                <textarea placeholder="Description (EN)" value={gameForm.descriptionEn} onChange={e => setGameForm({...gameForm, descriptionEn: e.target.value})} required rows="4" />
                <textarea placeholder="Description (ES, optional)" value={gameForm.descriptionEs} onChange={e => setGameForm({...gameForm, descriptionEs: e.target.value})} rows="4" />

                <label>iMac Preview Video (YouTube URL / ID or Direct Video URL)</label>
                <input type="text" placeholder="YouTube URL/ID or MP4 URL" value={gameForm.previewVideoUrl} onChange={e => setGameForm({...gameForm, previewVideoUrl: e.target.value})} />
                <label>Or Upload Preview Video File (Max 150MB)</label>
                <input type="file" accept="video/*" onChange={e => handleVideoChange(e, setGameForm, 'previewVideoUrl')} />

                <label>Playable Embed URL (Desktop Modal iframe — e.g. Unity Play frame / itch.io embed)</label>
                <input type="url" placeholder="https://play.unity.com/api/v1/games/game/.../build/latest/frame" value={gameForm.playEmbedUrl} onChange={e => setGameForm({...gameForm, playEmbedUrl: e.target.value})} />

                <label>External / Mobile Play URL (optional)</label>
                <input type="url" placeholder="https://play.unity.com/en/games/..." value={gameForm.externalUrl} onChange={e => setGameForm({...gameForm, externalUrl: e.target.value})} />

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <input type="text" placeholder="Mobile Button Label (EN, optional)" value={gameForm.externalLabelEn} onChange={e => setGameForm({...gameForm, externalLabelEn: e.target.value})} style={{ flex: 1 }} />
                  <input type="text" placeholder="Mobile Button Label (ES, optional)" value={gameForm.externalLabelEs} onChange={e => setGameForm({...gameForm, externalLabelEs: e.target.value})} style={{ flex: 1 }} />
                </div>

                <button type="submit" style={{ marginTop: '2rem', padding: '1rem', background: 'var(--text-color)', color: 'var(--bg-color)' }}>
                  {gameForm._id ? 'Save Game' : 'Add Game'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AdminDashboard;

