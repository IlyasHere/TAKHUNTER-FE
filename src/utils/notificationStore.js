const NOTIFICATION_STORAGE_KEY = 'eoNotifications:v2'
const MAX_NOTIFICATIONS = 30

export const getStoredNotifications = () => {
  try {
    const items = JSON.parse(localStorage.getItem(NOTIFICATION_STORAGE_KEY)) || []
    return Array.isArray(items) ? items : []
  } catch {
    return []
  }
}

export const addStoredNotification = ({ title, message, tone = 'blue', type = 'info' }) => {
  const notification = {
    id: `${type}-${Date.now()}`,
    title,
    message,
    tone,
    type,
    createdAt: new Date().toISOString(),
  }

  const nextItems = [notification, ...getStoredNotifications()].slice(0, MAX_NOTIFICATIONS)
  localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(nextItems))

  return notification
}

export const clearStoredNotifications = () => {
  localStorage.removeItem(NOTIFICATION_STORAGE_KEY)
}
