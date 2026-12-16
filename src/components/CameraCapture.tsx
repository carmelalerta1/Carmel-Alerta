import { useEffect, useRef, useState } from 'react'
import { t } from '../lib/i18n'
import Icon from './Icon'

/**
 * Càmera a pantalla completa amb getUserMedia. Retorna un File amb la foto feta.
 * Si el navegador no la permet (o l'usuari denega el permís) crida onUnavailable
 * perquè el pare faci servir l'input amb capture com a alternativa.
 */
export default function CameraCapture({
  onCapture,
  onClose,
  onUnavailable,
}: {
  onCapture: (f: File) => void
  onClose: () => void
  onUnavailable: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [ready, setReady] = useState(false)

  const stop = () => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop())
    streamRef.current = null
  }

  useEffect(() => {
    let alive = true
    if (typeof navigator.mediaDevices?.getUserMedia !== 'function') {
      onUnavailable()
      return
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false })
      .then((s) => {
        if (!alive) { s.getTracks().forEach((tr) => tr.stop()); return }
        streamRef.current = s
        const v = videoRef.current
        if (v) {
          v.srcObject = s
          v.play().catch(() => {})
        }
      })
      .catch(() => { if (alive) onUnavailable() })
    return () => { alive = false; stop() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shoot = () => {
    const v = videoRef.current
    if (!v || !v.videoWidth) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    c.getContext('2d')!.drawImage(v, 0, 0)
    c.toBlob(
      (b) => {
        if (!b) return
        stop()
        onCapture(new File([b], `foto-${Date.now()}.jpg`, { type: 'image/jpeg' }))
      },
      'image/jpeg',
      0.9,
    )
  }

  return (
    <div className="fixed inset-0 z-[3000] flex flex-col bg-black">
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        onLoadedMetadata={() => setReady(true)}
        className="min-h-0 flex-1 object-cover"
      />
      <div className="flex items-center justify-between px-8 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6">
        <button
          type="button"
          onClick={() => { stop(); onClose() }}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-white"
          aria-label={t('Tanca')}
        >
          <Icon name="close" />
        </button>
        <button
          type="button"
          onClick={shoot}
          disabled={!ready}
          className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-white/30 disabled:opacity-40"
          aria-label={t('Fes una foto')}
        >
          <span className="h-14 w-14 rounded-full bg-white" />
        </button>
        <span className="h-12 w-12" />
      </div>
    </div>
  )
}
