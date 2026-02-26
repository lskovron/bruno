import React, { useState, useEffect } from 'react';
import { getAllTricks, updateTrick } from '../utils/trickService';
import { getAllSessions, getAllTrickSessions } from '../utils/sessionService';
import { sortTricks } from '../utils/trickSorting';
import MobileWrapper from './MobileWrapper';
import TrickModal from './TrickModal';
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Box,
  CircularProgress,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions
} from '@mui/material';
import { Star, StarBorder, Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, ExpandMore, ExpandLess } from '@mui/icons-material';

function AddTrick() {
  const [tricks, setTricks] = useState([]);
  const [loadingTricks, setLoadingTricks] = useState(true);
  const [updatingTrickId, setUpdatingTrickId] = useState(null);
  const [openTrickModal, setOpenTrickModal] = useState(false);
  const [editingTrick, setEditingTrick] = useState(null);
  const [archivingTrickId, setArchivingTrickId] = useState(null);
  const [openArchiveDialog, setOpenArchiveDialog] = useState(false);
  const [trickToArchive, setTrickToArchive] = useState(null);
  const [expandedDescriptions, setExpandedDescriptions] = useState(new Set());

  useEffect(() => {
    fetchTricks();
  }, []);

  const fetchTricks = async () => {
    try {
      setLoadingTricks(true);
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
      setLoadingTricks(false);
    }
  };

  const handleToggleStarred = async (trickId, currentStarredStatus) => {
    try {
      setUpdatingTrickId(trickId);
      await updateTrick(trickId, { is_starred: !currentStarredStatus });
      // Refresh the tricks list
      await fetchTricks();
    } catch (err) {
      console.error('Error toggling starred status:', err);
    } finally {
      setUpdatingTrickId(null);
    }
  };

  const handleEditTrick = (trick) => {
    setEditingTrick(trick);
    setOpenTrickModal(true);
  };

  const handleCloseModal = () => {
    setOpenTrickModal(false);
    setEditingTrick(null);
  };

  const handleArchiveClick = (trick) => {
    setTrickToArchive(trick);
    setOpenArchiveDialog(true);
  };

  const handleArchiveConfirm = async () => {
    if (!trickToArchive) return;

    try {
      setArchivingTrickId(trickToArchive.id);
      await updateTrick(trickToArchive.id, { is_archived: true });
      // Refresh the tricks list
      await fetchTricks();
      setOpenArchiveDialog(false);
      setTrickToArchive(null);
    } catch (err) {
      console.error('Error archiving trick:', err);
    } finally {
      setArchivingTrickId(null);
    }
  };

  const handleArchiveCancel = () => {
    setOpenArchiveDialog(false);
    setTrickToArchive(null);
  };

  const toggleDescription = (trickId) => {
    setExpandedDescriptions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(trickId)) {
        newSet.delete(trickId);
      } else {
        newSet.add(trickId);
      }
      return newSet;
    });
  };

  return (
    <MobileWrapper>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Tricks
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => {
            setEditingTrick(null);
            setOpenTrickModal(true);
          }}
        >
          Add Trick
        </Button>
      </Box>

      <Box>
        {loadingTricks ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : tricks.length === 0 ? (
          <Typography variant="body1" color="text.secondary">
            No tricks yet. Click "Add Trick" to create one!
          </Typography>
        ) : (
          <TableContainer component={Paper} sx={{ width: '100%', overflowX: 'auto' }}>
            <Table sx={{ width: '100%', tableLayout: 'auto' }}>
              <TableHead>
                <TableRow>
                  <TableCell>Actions</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Description</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tricks.map((trick) => (
                  <TableRow key={trick.id}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <IconButton
                          onClick={() => handleToggleStarred(trick.id, trick.is_starred)}
                          disabled={updatingTrickId === trick.id}
                          size="small"
                          color={trick.is_starred ? 'primary' : 'default'}
                        >
                          {updatingTrickId === trick.id ? (
                            <CircularProgress size={20} />
                          ) : trick.is_starred ? (
                            <Star />
                          ) : (
                            <StarBorder />
                          )}
                        </IconButton>
                        <IconButton
                          onClick={() => handleEditTrick(trick)}
                          size="small"
                          color="primary"
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          onClick={() => handleArchiveClick(trick)}
                          size="small"
                          color="error"
                          disabled={archivingTrickId === trick.id}
                        >
                          {archivingTrickId === trick.id ? (
                            <CircularProgress size={20} />
                          ) : (
                            <DeleteIcon />
                          )}
                        </IconButton>
                      </Box>
                    </TableCell>
                    <TableCell>
                      {trick.name}
                    </TableCell>
                    <TableCell
                      onClick={() => trick.description && toggleDescription(trick.id)}
                      sx={{
                        cursor: trick.description ? 'pointer' : 'default'
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Box
                          sx={{
                            flex: 1,
                            maxWidth: '300px',
                            overflow: expandedDescriptions.has(trick.id) ? 'visible' : 'hidden',
                            textOverflow: expandedDescriptions.has(trick.id) ? 'clip' : 'ellipsis',
                            whiteSpace: expandedDescriptions.has(trick.id) ? 'normal' : 'nowrap',
                            wordBreak: expandedDescriptions.has(trick.id) ? 'break-word' : 'normal'
                          }}
                        >
                          {trick.description || '-'}
                        </Box>
                        {trick.description && (
                          <IconButton
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleDescription(trick.id);
                            }}
                            size="small"
                            sx={{ p: 0.5, flexShrink: 0 }}
                          >
                            {expandedDescriptions.has(trick.id) ? (
                              <ExpandLess fontSize="small" />
                            ) : (
                              <ExpandMore fontSize="small" />
                            )}
                          </IconButton>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>
      <TrickModal
        open={openTrickModal}
        onClose={handleCloseModal}
        trick={editingTrick}
        onSuccess={() => {
          fetchTricks();
        }}
      />
      <Dialog
        open={openArchiveDialog}
        onClose={handleArchiveCancel}
      >
        <DialogTitle>Archive Trick</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to archive "{trickToArchive?.name}"? This will hide it from the tricks list.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleArchiveCancel} disabled={archivingTrickId !== null}>
            Cancel
          </Button>
          <Button 
            onClick={handleArchiveConfirm} 
            color="error" 
            variant="contained"
            disabled={archivingTrickId !== null}
          >
            {archivingTrickId ? <CircularProgress size={24} /> : 'Archive'}
          </Button>
        </DialogActions>
      </Dialog>
    </MobileWrapper>
  );
}

export default AddTrick;

