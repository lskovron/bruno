import React from 'react';
import { Link } from 'react-router-dom';
import MobileWrapper from './MobileWrapper';
import { Typography, Button, Box, Alert } from '@mui/material';

function Success() {
  return (
    <MobileWrapper>
      <Typography variant="h4" component="h1" gutterBottom>
        Success!
      </Typography>
      <Alert severity="success" sx={{ mb: 3 }}>
        Your session has been saved successfully.
      </Alert>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
        <Button
          component={Link}
          to="/add-session"
          variant="contained"
          fullWidth
          sx={{ width: '100%' }}
        >
          Add Another Session
        </Button>
        <Button
          component={Link}
          to="/summary"
          variant="outlined"
          fullWidth
          sx={{ width: '100%' }}
        >
          View Summary
        </Button>
      </Box>
    </MobileWrapper>
  );
}

export default Success;

