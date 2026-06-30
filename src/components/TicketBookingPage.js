import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Container, Form, Button, Alert } from 'react-bootstrap';
import axios from 'axios';

function TicketBookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const movieId = searchParams.get('movie_id');

  // State
  const [showtimes, setShowtimes] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // User Selections
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedShowtimeId, setSelectedShowtimeId] = useState('');
  const [selectedSeats, setSelectedSeats] = useState([]);
  
  // Submit state
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch initial data
  useEffect(() => {
    if (!movieId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    Promise.all([
      axios.get(`http://localhost:9999/showtimes?movieId=${movieId}`),
      axios.get('http://localhost:9999/rooms'),
      axios.get('http://localhost:9999/tickets'),
      axios.get('http://localhost:9999/users')
    ])
    .then(([showtimesRes, roomsRes, ticketsRes, usersRes]) => {
      setShowtimes(showtimesRes.data);
      setRooms(roomsRes.data);
      setTickets(ticketsRes.data);
      setUsers(usersRes.data);
      setIsLoading(false);
    })
    .catch(err => {
      console.error("Error fetching booking data:", err);
      setIsLoading(false);
    });
  }, [movieId]);

  // Sort showtimes in ascending chronological order
  const sortedShowtimes = [...showtimes].sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  // Custom deterministic price formatter with dots as thousand separators (e.g. 100.000)
  const formatPrice = (price) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  // Format date and time
  const formatShowtimeLabel = (st) => {
    const date = new Date(st.startTime);
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    const hh = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');

    const room = rooms.find(r => r.id === st.roomId);
    const roomName = room ? room.roomName : 'Unknown Room';
    const basePrice = formatPrice(st.price);

    return `${dd}/${mm}/${yyyy} - ${hh}:${min} | ${roomName} | ${basePrice} VND`;
  };

  // Find active showtime object
  const activeShowtime = showtimes.find(s => s.id === selectedShowtimeId);
  const activeRoom = activeShowtime ? rooms.find(r => r.id === activeShowtime.roomId) : null;

  // Booked or paid seats list for current showtime
  const bookedSeatIds = tickets
    .filter(t => t.showTimeId === selectedShowtimeId && (t.status === 'booked' || t.status === 'paid'))
    .map(t => t.seatId);

  // Toggle seat selection
  const handleSeatClick = (seatId) => {
    if (selectedSeats.includes(seatId)) {
      setSelectedSeats(selectedSeats.filter(id => id !== seatId));
    } else {
      setSelectedSeats([...selectedSeats, seatId]);
    }
  };

  // Calculate prices
  const getSeatPrice = (seat) => {
    if (!activeShowtime) return 0;
    return seat.type === 'VIP' ? activeShowtime.price * 1.2 : activeShowtime.price;
  };

  const calculateTotal = () => {
    if (!activeRoom || !activeShowtime) return 0;
    return selectedSeats.reduce((sum, seatId) => {
      const seat = activeRoom.seats.find(s => s.id === seatId);
      return sum + (seat ? getSeatPrice(seat) : 0);
    }, 0);
  };

  // Handle booking form submission
  const handleSubmit = (e) => {
    e.preventDefault();

    // Validations
    if (!selectedUserId) {
      alert("Please select a user.");
      return;
    }
    if (!selectedShowtimeId) {
      alert("Please select a showtime.");
      return;
    }
    if (selectedSeats.length === 0) {
      alert("Please select at least one seat.");
      return;
    }

    setIsSubmitting(true);

    // Build the array of POST requests
    const bookingRequests = selectedSeats.map(seatId => {
      const seat = activeRoom.seats.find(s => s.id === seatId);
      const seatPrice = getSeatPrice(seat);

      const ticketPayload = {
        showTimeId: selectedShowtimeId,
        seatId: seatId,
        userId: selectedUserId,
        price: seatPrice,
        status: "booked",
        bookedAt: new Date().toISOString(),
        paymentMethod: "cash"
      };

      return axios.post('http://localhost:9999/tickets', ticketPayload);
    });

    Promise.all(bookingRequests)
      .then(() => {
        alert("Booking created successfully!");
        setSelectedSeats([]);
        // Refresh ticket data to reflect new bookings immediately on UI
        return axios.get('http://localhost:9999/tickets');
      })
      .then(res => {
        setTickets(res.data);
      })
      .catch(err => {
        console.error("Booking failed:", err);
        alert("Booking failed. Please try again.");
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  };

  return (
    <Container className="py-4" style={{ maxWidth: '900px' }}>
      <h1 className="fw-bold mb-4" style={{ fontSize: '2.5rem' }}>Create Ticket</h1>

      {isLoading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : !movieId ? (
        <Alert variant="danger">
          No movie ID specified in the URL. Please return to the Movie List Page to select a movie.
        </Alert>
      ) : (
        <Form onSubmit={handleSubmit}>
          {/* Select User Dropdown */}
          <div className="d-flex align-items-center mb-4">
            <label className="me-2 fw-semibold" style={{ minWidth: '100px', fontSize: '1.1rem' }}>
              Select User:
            </label>
            <Form.Select 
              value={selectedUserId} 
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-auto"
              style={{ minWidth: '220px' }}
            >
              <option value="">-- Select User --</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Form.Select>
          </div>

          {/* Select Showtime Radio Group */}
          <div className="mb-4">
            <h3 className="fw-bold mb-3" style={{ fontSize: '1.5rem' }}>Select Showtime</h3>
            {sortedShowtimes.length === 0 ? (
              <p className="text-danger">No showtimes found for this movie.</p>
            ) : (
              <div>
                {sortedShowtimes.map(st => {
                  const label = formatShowtimeLabel(st);
                  const isSelected = selectedShowtimeId === st.id;
                  return (
                    <div 
                      key={st.id} 
                      className={`showtime-option ${isSelected ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedShowtimeId(st.id);
                        setSelectedSeats([]); // Reset seats on showtime change
                      }}
                    >
                      <Form.Check 
                        type="radio"
                        id={`st-${st.id}`}
                        name="showtime"
                        checked={isSelected}
                        onChange={() => {}} // Controlled by container click
                        className="pe-none"
                      />
                      <label htmlFor={`st-${st.id}`} className="ms-2 fw-medium mb-0" style={{ cursor: 'pointer' }}>
                        {label}
                      </label>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Select Seats Map */}
          {selectedShowtimeId && activeRoom && (
            <div className="mb-4">
              {/* Heading with Inline Legend */}
              <div className="d-flex align-items-center flex-wrap gap-3 mb-3">
                <h3 className="fw-bold mb-0" style={{ fontSize: '1.5rem' }}>Select Seats</h3>
                <div className="legend-container">
                  <div className="legend-item">
                    <span className="legend-box seat-vip"></span>
                    <span>VIP</span>
                  </div>
                  <div className="legend-item">
                    <span className="legend-box seat-normal"></span>
                    <span>Normal</span>
                  </div>
                  <div className="legend-item">
                    <span className="legend-box seat-selected"></span>
                    <span>Selected</span>
                  </div>
                  <div className="legend-item">
                    <span className="legend-box seat-booked"></span>
                    <span>Booked</span>
                  </div>
                </div>
              </div>

              {/* Seats flex container */}
              <div className="seat-container">
                {activeRoom.seats.map(seat => {
                  const isBooked = bookedSeatIds.includes(seat.id);
                  const isSelected = selectedSeats.includes(seat.id);
                  
                  let btnClass = 'seat-button';
                  if (isBooked) {
                    btnClass += ' seat-booked';
                  } else if (isSelected) {
                    btnClass += ' seat-selected';
                  } else if (seat.type === 'VIP') {
                    btnClass += ' seat-vip';
                  } else {
                    btnClass += ' seat-normal';
                  }

                  return (
                    <button
                      key={seat.id}
                      type="button"
                      className={btnClass}
                      disabled={isBooked}
                      onClick={() => handleSeatClick(seat.id)}
                    >
                      {seat.id}
                    </button>
                  );
                })}
              </div>

              {/* Total Calculation */}
              <div className="fw-bold mb-4" style={{ fontSize: '1.25rem' }}>
                Total: {formatPrice(calculateTotal())} VND
              </div>
            </div>
          )}

          {/* Booking submission */}
          <div>
            <Button 
              type="submit" 
              variant="danger" 
              className="px-4 py-2 fw-semibold"
              disabled={isSubmitting}
              style={{ backgroundColor: '#dc3545', borderColor: '#dc3545', borderRadius: '4px' }}
            >
              {isSubmitting ? 'Creating...' : 'Create Ticket'}
            </Button>
          </div>
        </Form>
      )}
    </Container>
  );
}

export default TicketBookingPage;
