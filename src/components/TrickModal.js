import React, { useState, useEffect } from 'react';
import { createTrick, updateTrick } from '../utils/trickService';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Checkbox,
  FormControlLabel,
  Box,
  Alert,
  CircularProgress
} from '@mui/material';

function TrickModal({ open, onClose, trick, onSuccess }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isStarred, setIsStarred] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isEditMode = !!trick;

  // Reset form when modal opens/closes or trick changes
  useEffect(() => {
    if (open) {
      if (isEditMode && trick) {
        setName(trick.name || '');
        setDescription(trick.description || '');
        setIsStarred(trick.is_starred || false);
      } else {
        // Reset for add mode
        setName('');
        setDescription('');
        setIsStarred(false);
      }
      setError('');
    }
  }, [open, trick, isEditMode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const trickData = {
        name: name.trim(),
        description: description.trim() || null,
        is_starred: isStarred
      };

      if (isEditMode) {
        await updateTrick(trick.id, trickData);
      } else {
        await createTrick(trickData);
      }

      // Call success callback if provided
      if (onSuccess) {
        onSuccess();
      }

      // Close modal
      onClose();
    } catch (err) {
      setError(err.message || `Failed to ${isEditMode ? 'update' : 'create'} trick`);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setError('');
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle>
          {isEditMode ? 'Edit Trick' : 'Add Trick'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            {error && (
              <Alert severity="error">
                {error}
              </Alert>
            )}
            <TextField
              label="Name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              fullWidth
              autoFocus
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
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading || !name.trim()}
          >
            {loading ? <CircularProgress size={24} /> : isEditMode ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default TrickModal;

