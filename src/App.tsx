import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { DiaryProvider } from './state/DiaryContext'
import { ToastProvider } from './components/Toast'
import { Layout } from './components/Layout'
import { Cover } from './pages/Cover'
import { Library } from './pages/Library'
import { DiaryBook } from './pages/DiaryBook'
import { Categories } from './pages/Categories'
import { RecipePage } from './pages/RecipePage'
import { RecipeEditor } from './pages/RecipeEditor'
import { AddRecipe } from './pages/AddRecipe'
import { ComingSoon } from './pages/ComingSoon'
import { Settings } from './pages/Settings'
import { NotFound } from './pages/NotFound'

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Cover /> },
      { path: '/diary', element: <DiaryBook /> },
      { path: '/diary/pages', element: <Library mode="all" /> },
      { path: '/diary/book', element: <Navigate to="/diary" replace /> },
      { path: '/favourites', element: <Library mode="favourites" /> },
      { path: '/categories', element: <Categories /> },
      { path: '/add', element: <AddRecipe /> },
      { path: '/recipe/new', element: <RecipeEditor /> },
      { path: '/recipe/:id', element: <RecipePage /> },
      { path: '/recipe/:id/edit', element: <RecipeEditor /> },
      { path: '/companion', element: <ComingSoon feature="companion" /> },
      { path: '/shopping-list', element: <ComingSoon feature="shopping-list" /> },
      { path: '/settings', element: <Settings /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

export function App() {
  return (
    <DiaryProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </DiaryProvider>
  )
}
