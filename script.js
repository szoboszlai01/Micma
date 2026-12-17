const SONGS = [
  {
    id: 'th-1',
    title: 'ขอให้เหมือนเดิม (Acoustic Vibe)',
    artist: 'สุนทราภรณ์ / สไตล์คลาสสิก',
    lang: 'thai',
    isHit: true,
    tempo: 105,
    notes: [261.63, 293.66, 329.63, 392.00, 329.63, 293.66, 261.63, 392.00],
    lyrics: [
      { time: 0, text: '♪ เตรียมตัวร้อง... ดนตรีขึ้น ♪' },
      { time: 3, text: 'ก่อนจากกัน ขอสัญญา' },
      { time: 7, text: 'ฝากวาจา ว่ารักมั่น' },
      { time: 11, text: 'แม้ห่างไกล ไม่แปรผัน' },
      { time: 15, text: 'ใจผูกพัน เหมือนเดิมทุกวัน' },
      { time: 19, text: 'รอวันกลับ มาพบกันใหม่' },
      { time: 23, text: '♪ จบเพลง ขอบคุณที่ร่วมร้อง ♪' }
    ],
    duration: 26
  },
  {
    id: 'th-2',
    title: 'ดาวเคียงเดือน',
    artist: 'ศิลปินร่วมสมัย',
    lang: 'thai',
    isHit: true,
    tempo: 112,
    notes: [329.63, 349.23, 392.00, 440.00, 392.00, 349.23, 329.63, 293.66],
    lyrics: [
      { time: 0, text: '♪ ดนตรีเริ่มบรรเลง... ♪' },
      { time: 3, text: 'มองบนฟ้า คืนนี้มีดาว' },
      { time: 7, text: 'ส่องสกาว เคียงข้างดวงจันทร์' },
      { time: 11, text: 'เหมือนตัวฉัน ที่มีเธออยู่' },
      { time: 15, text: 'คอยดูแล ไม่เคยห่างหาย' },
      { time: 19, text: 'ขอบคุณฟ้า ที่ส่งเธอมา' },
      { time: 23, text: '♪ จบเพลง ♪' }
    ],
    duration: 26
  },
  {
    id: 'th-3',
    title: 'จังหวะหัวใจ (สนุกสนาน)',
    artist: 'ป๊อปไทยชวนเต้น',
    lang: 'thai',
    isHit: false,
    tempo: 126,
    notes: [392.00, 440.00, 493.88, 523.25, 493.88, 440.00, 392.00, 523.25],
    lyrics: [
      { time: 0, text: '♪ ขยับตามจังหวะ... 1 2 3 4 ♪' },
      { time: 3, text: 'แค่ได้เจอ รอยยิ้มของเธอ' },
      { time: 6.5, text: 'ใจก็เผลอ เต้นแรงขึ้นมา' },
      { time: 10, text: 'อยากจะบอก ให้เธอได้รู้' },
      { time: 13.5, text: 'ว่าฉันชอบเธอ มากมายเหลือเกิน' },
      { time: 17, text: 'มาร้องเพลง ไปด้วยกันนะ' },
      { time: 21, text: '♪ จบเพลง เยี่ยมมาก! ♪' }
    ],
    duration: 24
  },
  {
    id: 'en-1',
    title: 'Fly Me To The Moon (Easy Lounge)',
    artist: 'Classic Jazz Standard',
    lang: 'inter',
    isHit: true,
    tempo: 115,
    notes: [523.25, 493.88, 440.00, 392.00, 349.23, 392.00, 440.00, 523.25],
    lyrics: [
      { time: 0, text: '♪ Intro Music... Get Ready ♪' },
      { time: 3, text: 'Fly me to the moon' },
      { time: 7, text: 'Let me play among the stars' },
      { time: 11, text: 'Let me see what spring is like' },
      { time: 15, text: 'On a-Jupiter and Mars' },
      { time: 19, text: 'In other words, hold my hand' },
      { time: 23, text: '♪ End of Song - Bravo! ♪' }
    ],
    duration: 26
  },
  {
    id: 'en-2',
    title: 'Count On Me (Friendship)',
    artist: 'Acoustic Pop',
    lang: 'inter',
    isHit: true,
    tempo: 110,
    notes: [329.63, 392.00, 440.00, 392.00, 329.63, 293.66, 261.63, 293.66],
    lyrics: [
      { time: 0, text: '♪ Acoustic Guitar Intro... ♪' },
      { time: 3, text: 'If you ever find yourself stuck in the middle of the sea' },
      { time: 7.5, text: 'I will sail the world to find you' },
      { time: 11.5, text: 'You can count on me like one, two, three' },
      { time: 16, text: 'I will be there, and I know when I need it' },
      { time: 20, text: 'I can count on you like four, three, two' },
      { time: 24, text: '♪ Thank you for singing! ♪' }
    ],
    duration: 27
  },
  {
    id: 'en-3',
    title: 'Take Me Home, Country Roads',
    artist: 'Country Classic',
    lang: 'inter',
    isHit: false,
    tempo: 108,
    notes: [293.66, 329.63, 369.99, 440.00, 369.99, 329.63, 293.66, 440.00],
    lyrics: [
      { time: 0, text: '♪ Country Guitar Intro... ♪' },
      { time: 3, text: 'Country roads, take me home' },
      { time: 7, text: 'To the place I belong' },
      { time: 11, text: 'West Virginia, mountain mama' },
      { time: 15, text: 'Take me home, country roads' },
      { time: 19, text: 'All my memories gather round her' },
      { time: 23, text: '♪ End of Song ♪' }
    ],
    duration: 26
  }
];

