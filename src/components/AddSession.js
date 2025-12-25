import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllTricks } from '../utils/trickService';
import { createTrickSession, createSession, getAllSessions } from '../utils/sessionService';
import { getAllTrainers, createTrainer } from '../utils/trainerService';
import MobileWrapper from './MobileWrapper';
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
  FormControlLabel,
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
import { Add as AddIcon } from '@mui/icons-material';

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
    fetchTrainers();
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

  const toggleTrainer = (trainerId) => {
    setSelectedTrainers(prev => {
      if (prev.includes(trainerId)) {
        return prev.filter(id => id !== trainerId);
      } else {
        return [...prev, trainerId];
      }
    });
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
        [trickId]: { rating: 0, notes: '' }
      }));
    }
    // Open modal for this trick
    setOpenModal(trickId);
  };

  const handleCloseModal = () => {
    setOpenModal(null);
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

  const StarRating = ({ trickId, currentRating }) => {
    return (
      <Rating
        value={currentRating}
        onChange={(event, newValue) => {
          if (newValue !== null) {
            handleRatingChange(trickId, newValue);
          }
        }}
        size="small"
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
          <Typography variant="h5" component="h2" gutterBottom sx={{ mt: 3 }}>
            Select Tricks
          </Typography>
          <Box sx={{ width: '100%' }}>
            {tricks.map((trick) => {
              const isSelected = !!selectedTricks[trick.id];
              const trickData = selectedTricks[trick.id] || { rating: 0, notes: '' };
              
              return (
                <Box key={trick.id} sx={{ mb: 2, width: '100%' }}>
                  <Button
                    variant={isSelected ? "contained" : "outlined"}
                    onClick={() => handleTrickButtonClick(trick.id)}
                    fullWidth
                    sx={{ 
                      justifyContent: 'flex-start',
                      textTransform: 'none',
                      py: 1.5,
                      mb: 1
                    }}
                  >
                    <Box sx={{ textAlign: 'left', width: '100%' }}>
                      <Typography variant="body1" component="div">
                        {trick.name}
                      </Typography>
                      {trick.description && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                          {trick.description}
                        </Typography>
                      )}
                      {isSelected && (
                        <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
                          Rating: {trickData.rating}/5 {trickData.notes ? '• Has notes' : ''}
                        </Typography>
                      )}
                    </Box>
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
                      Rating:
                    </Typography>
                    <StarRating 
                      trickId={openModal} 
                      currentRating={selectedTricks[openModal].rating} 
                    />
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
                <Button onClick={handleCloseModal} variant="contained" fullWidth>
                  Close
                </Button>
              </DialogActions>
            </Dialog>
          )}
          <Box sx={{ mt: 4, textAlign: 'center', width: '100%' }}>
            <Button
              variant="contained"
              size="large"
              onClick={handleSaveSession}
              fullWidth
              sx={{ width: '100%' }}
            >
              Save Session
            </Button>
          </Box>
        </Box>
      )}
    </MobileWrapper>
  );
}

export default AddSession;
