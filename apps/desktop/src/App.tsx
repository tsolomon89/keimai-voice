import { Routes, Route, HashRouter } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Synthesize } from "./pages/Synthesize";
import { Voices } from "./pages/Voices";
import { VoiceEditor } from "./pages/VoiceEditor";
import { Dataset } from "./pages/Dataset";
import { Library } from "./pages/Library";
import { Settings } from "./pages/Settings";
import { ToastProvider } from "./contexts/ToastContext";
// import "./App.css"; // Removed to allow Tailwind to control styles

function App() {
  // Use HashRouter for Tauri compatibility typically, or BrowserRouter if configured
  return (
    <ToastProvider position="bottom-right">
      <HashRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Synthesize />} />
            <Route path="voices" element={<Voices />} />
            <Route path="voices/:id/edit" element={<VoiceEditor />} />
            <Route path="voices/new" element={<Dataset />} />
            <Route path="library" element={<Library />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </HashRouter>
    </ToastProvider>
  );
}

export default App;
