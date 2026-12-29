import { useEffect } from 'react'
import { api } from './api.js'

/**
 * Tells the server which screen is showing, each time it changes. The app
 * switches screens without loading anything, so the server cannot see this by
 * itself. Only the screen's name and title are sent, never the address, which
 * can hold a reset token.
 */
export function usePageTracking(name, title) {
  useEffect(() => {
    // Tracking must never get in the way of the screen itself.
    api.post('/pages/visit', { name, title }).catch(() => {})
  }, [name, title])
}
