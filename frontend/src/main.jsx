import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 3500,
            style: {
              background  : '#111620',
              color       : '#e2eaf5',
              border      : '1px solid #1e2736',
              borderRadius: '14px',
              fontSize    : '13px',
              fontFamily  : '"DM Sans", sans-serif',
              padding     : '12px 16px',
              boxShadow   : '0 8px 24px rgba(0,0,0,0.5)',
            },
            success: { iconTheme: { primary: '#34d399', secondary: '#111620' } },
            error  : { iconTheme: { primary: '#f87171', secondary: '#111620' } },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
