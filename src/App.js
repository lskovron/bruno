import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import './App.css';
import AddSession from './components/AddSession';
import AddTrick from './components/AddTrick';
import Summary from './components/Summary';
import Success from './components/Success';

function App() {
  return (
    <Router>
    <div className="App">
        <nav>
          <Link to="/add-session">Add Session</Link>
          {' | '}
          <Link to="/add-trick">Add Trick</Link>
          {' | '}
          <Link to="/summary">Summary</Link>
        </nav>
        <Routes>
          <Route path="/" element={<Summary />} />
          <Route path="/add-session" element={<AddSession />} />
          <Route path="/add-trick" element={<AddTrick />} />
          <Route path="/summary" element={<Summary />} />
          <Route path="/success" element={<Success />} />
          <Route path="*" element={<Summary />} />
        </Routes>
    </div>
    </Router>
  );
}

export default App;
