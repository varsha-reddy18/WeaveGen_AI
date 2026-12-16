import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { WorkflowProvider } from './context/WorkflowContext.jsx'
import { ToastProvider } from './components/common/Toast.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <WorkflowProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </WorkflowProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
