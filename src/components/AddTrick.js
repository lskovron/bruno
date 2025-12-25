import React, { useState, useEffect } from 'react';
import { createTrick, getAllTricks } from '../utils/trickService';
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
  CircularProgress
} from '@mui/material';

function AddTrick() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [tricks, setTricks] = useState([]);
  const [loadingTricks, setLoadingTricks] = useState(true);

  useEffect(() => {
    fetchTricks();
  }, []);

  const fetchTricks = async () => {
    try {
      setLoadingTricks(true);
      const allTricks = await getAllTricks();
      // Sort by priority (ascending, lower numbers first)
      const sortedTricks = [...allTricks].sort((a, b) => {
        const priorityA = a.priority ?? 999; // Treat null/undefined as high priority
        const priorityB = b.priority ?? 999;
        return priorityA - priorityB;
      });
      setTricks(sortedTricks);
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
        priority: parseInt(priority, 10) || 1
      });
      setSuccess(true);
      setName('');
      setDescription('');
      setPriority('1');
      // Refresh the tricks list
      await fetchTricks();
    } catch (err) {
      setError(err.message || 'Failed to create trick');
    } finally {
      setLoading(false);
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
          <TextField
            label="Priority"
            type="number"
            required
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            disabled={loading}
            inputProps={{ min: 1, step: 1 }}
            fullWidth
            sx={{ width: '100%' }}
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
                  <TableCell>Priority</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Description</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tricks.map((trick) => (
                  <TableRow key={trick.id}>
                    <TableCell>{trick.priority ?? '-'}</TableCell>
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

