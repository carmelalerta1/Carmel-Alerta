import { useEffect, useState } from 'react'

/** Registra el service worker (només en producció i fora de la vista prèvia). */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD || import.meta.env.VITE_PREVIEW) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => { /* sense mode offline */ })
  })
}

interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallEvent | null = null
const listeners = new Set<() => void>()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallEvent
    listeners.forEach((l) => l())
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    listeners.forEach((l) => l())
  })
}

export const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true)

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !('MSStream' in window)

/** Estat de la instal·lació: pots instal·lar-la amb un toc, o bé cal fer-ho a mà (iOS). */
export function useInstall() {
  const [, bump] = useState(0)
  useEffect(() => {
    const l = () => bump((n) => n + 1)
    listeners.add(l)
    return () => { listeners.delete(l) }
  }, [])
  const installed = isStandalone()
  return {
    installed,
    canPrompt: !!deferred && !installed,
    manualIOS: !installed && !deferred && isIOS(),
    async install() {
      if (!deferred) return
      await deferred.prompt()
      await deferred.userChoice.catch(() => null)
      deferred = null
      bump((n) => n + 1)
    },
  }
}

export const notificationsSupported = () => typeof Notification !== 'undefined'

/** Mostra un avís del sistema (si l'usuari ho ha permès). */
export async function systemNotify(title: string, body: string, url: string, tag?: string) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(title, { body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', tag, data: { url } })
    else new Notification(title, { body, icon: '/icons/icon-192.png' })
  } catch { /* res */ }
}
