import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import './index.css';
import { Control } from './pages/Control';
import { Pantalla } from './pages/Pantalla';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/pantalla" element={<Pantalla />} />
        <Route path="/control" element={<Control />} />
        <Route path="*" element={<Navigate to="/pantalla" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
