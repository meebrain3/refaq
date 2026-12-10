import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { takeTokenFromHash } from './lib/api'
import './styles.css'

// التوكن بيرجع في الهاش بعد تسجيل الدخول بجوجل، فبنقراه قبل ما الـ router يشتغل.
takeTokenFromHash()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
