import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { I18nProvider } from './i18n'

const root = createRoot(document.getElementById('root')!)
const editorPreview = import.meta.env.DEV
  && new URLSearchParams(window.location.search).get('preview') === 'keymap-editor'

if (editorPreview) {
  void import('./dev/KeymapEditorPreview.tsx').then(({ KeymapEditorPreview }) => {
    root.render(
      <StrictMode>
        <I18nProvider>
          <KeymapEditorPreview />
        </I18nProvider>
      </StrictMode>,
    )
  })
} else {
  root.render(
    <StrictMode>
      <I18nProvider>
        <App />
      </I18nProvider>
    </StrictMode>,
  )
}
