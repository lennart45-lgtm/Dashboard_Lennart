import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'

// Bittet den Browser, die lokalen Daten dauerhaft zu behalten (nicht automatisch zu löschen)
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {})
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
