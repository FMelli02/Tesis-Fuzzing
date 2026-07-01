import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar     from './components/Navbar.jsx';
import Home       from './pages/Home.jsx';
import ScanDetail from './pages/ScanDetail.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/"         element={<Home />} />
        <Route path="/scan/:id" element={<ScanDetail />} />
      </Routes>
    </BrowserRouter>
  );
}
