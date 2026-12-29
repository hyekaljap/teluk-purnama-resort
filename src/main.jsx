import { createRoot } from 'react-dom/client'
import '@fontsource-variable/jost/index.css'
import '@fontsource-variable/hanken-grotesk/index.css'
import './styles.css'
import App from './App.jsx'

const start = (saved) => createRoot(document.getElementById('root')).render(<App saved={saved || {}} />)
const hot = window.claude?.hot
hot?.ready ? hot.ready(start) : start(hot?.data)
