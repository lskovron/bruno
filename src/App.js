import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import './App.css';
import AddSession from './components/AddSession';
import AddTrick from './components/AddTrick';
import Summary from './components/Summary';
import Success from './components/Success';
import { Tabs, Tab, Box } from '@mui/material';

function Navigation() {
  const location = useLocation();
  const navigate = useNavigate();
  
  const getTabValue = () => {
    if (location.pathname === '/add-session') return 0;
    if (location.pathname === '/add-trick') return 1;
    if (location.pathname === '/summary' || location.pathname === '/') return 2;
    return false;
  };

  const handleChange = (event, newValue) => {
    const paths = ['/add-session', '/add-trick', '/summary'];
    navigate(paths[newValue]);
  };

  return (
    <Box
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1100,
        backgroundColor: '#fff',
        borderBottom: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        width: '100%'
      }}
    >
      <Box sx={{ maxWidth: '400px', margin: '0 auto', padding: '10px 20px', width: '100%', boxSizing: 'border-box' }}>
        <Tabs
          value={getTabValue()}
          onChange={handleChange}
          variant="fullWidth"
        >
          <Tab label="Add Session" />
          <Tab label="Add Trick" />
          <Tab label="Summary" />
        </Tabs>
      </Box>
    </Box>
  );
}

function App() {
  return (
    <Router>
    <div className="App" style={{ overflowX: 'hidden', width: '100%' }}>
        <Navigation />
        <Box sx={{ paddingTop: '64px' }}>
          <Routes>
            <Route path="/" element={<Summary />} />
            <Route path="/add-session" element={<AddSession />} />
            <Route path="/add-trick" element={<AddTrick />} />
            <Route path="/summary" element={<Summary />} />
            <Route path="/success" element={<Success />} />
            <Route path="*" element={<Summary />} />
          </Routes>
        </Box>
    </div>
    </Router>
  );
}

export default App;
