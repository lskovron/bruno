import React, { useState, useEffect, useRef } from 'react';
import { getAllTricks } from '../utils/trickService';
import { getAllSessions, getAllTrickSessions, updateSession } from '../utils/sessionService';
import { getAllTrainers } from '../utils/trainerService';
import { sortTricks } from '../utils/trickSorting';
import MobileWrapper from './MobileWrapper';
import {
  Typography,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Rating,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button
} from '@mui/material';
import { Close, Delete as DeleteIcon, Star } from '@mui/icons-material';

function Summary() {
  const [tricks, setTricks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [trickSessions, setTrickSessions] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [popupData, setPopupData] = useState(null);
  const [popupPosition, setPopupPosition] = useState({ top: 0, left: 0 });
  const [arrowOffset, setArrowOffset] = useState(20);
  const tableContainerRef = useRef(null);
  const [openArchiveDialog, setOpenArchiveDialog] = useState(false);
  const [sessionToArchive, setSessionToArchive] = useState(null);
  const [archivingSessionId, setArchivingSessionId] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  // Scroll table to the right after all data loads
  useEffect(() => {
    if (!loading && sessions.length > 0 && tricks.length > 0 && tableContainerRef.current) {
      // Use setTimeout to ensure the table is fully rendered with all data
      setTimeout(() => {
        if (tableContainerRef.current) {
          tableContainerRef.current.scrollLeft = tableContainerRef.current.scrollWidth;
        }
      }, 100);
    }
  }, [loading, sessions.length, tricks.length]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tricksData, sessionsData, trickSessionsData, trainersData] = await Promise.all([
        getAllTricks(),
        getAllSessions(),
        getAllTrickSessions(),
        getAllTrainers()
      ]);

      // Filter out archived tricks and sessions
      const activeTricks = tricksData.filter(trick => !trick.is_archived);
      const activeSessions = sessionsData.filter(session => !session.is_archived);

      // Sort tricks: 1) starred, 2) most recent session, 3) alphabetical
      const sortedTricks = sortTricks(activeTricks, activeSessions, trickSessionsData);

      setTricks(sortedTricks);
      setSessions(activeSessions);
      setTrickSessions(trickSessionsData);
      setTrainers(trainersData);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Create a map of trick_session_id -> trick_session data
  const trickSessionMap = {};
  trickSessions.forEach(ts => {
    trickSessionMap[ts.id] = ts;
  });

  // Create a map of session_id -> array of trick_session_ids
  const sessionTrickMap = {};
  sessions.forEach(session => {
    sessionTrickMap[session.id] = session.trick_session_ids || [];
  });

  // Helper to get trick_session data for a trick in a session
  const getTrickSessionData = (trickId, sessionId) => {
    const sessionTrickIds = sessionTrickMap[sessionId] || [];
    for (const tsId of sessionTrickIds) {
      const ts = trickSessionMap[tsId];
      if (ts && ts.trick_id === trickId) {
        return ts;
      }
    }
    return null;
  };

  // Helper to check if a trick existed before a session date
  const isTrickCreatedBeforeSession = (trick, session) => {
    if (!trick.created_at) return true; // If no created_at, assume it always existed

    const trickCreatedAt = new Date(trick.created_at);
    const sessionDate = new Date(session.date);

    // Compare dates (ignore time, just compare the date)
    // Set both to midnight for accurate date comparison
    trickCreatedAt.setHours(0, 0, 0, 0);
    sessionDate.setHours(0, 0, 0, 0);

    return trickCreatedAt <= sessionDate;
  };

  // Helper to calculate success rating for a trick
  const calculateSuccessRating = (trick) => {
    let successCount = 0;
    let totalRatedCount = 0;

    sessions.forEach(session => {
      // Only count sessions where the trick existed
      if (!isTrickCreatedBeforeSession(trick, session)) {
        return;
      }

      const tsData = getTrickSessionData(trick.id, session.id);
      if (tsData && tsData.rating) {
        totalRatedCount++;
        if (tsData.rating >= 4) {
          successCount++;
        }
      }
    });

    if (totalRatedCount === 0) {
      return '0% (0/0)';
    }

    const percentage = Math.round((successCount / totalRatedCount) * 100);
    return `${percentage}% (${successCount}/${totalRatedCount})`;
  };

  const formatSessionHeader = (session) => {
    // Parse the date string and format it in Mountain Time
    const dateStr = session.date;
    // If date is in YYYY-MM-DD format, create a date object
    const date = new Date(dateStr + 'T00:00:00');
    // Format in Mountain Time timezone
    const formattedDate = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'America/Denver'
    });
    const timeOfDay = session.time_of_day ? session.time_of_day.charAt(0).toUpperCase() + session.time_of_day.slice(1) : '';
    return (
      <>
        {formattedDate}
        <br />
        {timeOfDay}
      </>
    );
  };

  // Get color based on rating (1-5: RdYlGn scale - Red to Yellow to Green)
  const getRatingColor = (rating) => {
    if (!rating || rating === 0) return '#f0f0f0'; // Light gray for no rating

    // RdYlGn color scale: Red (bad) -> Orange -> Yellow -> Yellow-Green -> Green (good)
    const colors = {
      1: '#fee5d9', // Light red (from #d73027)
      2: '#fdd49e', // Light orange-red (from #f46d43)
      3: '#ffffcc', // Light yellow (from #fee08b)
      4: '#e6f598', // Light yellow-green (from #abdda4)
      5: '#c7e9b4'  // Light green (from #66bd63)
    };

    return colors[rating] || '#f0f0f0';
  };

  const handleCellClick = (e, trick, session, tsData) => {
    if (tsData) {
      const rect = e.currentTarget.getBoundingClientRect();

      // Get trainer names for this session
      const trainerNames = [];
      if (session.trainer_ids && Array.isArray(session.trainer_ids)) {
        session.trainer_ids.forEach(trainerId => {
          const trainer = trainers.find(t => t.id === trainerId);
          if (trainer) {
            trainerNames.push(trainer.name);
          }
        });
      }

      // Calculate popup position, ensuring it stays on screen
      const popupWidth = 220; // Approximate popup width
      const popupHeight = 150; // Approximate popup height
      const padding = 10; // Padding from screen edge

      const cellCenterX = rect.left + rect.width / 2;
      let left = cellCenterX - popupWidth / 2 + window.scrollX;
      let top = rect.bottom + window.scrollY + 5;
      let arrowLeft = popupWidth / 2; // Default: arrow at center

      // Adjust horizontal position if popup would go off right edge
      if (left + popupWidth > window.innerWidth - padding) {
        const adjustment = (left + popupWidth) - (window.innerWidth - padding);
        left = window.innerWidth - popupWidth - padding;
        arrowLeft = popupWidth / 2 + adjustment;
      }

      // Adjust horizontal position if popup would go off left edge
      if (left < padding) {
        const adjustment = padding - left;
        left = padding;
        arrowLeft = popupWidth / 2 - adjustment;
      }

      // Adjust vertical position if popup would go off bottom edge
      if (top + popupHeight > window.innerHeight + window.scrollY - padding) {
        // Position above the cell instead
        top = rect.top + window.scrollY - popupHeight - 5;
      }

      // Ensure it doesn't go off top edge
      if (top < window.scrollY + padding) {
        top = window.scrollY + padding;
      }

      // Calculate arrow offset to point to cell center
      const cellCenterRelativeToPopup = cellCenterX - left;
      arrowLeft = Math.max(15, Math.min(popupWidth - 15, cellCenterRelativeToPopup));

      setPopupPosition({
        top: top,
        left: left
      });
      setArrowOffset(arrowLeft);
      setPopupData({
        trickName: trick.name,
        sessionDate: formatSessionHeader(session),
        rating: tsData.rating || 0,
        notes: tsData.notes || '',
        trainerNames: trainerNames
      });
    }
  };

  const closePopup = () => {
    setPopupData(null);
  };

  const handleArchiveClick = (session) => {
    setSessionToArchive(session);
    setOpenArchiveDialog(true);
  };

  const handleArchiveConfirm = async () => {
    if (!sessionToArchive) return;

    try {
      setArchivingSessionId(sessionToArchive.id);
      await updateSession(sessionToArchive.id, { is_archived: true });
      // Refresh the data
      await fetchData();
      setOpenArchiveDialog(false);
      setSessionToArchive(null);
    } catch (err) {
      console.error('Error archiving session:', err);
    } finally {
      setArchivingSessionId(null);
    }
  };

  const handleArchiveCancel = () => {
    setOpenArchiveDialog(false);
    setSessionToArchive(null);
  };

  // Close popup when clicking outside
  useEffect(() => {
    if (!popupData) return;

    const handleClickOutside = (e) => {
      if (!e.target.closest('.popup-container') && !e.target.closest('td[style*="cursor: pointer"]')) {
        closePopup();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [popupData]);

  if (loading) {
    return (
      <MobileWrapper>
        <Typography variant="h4" component="h1" gutterBottom>
          Summary
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
          <CircularProgress />
        </Box>
      </MobileWrapper>
    );
  }

  if (sessions.length === 0 || tricks.length === 0) {
    return (
      <MobileWrapper>
        <Typography variant="h4" component="h1" gutterBottom>
          Summary
        </Typography>
        <Typography variant="body1" color="text.secondary">
          No sessions or tricks available yet.
        </Typography>
      </MobileWrapper>
    );
  }

  return (
    <MobileWrapper>
      <Typography variant="h4" component="h1" gutterBottom>
        Summary
      </Typography>
      {popupData && (
        <Paper
          className="popup-container"
          sx={{
            position: 'absolute',
            top: `${popupPosition.top}px`,
            left: `${popupPosition.left}px`,
            p: 1.25,
            zIndex: 1000,
            minWidth: '200px',
            maxWidth: '220px',
            fontSize: '13px'
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: '-8px',
              left: `${arrowOffset}px`,
              transform: 'translateX(-50%)',
              width: 0,
              height: 0,
              borderLeft: '8px solid transparent',
              borderRight: '8px solid transparent',
              borderBottom: '8px solid',
              borderBottomColor: 'background.paper'
            }}
          />
          <Box sx={{ mb: 1 }}>
            <Typography variant="caption" fontWeight="bold" display="block" gutterBottom>
              Rating:
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Rating value={popupData.rating} readOnly size="small" />
              <Typography variant="caption" color="text.secondary">
                ({popupData.rating}/5)
              </Typography>
            </Box>
          </Box>

          {popupData.trainerNames && popupData.trainerNames.length > 0 && (
            <Box sx={{ mb: 1 }}>
              <Typography variant="caption" fontWeight="bold" display="block" gutterBottom>
                Trainers:
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {popupData.trainerNames.map((name, idx) => (
                  <Chip key={idx} label={name} size="small" />
                ))}
              </Box>
            </Box>
          )}
          {popupData.notes && (
            <Box>
              <Typography variant="caption" fontWeight="bold" display="block" gutterBottom>
                Notes:
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.3 }}>
                {popupData.notes}
              </Typography>
            </Box>
          )}
        </Paper>
      )}
      <Box sx={{ overflowX: 'auto', overflowY: 'auto', maxHeight: '70vh', mt: 2.5, position: 'relative' }}>
        <TableContainer component={Paper} ref={tableContainerRef}>
          <Table size="small" sx={{ width: 'auto' }}>
            <TableHead>
              <TableRow>
                <TableCell
                  sx={{
                    position: 'sticky',
                    left: 0,
                    bgcolor: 'grey.100',
                    zIndex: 11,
                    boxShadow: '2px 0 4px rgba(0,0,0,0.1)',
                    fontWeight: 'bold'
                  }}
                >
                  Trick
                </TableCell>
                {sessions.map(session => (
                  <TableCell
                    key={session.id}
                    align="center"
                    sx={{
                      whiteSpace: 'nowrap',
                      bgcolor: 'grey.100',
                      fontWeight: 'bold'
                    }}
                    title={`${formatSessionHeader(session)} - ${session.duration} min`}
                  >
                    {formatSessionHeader(session)}
                  </TableCell>
                ))}
                <TableCell
                  align="center"
                  sx={{
                    whiteSpace: 'nowrap',
                    bgcolor: 'grey.100',
                    fontWeight: 'bold'
                  }}
                >
                  Success Rating
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell
                  sx={{
                    position: 'sticky',
                    left: 0,
                    bgcolor: 'grey.100',
                    zIndex: 11,
                    boxShadow: '2px 0 4px rgba(0,0,0,0.1)'
                  }}
                />
                {sessions.map(session => (
                  <TableCell
                    key={`archive-${session.id}`}
                    align="center"
                    sx={{
                      bgcolor: 'grey.100',
                      py: 0.5
                    }}
                  >
                    <IconButton
                      onClick={() => handleArchiveClick(session)}
                      size="small"
                      color="error"
                      disabled={archivingSessionId === session.id}
                    >
                      {archivingSessionId === session.id ? (
                        <CircularProgress size={16} />
                      ) : (
                        <DeleteIcon fontSize="small" />
                      )}
                    </IconButton>
                  </TableCell>
                ))}
                <TableCell
                  sx={{
                    bgcolor: 'grey.100'
                  }}
                />
              </TableRow>
            </TableHead>
            <TableBody>
              {tricks.map(trick => (
                <TableRow key={trick.id}>
                  <TableCell
                    sx={{
                      position: 'sticky',
                      left: 0,
                      bgcolor: 'background.paper',
                      zIndex: 10,
                      fontWeight: 'bold',
                      boxShadow: '2px 0 4px rgba(0,0,0,0.1)',
                      px: 1
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
                      {trick.is_starred && (
                        <Star sx={{ fontSize: '0.75rem', color: 'primary.main' }} />
                      )}
                      {trick.name}
                    </Box>
                  </TableCell>
                  {sessions.map(session => {
                    const tsData = getTrickSessionData(trick.id, session.id);
                    const cellColor = tsData ? getRatingColor(tsData.rating) : '#f0f0f0';

                    // Check if trick was created after the session date
                    let trickCreatedAfterSession = false;
                    if (trick.created_at) {
                      const trickCreatedAt = new Date(trick.created_at);
                      const sessionDate = new Date(session.date);
                      trickCreatedAt.setHours(0, 0, 0, 0);
                      sessionDate.setHours(0, 0, 0, 0);
                      trickCreatedAfterSession = trickCreatedAt > sessionDate;
                    }

                    // Show X only if trick was created AFTER the session date AND there's no session data
                    // If there's session data (tsData exists), always show the cell regardless of when trick was created
                    // Don't show X if trick was created on the same day as the session
                    if (!tsData && trickCreatedAfterSession) {
                      return (
                        <TableCell
                          key={`${trick.id}-${session.id}`}
                          sx={{
                            width: '40px',
                            height: '40px',
                            bgcolor: '#ffffff',
                            border: '1px solid #e0e0e0',
                            p: 0,
                            textAlign: 'center',
                            verticalAlign: 'middle'
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '100%',
                              height: '100%'
                            }}
                          >
                            <Close sx={{ color: '#999', fontSize: '20px' }} />
                          </Box>
                        </TableCell>
                      );
                    }

                    return (
                      <TableCell
                        key={`${trick.id}-${session.id}`}
                        onClick={(e) => handleCellClick(e, trick, session, tsData)}
                        sx={{
                          width: '40px',
                          height: '40px',
                          bgcolor: cellColor,
                          cursor: tsData ? 'pointer' : 'default',
                          p: 0
                        }}
                      />
                    );
                  })}
                  <TableCell
                    align="center"
                    sx={{
                      bgcolor: 'background.paper',
                      fontWeight: 'bold',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {calculateSuccessRating(trick)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog
        open={openArchiveDialog}
        onClose={handleArchiveCancel}
      >
        <DialogTitle>Archive Session</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to archive this session? This will hide it from the summary table.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleArchiveCancel} disabled={archivingSessionId !== null}>
            Cancel
          </Button>
          <Button
            onClick={handleArchiveConfirm}
            color="error"
            variant="contained"
            disabled={archivingSessionId !== null}
          >
            {archivingSessionId ? <CircularProgress size={24} /> : 'Archive'}
          </Button>
        </DialogActions>
      </Dialog>
    </MobileWrapper>
  );
}

export default Summary;