let currentSong = SONGS[0];
let queue = [];
let isPlaying = false;
let currentTime = 0;
let timerInterval = null;
let audioInterval = null;
let noteIndex = 0;
let pitchShift = 0;
let guideMelodyEnabled = true;
let currentFilter = 'all';
let searchQuery = '';
let audioCtx = null;

const songGrid = document.getElementById('songGrid');
const songLangTag = document.getElementById('songLangTag');
const currentSongTitle = document.getElementById('currentSongTitle');
const currentSongArtist = document.getElementById('currentSongArtist');
const lyricsPlaceholder = document.getElementById('lyricsPlaceholder');
const lyricsActiveView = document.getElementById('lyricsActiveView');
const lyricPrev = document.getElementById('lyricPrev');
const lyricCurrent = document.getElementById('lyricCurrent');
const lyricNext = document.getElementById('lyricNext');
const lyricHighlightBar = document.getElementById('lyricHighlightBar');
const progressFill = document.getElementById('progressFill');
const currentTimeText = document.getElementById('currentTimeText');
const totalTimeText = document.getElementById('totalTimeText');
const visualizer = document.getElementById('visualizer');
const playPauseBtn = document.getElementById('playPauseBtn');
const restartBtn = document.getElementById('restartBtn');
const nextSongBtn = document.getElementById('nextSongBtn');
const keyDownBtn = document.getElementById('keyDownBtn');
const keyUpBtn = document.getElementById('keyUpBtn');
const keyValue = document.getElementById('keyValue');
const melodyToggleBtn = document.getElementById('melodyToggleBtn');
const melodyStatus = document.getElementById('melodyStatus');
const searchInput = document.getElementById('searchInput');
const filterTabs = document.getElementById('filterTabs');
const fontSizeToggle = document.getElementById('fontSizeToggle');
const fontSizeLabel = document.getElementById('fontSizeLabel');
const queueDrawerBtn = document.getElementById('queueDrawerBtn');
const queueDrawer = document.getElementById('queueDrawer');
const closeDrawerBtn = document.getElementById('closeDrawerBtn');
const queueList = document.getElementById('queueList');
const queueBadge = document.getElementById('queueBadge');
const clearQueueBtn = document.getElementById('clearQueueBtn');
const scoreModal = document.getElementById('scoreModal');
const finishedSongName = document.getElementById('finishedSongName');
const finalScore = document.getElementById('finalScore');
const scoreComment = document.getElementById('scoreComment');
const modalSingAgainBtn = document.getElementById('modalSingAgainBtn');
const modalNextBtn = document.getElementById('modalNextBtn');
const progressBar = document.getElementById('progressBar');

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playGuideNote(freq) {
  if (!guideMelodyEnabled || !audioCtx) return;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  const shiftedFreq = freq * Math.pow(2, pitchShift / 12);
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(shiftedFreq, audioCtx.currentTime);

  gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + 0.45);
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function selectSong(song, autoPlay = true) {
  stopPlayback();
  currentSong = song;
  currentTime = 0;
  noteIndex = 0;

  songLangTag.textContent = song.lang === 'thai' ? 'เพลงไทย' : 'เพลงสากล';
  songLangTag.className = `tag ${song.lang === 'thai' ? 'tag-thai' : 'tag-inter'}`;
  currentSongTitle.textContent = song.title;
  currentSongArtist.textContent = song.artist;
  totalTimeText.textContent = formatTime(song.duration);
  currentTimeText.textContent = '0:00';
  progressFill.style.width = '0%';

  renderSongList();
  updateLyricsDisplay();

  if (autoPlay) {
    startPlayback();
  }
}

