import { handleExtract } from '../server/handleExtract.js'

/**
 * POST /api/extract-recipe: read a recipe from a photo.
 * All the logic lives in /server so it can be shared with the local dev server.
 */
export function POST(request: Request): Promise<Response> {
  return handleExtract(request)
}
