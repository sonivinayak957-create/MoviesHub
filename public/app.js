const state = {
  movies: [],
  currentIndex: 0,
  members: JSON.parse(localStorage.getItem('movieshub-members') || '["You"]'),
  activeMember: localStorage.getItem('movieshub-active-member') || 'You',
  prefs: JSON.parse(localStorage.getItem('movieshub-prefs') || '{}')
};

const elements = {
  movieDeck: document.getElementById('movieDeck'),
  watchlist: document.getElementById('watchlist'),
  matches: document.getElementById('matches'),
  sourceLabel: document.getElementById('sourceLabel'),
  memberInput: document.getElementById('memberName'),
  activeMemberSelect: document.getElementById('activeMember'),
  addMemberBtn: document.getElementById('addMemberBtn'),
  skipBtn: document.getElementById('skipBtn'),
  saveBtn: document.getElementById('saveBtn')
};

function persist() {
  localStorage.setItem('movieshub-members', JSON.stringify(state.members));
  localStorage.setItem('movieshub-active-member', state.activeMember);
  localStorage.setItem('movieshub-prefs', JSON.stringify(state.prefs));
}

function getMemberLikes(member) {
  return Object.entries(state.prefs)
    .filter(([, entry]) => entry[member] === 'like')
    .map(([id]) => Number(id));
}

function buildCard(movie) {
  const card = document.createElement('article');
  card.className = 'movie-card';
  card.innerHTML = `
    <img src="${movie.poster}" alt="${movie.title}" />
    <div class="movie-content">
      <h2>${movie.title}</h2>
      <div class="badges">
        <span class="badge rating">⭐ IMDb ${movie.imdbRating}</span>
        <span class="badge">📅 ${movie.releaseDate || 'Unknown'}</span>
        <span class="badge">📺 ${movie.providers.join(', ')}</span>
      </div>
      <p>${movie.overview || 'No description available.'}</p>
      <a href="${movie.watchLink}" target="_blank" rel="noopener noreferrer">▶ Watch now</a>
    </div>
  `;

  let startX = 0;
  card.addEventListener('touchstart', (event) => {
    startX = event.touches[0].clientX;
  });

  card.addEventListener('touchend', (event) => {
    const delta = event.changedTouches[0].clientX - startX;
    if (delta > 60) {
      swipe('like');
    } else if (delta < -60) {
      swipe('dislike');
    }
  });

  return card;
}

function renderDeck() {
  elements.movieDeck.innerHTML = '';
  const movie = state.movies[state.currentIndex];

  if (!movie) {
    elements.movieDeck.innerHTML = '<p>🎉 You reached the end. Refresh to load more movies.</p>';
    return;
  }

  elements.movieDeck.appendChild(buildCard(movie));
}

function renderWatchlist() {
  const likes = getMemberLikes(state.activeMember);
  const likedMovies = state.movies.filter((movie) => likes.includes(movie.id));
  elements.watchlist.innerHTML = likedMovies.length
    ? likedMovies
        .map((movie) => `<li><strong>${movie.title}</strong> · ${movie.imdbRating} ⭐ <br /><a href="${movie.watchLink}" target="_blank" rel="noopener noreferrer">Watch link</a></li>`)
        .join('')
    : '<li>No saved movies yet for this member.</li>';
}

function renderMatches() {
  if (state.members.length < 2) {
    elements.matches.innerHTML = '<li>Add at least 2 members to see common picks.</li>';
    return;
  }

  const allLikeSets = state.members.map((member) => new Set(getMemberLikes(member)));
  const commonIds = [...allLikeSets[0]].filter((id) => allLikeSets.every((set) => set.has(id)));
  const commonMovies = state.movies.filter((movie) => commonIds.includes(movie.id));

  elements.matches.innerHTML = commonMovies.length
    ? commonMovies
        .map((movie) => `<li><strong>${movie.title}</strong> · Available on ${movie.providers.join(', ')}</li>`)
        .join('')
    : '<li>No common interests yet. Keep swiping!</li>';
}

function renderMembers() {
  elements.activeMemberSelect.innerHTML = state.members
    .map((member) => `<option value="${member}" ${member === state.activeMember ? 'selected' : ''}>${member}</option>`)
    .join('');
}

function swipe(action) {
  const movie = state.movies[state.currentIndex];
  if (!movie) return;

  state.prefs[movie.id] = state.prefs[movie.id] || {};
  state.prefs[movie.id][state.activeMember] = action === 'like' ? 'like' : 'dislike';

  state.currentIndex += 1;
  persist();
  renderDeck();
  renderWatchlist();
  renderMatches();
}

async function loadMovies() {
  const response = await fetch('/api/movies');
  const data = await response.json();
  state.movies = data.movies;
  elements.sourceLabel.textContent =
    data.source === 'tmdb'
      ? 'Live movie feed: TMDB latest library'
      : 'Fallback movie feed: add TMDB_API_KEY for live latest movies';
  renderDeck();
  renderWatchlist();
  renderMatches();
}

elements.addMemberBtn.addEventListener('click', () => {
  const member = elements.memberInput.value.trim();
  if (!member || state.members.includes(member)) return;
  state.members.push(member);
  state.activeMember = member;
  elements.memberInput.value = '';
  persist();
  renderMembers();
  renderWatchlist();
  renderMatches();
});

elements.activeMemberSelect.addEventListener('change', (event) => {
  state.activeMember = event.target.value;
  persist();
  renderWatchlist();
});

elements.skipBtn.addEventListener('click', () => swipe('dislike'));
elements.saveBtn.addEventListener('click', () => swipe('like'));

renderMembers();
loadMovies();
