import { BrowserRouter, Route, Routes, Link } from 'react-router-dom'
import Landing from './pages/Landing'
import Create from './pages/Create'
import GroupNew from './pages/GroupNew'
import GroupCake from './pages/GroupCake'
import ViewCake from './pages/ViewCake'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/create" element={<Create />} />
        <Route path="/group/new" element={<GroupNew />} />
        <Route path="/g/:slug" element={<GroupCake />} />
        <Route path="/v/:slug" element={<ViewCake />} />
        <Route path="*" element={<main className="editor"><p>Page not found. <Link to="/">Go home</Link></p></main>} />
      </Routes>
    </BrowserRouter>
  )
}
