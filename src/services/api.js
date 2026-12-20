
const API_BASE_URL =
  'https://r6xzrvrh69.execute-api.ap-south-1.amazonaws.com'

export async function apiRequest(path, options = {}) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...options.headers
      }
    })
  } catch (error) {
    throw new Error(
      'Could not connect to BlanketRun. Check your internet connection and try again.'
    )
  }

  let data = {}

  try {
    data = await response.json()
  } catch {
    data = {}
  }

  if (!response.ok) {
    throw new Error(
      data.error || `Request failed with status ${response.status}.`
    )
  }

  return data
}

export default apiRequest
