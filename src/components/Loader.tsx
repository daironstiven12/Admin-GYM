import React from 'react';
import './loader.css';

interface LoaderProps {
  progress: number; // 0 a 100
  message?: string;
}

const Loader: React.FC<LoaderProps> = ({ progress, message = 'CARGANDO' }) => {
  return (
    <div className="loader-container">
      <div className="scanlines"></div>
      <div className="vignette"></div>
      <div className="noise"></div>
      <div className="loader-content">
        <div className="gym-title">GYMPRO</div>
        <div className="weight-icon"></div>
        <div className="progress-section">
          <div className="progress-label">
            <span>PROGRESO</span>
            <span>{progress}%</span>
          </div>
          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: `${progress}%` }}></div>
          </div>
        </div>
        <div className="loader-text">
          <span>{message}</span>
          <span className="loader-percent">{Math.round(progress)}%</span>
        </div>
      </div>
    </div>
  );
};

export default Loader;