function startPlayback() {
  initAudio();
  isPlaying = true;
  lyricsPlaceholder.classList.add('hidden');
  lyricsActiveView.classList.remove('hidden');
  visualizer.classList.add('playing');
  playPauseBtn.innerHTML = '⏸️ พักชั่วคราว';

  timerInterval = setInterval(() => {
    currentTime += 0.1;
    if (currentTime >= currentSong.duration) {
      finishSong();
      return;
    }
    updateLyricsDisplay();
  }, 100);

  const beatMs = (60 / currentSong.tempo) * 1000;
  audioInterval = setInterval(() => {
    const note = currentSong.notes[noteIndex % currentSong.notes.length];
    playGuideNote(note);
    noteIndex++;
  }, beatMs);
}

function stopPlayback() {
  isPlaying = false;
  clearInterval(timerInterval);
  clearInterval(audioInterval);
  visualizer.classList.remove('playing');
  playPauseBtn.innerHTML = '▶️ เริ่มร้องเพลง';
}

function updateLyricsDisplay() {
  const pct = Math.min(100, (currentTime / currentSong.duration) * 100);
  progressFill.style.width = `${pct}%`;
  currentTimeText.textContent = formatTime(currentTime);

  const lyrics = currentSong.lyrics;
  let activeIdx = 0;
  for (let i = 0; i < lyrics.length; i++) {
    if (currentTime >= lyrics[i].time) {
      activeIdx = i;
    } else {
      break;
    }
  }

  lyricPrev.textContent = activeIdx > 0 ? lyrics[activeIdx - 1].text : ' ';
  lyricCurrent.textContent = lyrics[activeIdx].text;
  lyricNext.textContent = activeIdx < lyrics.length - 1 ? lyrics[activeIdx + 1].text : '♪ เตรียมจบเพลง ♪';

  const lineStart = lyrics[activeIdx].time;
  const lineEnd = activeIdx < lyrics.length - 1 ? lyrics[activeIdx + 1].time : currentSong.duration;
  const lineProgress = Math.min(100, Math.max(0, ((currentTime - lineStart) / (lineEnd - lineStart)) * 100));
  lyricHighlightBar.style.width = `${lineProgress}%`;
}

function finishSong() {
  stopPlayback();
  const randomScore = Math.floor(Math.random() * 11) + 89;
  finishedSongName.textContent = `${currentSong.title} - ${currentSong.artist}`;
  finalScore.textContent = randomScore;
  scoreComment.textContent = randomScore >= 95
    ? 'สุดยอด! เสียงร้องและจังหวะระดับมืออาชีพเลยครับ!'
    : 'ยอดเยี่ยมมาก! ร้องได้ไพเราะและเข้าถึงอารมณ์สุดๆ';
  scoreModal.classList.remove('hidden');
}

function playNextSong() {
  if (queue.length > 0) {
    const next = queue.shift();
    updateQueueUI();
    selectSong(next, true);
  } else {
    const idx = SONGS.findIndex(s => s.id === currentSong.id);
    const nextSong = SONGS[(idx + 1) % SONGS.length];
    selectSong(nextSong, true);
  }
}

function renderSongList() {
  const filtered = SONGS.filter(song => {
    const matchFilter =
      currentFilter === 'all' ||
      (currentFilter === 'thai' && song.lang === 'thai') ||
      (currentFilter === 'inter' && song.lang === 'inter') ||
      (currentFilter === 'hit' && song.isHit);

    const q = searchQuery.toLowerCase().trim();
    const matchSearch =
      song.title.toLowerCase().includes(q) ||
      song.artist.toLowerCase().includes(q);

    return matchFilter && matchSearch;
  });

  if (filtered.length === 0) {
    songGrid.innerHTML = `<p style="color: var(--text-secondary); grid-column: 1/-1; text-align:center; padding: 2rem;">ไม่พบเพลงที่ค้นหา ลองพิมพ์คำอื่นดูนะครับ</p>`;
    return;
  }

  songGrid.innerHTML = filtered.map(song => `
    <div class="song-card ${song.id === currentSong.id ? 'active-song' : ''}">
      <div>
        <div class="song-card-top">
          <span class="tag ${song.lang === 'thai' ? 'tag-thai' : 'tag-inter'}">
            ${song.lang === 'thai' ? 'เพลงไทย' : 'เพลงสากล'}
          </span>
          ${song.isHit ? '<span style="font-size:0.85rem; color:#fbbf24;">🔥 ฮิต</span>' : ''}
        </div>
        <h4 class="song-title">${song.title}</h4>
        <p class="song-artist">${song.artist}</p>
      </div>
      <div class="song-card-actions">
        <button class="btn-sing-now" onclick="handleSingNow('${song.id}')">🎤 ร้องเลย</button>
        <button class="btn-add-queue" onclick="handleAddQueue('${song.id}')">+ คิว</button>
      </div>
    </div>
  `).join('');
}

