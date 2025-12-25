import React from 'react';

function MobileWrapper({ children }) {
  return (
    <div style={{ 
      maxWidth: '400px', 
      margin: '0 auto', 
      padding: '20px', 
      width: '100%',
      boxSizing: 'border-box',
      overflowX: 'hidden'
    }}>
      {children}
    </div>
  );
}

export default MobileWrapper;

