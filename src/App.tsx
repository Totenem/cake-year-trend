import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import Create from './pages/Create'
import GroupNew from './pages/GroupNew'
import GroupCake from './pages/GroupCake'
import ViewCake from './pages/ViewCake'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ErrorPage, NotFound } from './components/StatusPage'

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary
        fallback={(error) => (
          <ErrorPage error={error} onRetry={() => window.location.reload()} />
        )}
      >
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/create" element={<Create />} />
          <Route path="/group/new" element={<GroupNew />} />
          <Route path="/g/:slug" element={<GroupCake />} />
          <Route path="/v/:slug" element={<ViewCake />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  )
}