window.handleSingNow = function(id) {
  const song = SONGS.find(s => s.id === id);
  if (song) {
    selectSong(song, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

window.handleAddQueue = function(id) {
  const song = SONGS.find(s => s.id === id);
  if (song) {
    queue.push(song);
    updateQueueUI();
  }
};

window.removeFromQueue = function(index) {
  queue.splice(index, 1);
  updateQueueUI();
};

function updateQueueUI() {
  queueBadge.textContent = queue.length;
  if (queue.length === 0) {
    queueList.innerHTML = `<p class="empty-queue" style="color:var(--text-muted); text-align:center; margin-top:2rem;">ยังไม่มีเพลงในคิว กด "+ คิว" จากรายการเพลงได้เลย</p>`;
    return;
  }

  queueList.innerHTML = queue.map((item, idx) => `
    <div class="queue-item">
      <div>
        <strong>${idx + 1}. ${item.title}</strong>
        <div style="font-size:0.85rem; color:var(--text-secondary);">${item.artist}</div>
      </div>
      <button class="btn-remove-q" onclick="removeFromQueue(${idx})">ลบ</button>
    </div>
  `).join('');
}

playPauseBtn.addEventListener('click', () => {
  if (isPlaying) {
    stopPlayback();
  } else {
    startPlayback();
  }
});

restartBtn.addEventListener('click', () => {
  selectSong(currentSong, true);
});

nextSongBtn.addEventListener('click', () => {
  playNextSong();
});

keyDownBtn.addEventListener('click', () => {
  if (pitchShift > -2) {
    pitchShift--;
    keyValue.textContent = pitchShift > 0 ? `+${pitchShift}` : pitchShift;
  }
});

keyUpBtn.addEventListener('click', () => {
  if (pitchShift < 2) {
    pitchShift++;
    keyValue.textContent = pitchShift > 0 ? `+${pitchShift}` : pitchShift;
  }
});

melodyToggleBtn.addEventListener('click', () => {
  guideMelodyEnabled = !guideMelodyEnabled;
  melodyToggleBtn.classList.toggle('active', guideMelodyEnabled);
  melodyStatus.textContent = guideMelodyEnabled ? 'เปิด' : 'ปิด';
});

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderSongList();
});

filterTabs.addEventListener('click', (e) => {
  if (!e.target.classList.contains('tab-btn')) return;
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  e.target.classList.add('active');
  currentFilter = e.target.dataset.filter;
  renderSongList();
});

fontSizeToggle.addEventListener('click', () => {
  document.body.classList.toggle('large-text');
  const isLarge = document.body.classList.contains('large-text');
  fontSizeLabel.textContent = isLarge ? 'ใหญ่พิเศษ' : 'ปกติ';
});

queueDrawerBtn.addEventListener('click', () => {
  queueDrawer.classList.remove('hidden');
});

closeDrawerBtn.addEventListener('click', () => {
  queueDrawer.classList.add('hidden');
});

clearQueueBtn.addEventListener('click', () => {
  queue = [];
  updateQueueUI();
});

modalSingAgainBtn.addEventListener('click', () => {
  scoreModal.classList.add('hidden');
  selectSong(currentSong, true);
});

modalNextBtn.addEventListener('click', () => {
  scoreModal.classList.add('hidden');
  playNextSong();
});

progressBar.addEventListener('click', (e) => {
  const rect = progressBar.getBoundingClientRect();
  const clickRatio = (e.clientX - rect.left) / rect.width;
  currentTime = clickRatio * currentSong.duration;
  updateLyricsDisplay();
});

selectSong(SONGS[0], false);
renderSongList();