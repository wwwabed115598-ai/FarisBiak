import React from 'react';
import './PageBanner.css';

export default function PageBanner({ icon, title, description, children }) {
  return (
    <header className="fb-banner">
      <span className="fb-banner-glyph" aria-hidden="true">ف</span>
      <div className="fb-banner-icon">{icon}</div>
      <div className="fb-banner-text">
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="fb-banner-actions">{children}</div>}
    </header>
  );
}
