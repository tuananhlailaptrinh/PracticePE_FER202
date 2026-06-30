import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MovieListPage from './components/MovieListPage';
import TicketBookingPage from './components/TicketBookingPage';
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/movies" element={<MovieListPage />} />
        <Route path="/tickets/create" element={<TicketBookingPage />} />
        <Route path="*" element={<Navigate to="/movies" replace />} />
      </Routes>
    </Router>
  );
}

export default App;