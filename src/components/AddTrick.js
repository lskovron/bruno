import React, { useState, useEffect } from 'react';
import { createTrick, getAllTricks, updateTrick } from '../utils/trickService';
import MobileWrapper from './MobileWrapper';
import {
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Alert,
  Typography,
  Box,
  CircularProgress,
  Checkbox,
  FormControlLabel,
  IconButton
} from '@mui/material';
import { Star, StarBorder } from '@mui/icons-material';

function AddTrick() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isStarred, setIsStarred] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [tricks, setTricks] = useState([]);
  const [loadingTricks, setLoadingTricks] = useState(true);
  const [updatingTrickId, setUpdatingTrickId] = useState(null);

  useEffect(() => {
    fetchTricks();
  }, []);

  const fetchTricks = async () => {
    try {
      setLoadingTricks(true);
      const allTricks = await getAllTricks();
      setTricks(allTricks);
    } catch (err) {
      console.error('Error fetching tricks:', err);
    } finally {
      setLoadingTricks(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      await createTrick({
        name: name.trim(),
        description: description.trim() || null,
        is_starred: isStarred
      });
      setSuccess(true);
      setName('');
      setDescription('');
      setIsStarred(false);
      // Refresh the tricks list
      await fetchTricks();
    } catch (err) {
      setError(err.message || 'Failed to create trick');
    } finally {
      setLoading(false);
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
      setError(err.message || 'Failed to update starred status');
    } finally {
      setUpdatingTrickId(null);
    }
  };

  return (
    <MobileWrapper>
      <Typography variant="h4" component="h1" gutterBottom>
        Add Trick
      </Typography>
      <form onSubmit={handleSubmit}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Trick created successfully!
          </Alert>
        )}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 3, width: '100%' }}>
          <TextField
            label="Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
            fullWidth
            sx={{ width: '100%' }}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={isStarred}
                onChange={(e) => setIsStarred(e.target.checked)}
                disabled={loading}
              />
            }
            label="Starred"
          />
          <TextField
            label="Description (optional)"
            multiline
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={loading}
            fullWidth
            sx={{ width: '100%' }}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            fullWidth
            sx={{ width: '100%' }}
          >
            {loading ? <CircularProgress size={24} /> : 'Save'}
          </Button>
        </Box>
      </form>

      <Box sx={{ mt: 5 }}>
        <Typography variant="h5" component="h2" gutterBottom>
          Existing Tricks
        </Typography>
        {loadingTricks ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : tricks.length === 0 ? (
          <Typography variant="body1" color="text.secondary">
            No tricks yet. Create one above!
          </Typography>
        ) : (
          <TableContainer component={Paper} sx={{ width: '100%', overflowX: 'auto' }}>
            <Table sx={{ width: '100%', tableLayout: 'auto' }}>
              <TableHead>
                <TableRow>
                  <TableCell>Starred</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Description</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tricks.map((trick) => (
                  <TableRow key={trick.id}>
                    <TableCell>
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
                    </TableCell>
                    <TableCell>{trick.name}</TableCell>
                    <TableCell sx={{ wordBreak: 'break-word' }}>{trick.description || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>
    </MobileWrapper>
  );
}

export default AddTrick;

