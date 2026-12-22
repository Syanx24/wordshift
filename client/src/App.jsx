import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { GameProvider } from './context/GameContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import CreateRoom from './pages/CreateRoom';
import WaitingRoom from './pages/WaitingRoom';
import JoinRoom from './pages/JoinRoom';

function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return <div className="shell">
    <Navbar />
    <main key={pathname} className={pathname === '/' ? 'homeMain' : undefined}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/create" element={<CreateRoom />} />
        <Route path="/room/:roomId" element={<WaitingRoom />} />
        <Route path="/join/:roomId?" element={<JoinRoom />} />
        <Route path="*" element={<section className="panel"><h1>Page not found</h1><Link className="btn violet" to="/">Back home</Link></section>} />
      </Routes>
    </main>
    {!pathname.startsWith('/room/') && <Footer />}
  </div>;
}

export default function App() {
  return <GameProvider><BrowserRouter><Layout /></BrowserRouter></GameProvider>;
}
