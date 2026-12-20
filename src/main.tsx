import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/figtree'
import './index.css'
import App from './App.tsx'
import { FoodLoopProvider } from './store/FoodLoopProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FoodLoopProvider>
      <App />
    </FoodLoopProvider>
  </StrictMode>,
)
