import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// Note: React.StrictMode is intentionally omitted here. In dev, StrictMode
// double-invokes effects, which would trigger getUserMedia() and the
// socket connection twice and make WebRTC debugging confusing.
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
