const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const TMDB_API_KEY = process.env.TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w780';

const fallbackMovies = [
  { id: 1, title: 'Dune: Part Two', overview: 'Paul Atreides unites with Chani and the Fremen while seeking revenge against those who destroyed his family.', poster: 'https://image.tmdb.org/t/p/w780/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg', imdbRating: '8.6', providers: ['Max', 'Prime Video'], watchLink: 'https://www.justwatch.com/us/movie/dune-part-two', releaseDate: '2024-03-01' },
  { id: 2, title: 'The Fall Guy', overview: 'A stuntman has to track down a missing movie star while balancing his own chaotic life.', poster: 'https://image.tmdb.org/t/p/w780/aBkqu7EddWK7qmY4grL4I6edx2h.jpg', imdbRating: '7.0', providers: ['Peacock', 'Apple TV'], watchLink: 'https://www.justwatch.com/us/movie/the-fall-guy', releaseDate: '2024-05-03' },
  { id: 3, title: 'Inside Out 2', overview: 'Riley enters her teen years and experiences a wave of new emotions.', poster: 'https://image.tmdb.org/t/p/w780/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg', imdbRating: '7.8', providers: ['Disney+'], watchLink: 'https://www.justwatch.com/us/movie/inside-out-2', releaseDate: '2024-06-14' },
  { id: 4, title: 'Kingdom of the Planet of the Apes', overview: 'Many years after Caesar’s reign, a young ape goes on a journey that will define the future for apes and humans.', poster: 'https://image.tmdb.org/t/p/w780/gKkl37BQuKTanygYQG1pyYgLVgf.jpg', imdbRating: '7.2', providers: ['Hulu', 'Disney+'], watchLink: 'https://www.justwatch.com/us/movie/kingdom-of-the-planet-of-the-apes', releaseDate: '2024-05-10' },
  { id: 5, title: 'Godzilla x Kong: The New Empire', overview: 'Godzilla and Kong face a colossal undiscovered threat hidden within our world.', poster: 'https://image.tmdb.org/t/p/w780/z1p34vh7dEOnLDmyCrlUVLuoDzd.jpg', imdbRating: '6.4', providers: ['Max'], watchLink: 'https://www.justwatch.com/us/movie/godzilla-x-kong-the-new-empire', releaseDate: '2024-03-29' },
  { id: 6, title: 'Furiosa: A Mad Max Saga', overview: 'As the world falls, young Furiosa is snatched from the Green Place and falls into the hands of a biker horde.', poster: 'https://image.tmdb.org/t/p/w780/iADOJ8Zymht2JPMoy3R7xceZprc.jpg', imdbRating: '7.5', providers: ['Max', 'Prime Video'], watchLink: 'https://www.justwatch.com/us/movie/furiosa-a-mad-max-saga', releaseDate: '2024-05-24' }
];

const providerMap = { 8: 'Netflix', 9: 'Prime Video', 15: 'Hulu', 337: 'Disney+', 384: 'HBO Max', 1899: 'Max', 350: 'Apple TV' };

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.html') return 'text/html';
  if (ext === '.css') return 'text/css';
  if (ext === '.js') return 'application/javascript';
  if (ext === '.json') return 'application/json';
  return 'text/plain';
}

async function fetchTmdb(pathname) {
  const response = await fetch(`${TMDB_BASE_URL}${pathname}`, {
    headers: {
      Authorization: `Bearer ${TMDB_API_KEY}`,
      'Content-Type': 'application/json;charset=utf-8'
    }
  });
  if (!response.ok) throw new Error(`TMDB request failed: ${response.status}`);
  return response.json();
}

async function buildMovieItem(movie) {
  const [details, providersRes] = await Promise.all([fetchTmdb(`/movie/${movie.id}`), fetchTmdb(`/movie/${movie.id}/watch/providers`)]);
  const usProviders = providersRes?.results?.US?.flatrate || [];
  const providers = usProviders.map((p) => providerMap[p.provider_id] || p.provider_name).slice(0, 3);
  return {
    id: movie.id,
    title: movie.title,
    overview: movie.overview,
    poster: movie.poster_path ? `${TMDB_IMAGE_BASE}${movie.poster_path}` : '',
    imdbRating: details.vote_average ? details.vote_average.toFixed(1) : 'N/A',
    providers: providers.length ? providers : ['Check provider'],
    watchLink: providersRes?.results?.US?.link || `https://www.themoviedb.org/movie/${movie.id}`,
    releaseDate: movie.release_date
  };
}

async function getMovies() {
  if (!TMDB_API_KEY) return { source: 'fallback', movies: fallbackMovies };
  try {
    const today = new Date().toISOString().slice(0, 10);
    const nowPlaying = await fetchTmdb(`/discover/movie?sort_by=release_date.desc&release_date.lte=${today}&vote_count.gte=150&page=1`);
    const selectedMovies = nowPlaying.results.slice(0, 18);
    const movies = await Promise.all(selectedMovies.map((movie) => buildMovieItem(movie)));
    return { source: 'tmdb', movies };
  } catch (error) {
    console.error('Failed to fetch TMDB movies:', error.message);
    return { source: 'fallback', movies: fallbackMovies, warning: 'Using fallback movies because TMDB fetch failed.' };
  }
}

const server = http.createServer(async (req, res) => {
  if (req.url === '/api/movies') {
    const data = await getMovies();
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(data));
    return;
  }

  const safePath = req.url === '/' ? '/index.html' : req.url;
  const filePath = path.join(__dirname, 'public', safePath);
  if (!filePath.startsWith(path.join(__dirname, 'public'))) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      fs.readFile(path.join(__dirname, 'public', 'index.html'), (indexErr, indexData) => {
        if (indexErr) {
          res.writeHead(500);
          res.end('Server Error');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(indexData);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType(filePath) });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`MoviesHub running on http://localhost:${PORT}`);
});
