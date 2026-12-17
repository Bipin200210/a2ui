import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const view = import.meta.env.DEV && new URLSearchParams(window.location.search).get('activity-demo') === '1'
  ? import('./dev/AgentActivityDemo')
  : import('./Workspace')

void view.then(({ default: View }) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <View />
    </StrictMode>,
  )
})
