import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Form, Button } from 'react-bootstrap';
import axios from 'axios';

function MovieListPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // State
  const [movies, setMovies] = useState([]);
  const [allGenres, setAllGenres] = useState([]);
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Read status from search params
  const statusParam = searchParams.get('status');

  // Fetch unique genres from all movies
  useEffect(() => {
    axios.get('http://localhost:9999/movies')
      .then(res => {
        const uniqueGenres = new Set();
        res.data.forEach(movie => {
          if (movie.genre && Array.isArray(movie.genre)) {
            movie.genre.forEach(g => uniqueGenres.add(g));
          }
        });
        setAllGenres(Array.from(uniqueGenres).sort());
      })
      .catch(err => console.error("Error fetching all genres:", err));
  }, []);

  // Fetch movies based on status param
  useEffect(() => {
    setIsLoading(true);
    let apiStatus = null;
    if (statusParam) {
      const lower = statusParam.toLowerCase();
      if (lower === 'now-showing') {
        apiStatus = 'NOW_SHOWING';
      } else if (lower === 'stopped') {
        apiStatus = 'STOPPED';
      } else {
        apiStatus = statusParam.toUpperCase().replace('-', '_');
      }
    }

    const url = apiStatus 
      ? `http://localhost:9999/movies?status=${apiStatus}` 
      : 'http://localhost:9999/movies';

    axios.get(url)
      .then(res => {
        setMovies(res.data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Error fetching movies:", err);
        setIsLoading(false);
      });
  }, [statusParam]);

  // Handle genre filter toggle
  const handleGenreChange = (genre) => {
    if (selectedGenres.includes(genre)) {
      setSelectedGenres(selectedGenres.filter(g => g !== genre));
    } else {
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  // Perform filtering in memory
  const filteredMovies = movies.filter(movie => {
    // 1. Search term match (starts with, case-insensitive, trimmed)
    const normalizedTitle = (movie.title || '').trim().toLowerCase();
    const normalizedSearch = searchQuery.trim().toLowerCase();
    const matchesSearch = normalizedTitle.startsWith(normalizedSearch);

    // 2. Genre match (contains at least one selected genre, or all if none selected)
    const matchesGenre = selectedGenres.length === 0 || 
      selectedGenres.some(g => movie.genre && movie.genre.includes(g));

    return matchesSearch && matchesGenre;
  });

  return (
    <Container className="py-5" style={{ maxWidth: '1200px' }}>
      <Row>
        {/* Left Sidebar - Genres */}
        <Col md={3} className="pe-md-4">
          <h2 className="fw-bold mb-4" style={{ fontSize: '2rem' }}>Genres</h2>
          <Form className="mb-4">
            {allGenres.map(genre => (
              <Form.Check 
                key={genre}
                type="checkbox"
                id={`genre-${genre}`}
                label={genre}
                checked={selectedGenres.includes(genre)}
                onChange={() => handleGenreChange(genre)}
                className="mb-2"
                style={{ fontSize: '1.1rem', cursor: 'pointer' }}
              />
            ))}
          </Form>
        </Col>

        {/* Right Content - Search and Movies */}
        <Col md={9}>
          {/* Search Input */}
          <div className="mb-4">
            <Form.Control
              type="text"
              placeholder="Search by title (starts with) ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="py-2 px-3"
              style={{ fontSize: '1.1rem', borderRadius: '4px' }}
            />
          </div>

          {/* Movie Grid */}
          {isLoading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : filteredMovies.length === 0 ? (
            <div className="py-5 text-center text-muted">
              <h4>No movies found</h4>
            </div>
          ) : (
            <Row className="g-4">
              {filteredMovies.map(movie => (
                <Col key={movie.id} lg={4} md={6} sm={12}>
                  <div className="movie-card">
                    {/* The film reel image */}
                    <img 
                      src="/film_reel.png" 
                      alt="Film Reel Placeholder"
                    />
                    <div className="movie-card-body">
                      <div className="movie-card-title">{movie.title}</div>
                      <div className="movie-card-text">
                        Genre: {movie.genre ? movie.genre.join('; ') : ''}
                      </div>
                      <div className="movie-card-duration">
                        Duration: {movie.duration} minutes
                      </div>
                      <Button 
                        variant="primary"
                        className="w-100 py-2 fw-semibold"
                        style={{ backgroundColor: '#0d6efd', borderColor: '#0d6efd', borderRadius: '4px' }}
                        onClick={() => navigate(`/tickets/create?movie_id=${movie.id}`)}
                      >
                        Create Ticket
                      </Button>
                    </div>
                  </div>
                </Col>
              ))}
            </Row>
          )}
        </Col>
      </Row>
    </Container>
  );
}

export default MovieListPage;
