import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllTricks } from '../utils/trickService';
import { createTrickSession, createSession, getAllSessions, getAllTrickSessions } from '../utils/sessionService';
import { getAllTrainers, createTrainer } from '../utils/trainerService';
import { sortTricks } from '../utils/trickSorting';
import MobileWrapper from './MobileWrapper';
import TrickModal from './TrickModal';
import {
  Typography,
  Box,
  Paper,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  TextField,
  Button,
  IconButton,
  Checkbox,
  Rating,
  Chip,
  Autocomplete,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import { Add as AddIcon, Star, CheckCircle } from '@mui/icons-material';

function AddSession() {
  const navigate = useNavigate();
  const [tricks, setTricks] = useState([]);
  // selectedTricks is an object: { trickId: { rating: number, notes: string } }
  const [selectedTricks, setSelectedTricks] = useState({});
  const [loading, setLoading] = useState(true);
  const [duration, setDuration] = useState(0);
  const [trainers, setTrainers] = useState([]);
  const [selectedTrainers, setSelectedTrainers] = useState([]);
  const [trainerSearch, setTrainerSearch] = useState('');
  const [showAddTrainer, setShowAddTrainer] = useState(false);
  const [newTrainerName, setNewTrainerName] = useState('');
  const [trainerError, setTrainerError] = useState('');
  const [openModal, setOpenModal] = useState(null); // trickId or null
  const [ratingErrors, setRatingErrors] = useState(new Set()); // Set of trickIds with rating errors
  const [openTrickModal, setOpenTrickModal] = useState(false);

  // Helper to get current time in Mountain Time
  const getMountainTime = () => {
    const now = new Date();
    // Get Mountain Time components using Intl.DateTimeFormat
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Denver',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    
    const parts = formatter.formatToParts(now);
    const hour = parseInt(parts.find(p => p.type === 'hour').value);
    const year = parts.find(p => p.type === 'year').value;
    const month = parts.find(p => p.type === 'month').value;
    const day = parts.find(p => p.type === 'day').value;
    
    return { hour, year, month, day };
  };

  const getDefaultTimeOfDay = () => {
    const { hour } = getMountainTime();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 15) return 'midday';
    if (hour >= 15 && hour < 18) return 'afternoon';
    return 'evening';
  };

  const getDefaultDate = () => {
    const now = new Date();
    // Format the current date in Mountain Time as YYYY-MM-DD
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Denver',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    // en-CA locale gives us YYYY-MM-DD format directly
    return formatter.format(now);
  };

  const [date, setDate] = useState(getDefaultDate());
  const [timeOfDay, setTimeOfDay] = useState(getDefaultTimeOfDay());

  useEffect(() => {
    fetchTricks();
    fetchTrainers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const fetchTricks = async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      }
      const [allTricks, sessionsData, trickSessionsData] = await Promise.all([
        getAllTricks(),
        getAllSessions(),
        getAllTrickSessions()
      ]);
      // Filter out archived tricks and sessions
      const activeTricks = allTricks.filter(trick => !trick.is_archived);
      const activeSessions = sessionsData.filter(session => !session.is_archived);
      // Sort tricks: 1) starred, 2) most recent session, 3) alphabetical
      const sortedTricks = sortTricks(activeTricks, activeSessions, trickSessionsData);
      setTricks(sortedTricks);
    } catch (err) {
      console.error('Error fetching tricks:', err);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const fetchTrainers = async () => {
    try {
      const allTrainers = await getAllTrainers();
      setTrainers(allTrainers);
      
      // Get the most recent session to default trainers
      try {
        const allSessions = await getAllSessions();
        if (allSessions.length > 0 && selectedTrainers.length === 0) {
          const mostRecentSession = allSessions[0]; // Already sorted by created_at descending
          if (mostRecentSession.trainer_ids && Array.isArray(mostRecentSession.trainer_ids) && mostRecentSession.trainer_ids.length > 0) {
            setSelectedTrainers(mostRecentSession.trainer_ids);
          } else if (allTrainers.length > 0) {
            // Fallback to first trainer if no recent session has trainers
            setSelectedTrainers([allTrainers[0].id]);
          }
        } else if (allTrainers.length > 0 && selectedTrainers.length === 0) {
          // Fallback to first trainer if no sessions exist
          setSelectedTrainers([allTrainers[0].id]);
        }
      } catch (sessionErr) {
        console.error('Error fetching sessions for default trainers:', sessionErr);
        // Fallback to first trainer if session fetch fails
        if (allTrainers.length > 0 && selectedTrainers.length === 0) {
          setSelectedTrainers([allTrainers[0].id]);
        }
      }
    } catch (err) {
      console.error('Error fetching trainers:', err);
    }
  };

  const removeTrainer = (trainerId) => {
    setSelectedTrainers(prev => prev.filter(id => id !== trainerId));
  };


  const handleAddTrainer = async () => {
    const trimmedName = newTrainerName.trim();
    
    if (!trimmedName) {
      setTrainerError('Trainer name cannot be empty');
      return;
    }

    // Check if trainer name already exists (case-insensitive)
    const nameExists = trainers.some(
      trainer => trainer.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (nameExists) {
      setTrainerError('A trainer with this name already exists');
      return;
    }

    try {
      setTrainerError('');
      const newTrainer = await createTrainer({ name: trimmedName });
      const sortedTrainers = [...trainers, newTrainer].sort((a, b) => a.name.localeCompare(b.name));
      setTrainers(sortedTrainers);
      setSelectedTrainers(prev => [...prev, newTrainer.id]);
      setNewTrainerName('');
      setShowAddTrainer(false);
    } catch (err) {
      console.error('Error creating trainer:', err);
      setTrainerError(err.message || 'Failed to create trainer');
    }
  };

  const handleTrickButtonClick = (trickId) => {
    // If trick is not selected, add it with default values
    if (!selectedTricks[trickId]) {
      setSelectedTricks(prev => ({
        ...prev,
        [trickId]: { rating: null, notes: '' }
      }));
    }
    // Open modal for this trick
    setOpenModal(trickId);
  };

  const handleCloseModal = () => {
    const trickId = openModal;
    setOpenModal(null);
    
    // If the trick doesn't have a rating, unselect it
    if (trickId && (!selectedTricks[trickId]?.rating || selectedTricks[trickId]?.rating < 1)) {
      handleRemoveTrick(trickId);
    }
  };

  const handleRemoveTrick = (trickId) => {
    setSelectedTricks(prev => {
      const newState = { ...prev };
      delete newState[trickId];
      return newState;
    });
    if (openModal === trickId) {
      setOpenModal(null);
    }
  };

  const handleRatingChange = (trickId, rating) => {
    // Only allow ratings 1-5, not 0
    if (rating === 0 || rating === null) {
      return;
    }
    setSelectedTricks(prev => ({
      ...prev,
      [trickId]: {
        ...prev[trickId],
        rating: rating
      }
    }));
    // Clear error for this trick when rating is set
    setRatingErrors(prev => {
      const newSet = new Set(prev);
      newSet.delete(trickId);
      return newSet;
    });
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

  // Check if all selected tricks have valid ratings
  const areAllRatingsValid = () => {
    const selectedTrickIds = Object.keys(selectedTricks);
    if (selectedTrickIds.length === 0) {
      return false; // No tricks selected
    }
    return selectedTrickIds.every(trickId => {
      const rating = selectedTricks[trickId].rating;
      return rating && rating >= 1 && rating <= 5;
    });
  };

  const handleSaveSession = async () => {
    // Validate that all selected tricks have a rating >= 1
    const tricksWithoutRating = Object.entries(selectedTricks).filter(
      ([, trickData]) => !trickData.rating || trickData.rating === 0
    );
    
    if (tricksWithoutRating.length > 0) {
      // Mark all tricks without ratings as having errors
      const trickIdsWithoutRating = tricksWithoutRating.map(([trickId]) => trickId);
      setRatingErrors(new Set(trickIdsWithoutRating));
      
      // Find the first trick without a rating and open its modal
      const firstTrickId = trickIdsWithoutRating[0];
      setOpenModal(firstTrickId);
      return;
    }
    
    // Clear all errors if validation passes
    setRatingErrors(new Set());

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
        trick_session_ids: trickSessionIds,
        trainer_ids: selectedTrainers.length > 0 ? selectedTrainers : null
      });

      // Redirect to success page
      navigate('/success');
    } catch (err) {
      console.error('Error saving session:', err);
      // TODO: Add error message display
    }
  };

  const StarRating = ({ trickId, currentRating, fullWidth = false }) => {
    return (
      <Rating
        value={currentRating || 0}
        onChange={(event, newValue) => {
          if (newValue !== null && newValue !== 0) {
            handleRatingChange(trickId, newValue);
          }
        }}
        size={fullWidth ? "large" : "small"}
        sx={fullWidth ? { 
          width: '100%', 
          justifyContent: 'space-between',
          '& .MuiRating-icon': { fontSize: '2.5rem' },
          '& .MuiRating-iconEmpty': { fontSize: '2.5rem' }
        } : {}}
      />
    );
  };

  return (
    <MobileWrapper>
      <Typography variant="h4" component="h1" gutterBottom>
        Add Session
      </Typography>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
          <CircularProgress />
        </Box>
      ) : tricks.length === 0 ? (
        <Typography variant="body1" color="text.secondary">
          No tricks available. Please add tricks first.
        </Typography>
      ) : (
        <Box>
          <Paper sx={{ p: 2, mb: 3, bgcolor: 'grey.50', width: '100%', boxSizing: 'border-box' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
              <FormControl fullWidth sx={{ width: '100%' }}>
                <InputLabel>Time of Day</InputLabel>
                <Select
                  value={timeOfDay}
                  onChange={(e) => setTimeOfDay(e.target.value)}
                  label="Time of Day"
                >
                  <MenuItem value="morning">Morning</MenuItem>
                  <MenuItem value="midday">Midday</MenuItem>
                  <MenuItem value="afternoon">Afternoon</MenuItem>
                  <MenuItem value="evening">Evening</MenuItem>
                </Select>
              </FormControl>
              <TextField
                label="Date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                fullWidth
                sx={{ width: '100%' }}
              />
              <Autocomplete
                multiple
                options={trainers}
                getOptionLabel={(option) => option.name}
                value={trainers.filter(t => selectedTrainers.includes(t.id))}
                onChange={(event, newValue) => {
                  setSelectedTrainers(newValue.map(t => t.id));
                }}
                inputValue={trainerSearch}
                onInputChange={(event, newInputValue) => {
                  setTrainerSearch(newInputValue);
                }}
                renderInput={(params) => (
                  <TextField {...params} label="Trainers" placeholder="Search trainers..." />
                )}
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => (
                    <Chip
                      label={option.name}
                      {...getTagProps({ index })}
                      onDelete={() => removeTrainer(option.id)}
                      key={option.id}
                    />
                  ))
                }
                renderOption={(props, option) => (
                  <li {...props} key={option.id}>
                    <Checkbox checked={selectedTrainers.includes(option.id)} />
                    {option.name}
                  </li>
                )}
                ListboxProps={{
                  style: { maxHeight: '200px' }
                }}
                noOptionsText={
                  <Box>
                    <Button
                      startIcon={<AddIcon />}
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowAddTrainer(!showAddTrainer);
                        setTrainerError('');
                        setNewTrainerName('');
                      }}
                      fullWidth
                      sx={{ justifyContent: 'flex-start' }}
                    >
                      Add Trainer
                    </Button>
                    {showAddTrainer && (
                      <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
                        <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                          <TextField
                            size="small"
                            placeholder="Enter trainer name"
                            value={newTrainerName}
                            onChange={(e) => {
                              setNewTrainerName(e.target.value);
                              setTrainerError('');
                            }}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                handleAddTrainer();
                              }
                            }}
                            fullWidth
                          />
                          <Button
                            variant="contained"
                            onClick={handleAddTrainer}
                            size="small"
                          >
                            Save
                          </Button>
                        </Box>
                        {trainerError && (
                          <Alert severity="error" sx={{ mt: 1 }}>
                            {trainerError}
                          </Alert>
                        )}
                      </Box>
                    )}
                  </Box>
                }
                fullWidth
                sx={{ width: '100%' }}
              />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 2, width: '100%', flexWrap: 'wrap' }}>
                <Typography sx={{ minWidth: 'fit-content' }}>Duration:</Typography>
                <IconButton
                  onClick={() => handleDurationChange(-5)}
                  size="small"
                >
                  −
                </IconButton>
                <TextField
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(Math.max(0, parseInt(e.target.value) || 0))}
                  inputProps={{ min: 0 }}
                  sx={{ width: '80px' }}
                  size="small"
                />
                <IconButton
                  onClick={() => handleDurationChange(5)}
                  size="small"
                >
                  +
                </IconButton>
              </Box>
            </Box>
          </Paper>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 3, mb: 2 }}>
            <Typography variant="h5" component="h2">
              Select Tricks
            </Typography>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => setOpenTrickModal(true)}
              size="small"
            >
              Add Trick
            </Button>
          </Box>
          <Box sx={{ width: '100%' }}>
            {tricks.map((trick) => {
              const isSelected = !!selectedTricks[trick.id];
              const trickData = selectedTricks[trick.id] || { rating: 0, notes: '' };
              
              return (
                <Box key={trick.id} sx={{ mb: 2, width: '100%' }}>
                  <Button
                    variant="outlined"
                    onClick={() => handleTrickButtonClick(trick.id)}
                    fullWidth
                    sx={{ 
                      justifyContent: 'space-between',
                      textTransform: 'none',
                      py: 1.5,
                      mb: 1
                    }}
                  >
                    <Box sx={{ textAlign: 'left', flex: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {trick.is_starred && (
                          <Star sx={{ color: 'primary.main', fontSize: '1.2rem' }} />
                        )}
                        <Typography variant="body1" component="div">
                          {trick.name}
                        </Typography>
                      </Box>
                      {isSelected && trickData.notes && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                          {trickData.notes}
                        </Typography>
                      )}
                      {isSelected && (
                        <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
                          {trickData.rating ? (
                            <>Rating: {trickData.rating}/5</>
                          ) : (
                            <>Rating required</>
                          )}
                        </Typography>
                      )}
                    </Box>
                    {isSelected && (
                      <CheckCircle sx={{ color: 'primary.main', ml: 1, flexShrink: 0 }} />
                    )}
                  </Button>
                  
                  {isSelected && (
                    <Button
                      variant="text"
                      color="error"
                      size="small"
                      onClick={() => handleRemoveTrick(trick.id)}
                      sx={{ mt: 0.5 }}
                    >
                      Remove
                    </Button>
                  )}
                </Box>
              );
            })}
          </Box>
          
          {/* Modal for rating and notes */}
          {openModal && selectedTricks[openModal] && (
            <Dialog
              open={openModal !== null}
              onClose={handleCloseModal}
              maxWidth="sm"
              fullWidth
            >
              <DialogTitle>
                {tricks.find(t => t.id === openModal)?.name || 'Trick Details'}
              </DialogTitle>
              <DialogContent>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
                  <Box>
                    <Typography variant="body2" fontWeight="bold" gutterBottom>
                      Rating: <Typography component="span" variant="body2" color="error">*</Typography>
                    </Typography>
                    <Box sx={{ width: '100%' }}>
                      <StarRating 
                        trickId={openModal} 
                        currentRating={selectedTricks[openModal].rating}
                        fullWidth={true}
                      />
                    </Box>
                    <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <Typography variant="caption" color="text.secondary">
                        1 star: not getting it
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        2 stars: signs of understanding
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        3 stars: success with lure
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        4 stars: success with minimal lure
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        5 stars: success with no lure
                      </Typography>
                    </Box>
                    {!selectedTricks[openModal].rating && ratingErrors.has(openModal) && (
                      <Typography variant="caption" color="error" sx={{ mt: 0.5, display: 'block' }}>
                        Please select a rating (1-5 stars)
                      </Typography>
                    )}
                  </Box>
                  <TextField
                    label="Notes (optional)"
                    multiline
                    rows={4}
                    value={selectedTricks[openModal].notes}
                    onChange={(e) => handleNotesChange(openModal, e.target.value)}
                    placeholder="Add notes about this trick..."
                    fullWidth
                  />
                </Box>
              </DialogContent>
              <DialogActions>
                <Button 
                  onClick={handleCloseModal} 
                  variant="contained" 
                  fullWidth
                  disabled={!selectedTricks[openModal]?.rating || selectedTricks[openModal]?.rating < 1 || selectedTricks[openModal]?.rating > 5}
                >
                  Save
                </Button>
              </DialogActions>
            </Dialog>
          )}
          <Box sx={{ mt: 4, textAlign: 'center', width: '100%' }}>
            <Button
              variant="contained"
              size="large"
              onClick={handleSaveSession}
              disabled={!areAllRatingsValid()}
              fullWidth
              sx={{ width: '100%' }}
            >
              Save Session
            </Button>
          </Box>
        </Box>
      )}
      <TrickModal
        open={openTrickModal}
        onClose={() => setOpenTrickModal(false)}
        onSuccess={() => {
          // Refresh tricks list without showing loading spinner
          // This preserves all selectedTricks data (ratings and notes)
          fetchTricks(false);
        }}
      />
    </MobileWrapper>
  );
}

export default AddSession;
