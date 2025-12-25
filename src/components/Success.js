import React from 'react';
import { Link } from 'react-router-dom';

function Success() {
  return (
    <div>
      <h1>Success!</h1>
      <p>Your session has been saved successfully.</p>
      <div style={{ marginTop: '20px' }}>
        <Link to="/add-session" style={{ marginRight: '10px' }}>
          Add Another Session
        </Link>
        <Link to="/summary">
          View Summary
        </Link>
      </div>
    </div>
  );
}

export default Success;

