import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllTricks } from '../utils/trickService';
import { createTrickSession, createSession } from '../utils/sessionService';

function AddSession() {
  const navigate = useNavigate();
  const [tricks, setTricks] = useState([]);
  // selectedTricks is an object: { trickId: { rating: number, notes: string } }
  const [selectedTricks, setSelectedTricks] = useState({});
  const [loading, setLoading] = useState(true);
  const [duration, setDuration] = useState(0);

  const getDefaultTimeOfDay = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 15) return 'midday';
    if (hour >= 15 && hour < 18) return 'afternoon';
    return 'evening';
  };

  const getDefaultDate = () => {
    const date = new Date();
    return date.toISOString().split('T')[0]; // Format: YYYY-MM-DD
  };

  const [date, setDate] = useState(getDefaultDate());
  const [timeOfDay, setTimeOfDay] = useState(getDefaultTimeOfDay());

  useEffect(() => {
    fetchTricks();
  }, []);

  const fetchTricks = async () => {
    try {
      setLoading(true);
      const allTricks = await getAllTricks();
      setTricks(allTricks);
    } catch (err) {
      console.error('Error fetching tricks:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTrickToggle = (trickId) => {
    setSelectedTricks(prev => {
      if (prev[trickId]) {
        // Remove trick from selection
        const newState = { ...prev };
        delete newState[trickId];
        return newState;
      } else {
        // Add trick with default values
        return {
          ...prev,
          [trickId]: { rating: 0, notes: '' }
        };
      }
    });
  };

  const handleRatingChange = (trickId, rating) => {
    setSelectedTricks(prev => ({
      ...prev,
      [trickId]: {
        ...prev[trickId],
        rating: rating
      }
    }));
  };

  const handleNotesChange = (trickId, notes) => {
    setSelectedTricks(prev => ({
      ...prev,
      [trickId]: {
        ...prev[trickId],
        notes: notes
      }
    }));
  };

  const handleDurationChange = (delta) => {
    setDuration(prev => Math.max(0, prev + delta));
  };

  const handleSaveSession = async () => {
    try {
      // Save each selected trick to trick_session table
      const savePromises = Object.entries(selectedTricks).map(([trickId, trickData]) => {
        return createTrickSession({
          trick_id: trickId,
          rating: trickData.rating,
          notes: trickData.notes || null
        });
      });

      const trickSessions = await Promise.all(savePromises);
      
      // Extract the IDs from the returned trick_session entries
      const trickSessionIds = trickSessions.map(ts => ts.id);

      // Save to session table
      await createSession({
        date: date,
        time_of_day: timeOfDay,
        duration: duration,
        trick_session_ids: trickSessionIds
      });

      // Redirect to success page
      navigate('/success');
    } catch (err) {
      console.error('Error saving session:', err);
      // TODO: Add error message display
    }
  };

  const StarRating = ({ trickId, currentRating }) => {
    return (
      <div style={{ display: 'flex', gap: '5px', marginTop: '5px' }}>
        {[1, 2, 3, 4, 5].map(star => (
          <button
            key={star}
            type="button"
            onClick={() => handleRatingChange(trickId, star)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '20px',
              color: star <= currentRating ? '#ffc107' : '#ccc',
              padding: 0
            }}
          >
            ★
          </button>
        ))}
      </div>
    );
  };

  return (
    <div>
      <h1>Add Session</h1>
      {loading ? (
        <p>Loading tricks...</p>
      ) : tricks.length === 0 ? (
        <p>No tricks available. Please add tricks first.</p>
      ) : (
        <div>
          <div style={{ marginBottom: '30px', padding: '20px', border: '1px solid #ddd', borderRadius: '4px', backgroundColor: '#f9f9f9' }}>
            <div style={{ marginBottom: '15px' }}>
              <label htmlFor="timeOfDay" style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Time of Day:
              </label>
              <select
                id="timeOfDay"
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(e.target.value)}
                style={{
                  padding: '8px',
                  fontSize: '16px',
                  borderRadius: '4px',
                  border: '1px solid #ccc',
                  minWidth: '150px'
                }}
              >
                <option value="morning">Morning</option>
                <option value="midday">Midday</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
              </select>
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label htmlFor="date" style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                Date:
              </label>
              <input
                type="date"
                id="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{
                  padding: '8px',
                  fontSize: '16px',
                  borderRadius: '4px',
                  border: '1px solid #ccc'
                }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <label htmlFor="duration" style={{ fontWeight: 'bold' }}>
                Duration:
              </label>
              <button
                type="button"
                onClick={() => handleDurationChange(-5)}
                style={{
                  padding: '5px 15px',
                  fontSize: '18px',
                  cursor: 'pointer',
                  border: '1px solid #ccc',
                  borderRadius: '4px',
                  backgroundColor: '#fff'
                }}
              >
                −
              </button>
              <input
                type="number"
                id="duration"
                value={duration}
                onChange={(e) => setDuration(Math.max(0, parseInt(e.target.value) || 0))}
                min="0"
                style={{
                  width: '80px',
                  padding: '5px',
                  textAlign: 'center',
                  border: '1px solid #ccc',
                  borderRadius: '4px'
                }}
              />
              <button
                type="button"
                onClick={() => handleDurationChange(5)}
                style={{
                  padding: '5px 15px',
                  fontSize: '18px',
                  cursor: 'pointer',
                  border: '1px solid #ccc',
                  borderRadius: '4px',
                  backgroundColor: '#fff'
                }}
              >
                +
              </button>
            </div>
          </div>
          <h2>Select Tricks</h2>
          {tricks.map((trick) => {
            const isSelected = !!selectedTricks[trick.id];
            const trickData = selectedTricks[trick.id] || { rating: 0, notes: '' };
            
            return (
              <div key={trick.id} style={{ marginBottom: '20px', padding: '10px', border: '1px solid #eee', borderRadius: '4px' }}>
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleTrickToggle(trick.id)}
                    style={{ marginRight: '10px' }}
                  />
                  <span>
                    {trick.name}
                    {trick.description && (
                      <span style={{ color: '#666', marginLeft: '10px' }}>
                        - {trick.description}
                      </span>
                    )}
                  </span>
                </label>
                
                {isSelected && (
                  <div style={{ marginLeft: '30px', marginTop: '15px' }}>
                    <div style={{ marginBottom: '10px' }}>
                      <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                        Rating:
                      </label>
                      <StarRating trickId={trick.id} currentRating={trickData.rating} />
                    </div>
                    <div>
                      <label htmlFor={`notes-${trick.id}`} style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                        Notes (optional):
                      </label>
                      <textarea
                        id={`notes-${trick.id}`}
                        value={trickData.notes}
                        onChange={(e) => handleNotesChange(trick.id, e.target.value)}
                        placeholder="Add notes about this trick..."
                        style={{ width: '100%', minHeight: '60px', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <div style={{ marginTop: '40px', textAlign: 'center' }}>
            <button
              type="button"
              onClick={handleSaveSession}
              style={{
                padding: '12px 30px',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: 'pointer',
                border: 'none',
                borderRadius: '4px',
                backgroundColor: '#007bff',
                color: '#fff'
              }}
            >
              Save Session
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AddSession;

