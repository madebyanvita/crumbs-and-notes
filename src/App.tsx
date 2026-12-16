import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { DiaryProvider } from './state/DiaryContext'
import { ToastProvider } from './components/Toast'
import { Layout } from './components/Layout'
import { Cover } from './pages/Cover'
import { Library } from './pages/Library'
import { DiaryBook } from './pages/DiaryBook'
import { RecipePage } from './pages/RecipePage'
import { RecipeEditor } from './pages/RecipeEditor'
import { AddRecipe } from './pages/AddRecipe'
import { PhotoImport } from './pages/PhotoImport'
import { ComingSoon } from './pages/ComingSoon'
import { Settings } from './pages/Settings'
import { ShoppingList } from './pages/ShoppingList'
import { SharedRecipe } from './pages/SharedRecipe'
import { NotFound } from './pages/NotFound'

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Cover /> },
      { path: '/diary', element: <DiaryBook /> },
      { path: '/diary/pages', element: <Library /> },
      { path: '/diary/book', element: <Navigate to="/diary" replace /> },
      // Favourites is now a filter in My Diary, and categories are managed in Settings.
      { path: '/favourites', element: <Navigate to="/diary/pages?favourites=1" replace /> },
      { path: '/categories', element: <Navigate to={{ pathname: '/settings', hash: '#categories' }} replace /> },
      { path: '/add', element: <AddRecipe /> },
      { path: '/add/photo', element: <PhotoImport /> },
      { path: '/recipe/new', element: <RecipeEditor /> },
      { path: '/recipe/:id', element: <RecipePage /> },
      { path: '/recipe/:id/edit', element: <RecipeEditor /> },
      { path: '/companion', element: <ComingSoon feature="companion" /> },
      { path: '/shopping-list', element: <ShoppingList /> },
      { path: '/shared', element: <SharedRecipe /> },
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
