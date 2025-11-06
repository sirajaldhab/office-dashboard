import { useCallback, useEffect, useState } from 'react'

export default function usePWAInstall(){
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [installed, setInstalled] = useState(false)

  // Detect if running as installed PWA
  useEffect(()=>{
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
    if(isStandalone) setInstalled(true)
  },[])

  useEffect(()=>{
    function onBeforeInstallPrompt(e){
      e.preventDefault()
      setDeferredPrompt(e)
    }
    function onAppInstalled(){
      setInstalled(true)
      setDeferredPrompt(null)
      try{ localStorage.setItem('pwa_installed','1') }catch{}
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)
    try{ if(localStorage.getItem('pwa_installed')==='1') setInstalled(true) }catch{}
    return ()=>{
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onAppInstalled)
    }
  },[])

  const canInstall = !installed

  const install = useCallback(async ()=>{
    // If browser provided the prompt
    if(deferredPrompt){
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if(outcome === 'accepted'){
        setInstalled(true)
        setDeferredPrompt(null)
        try{ localStorage.setItem('pwa_installed','1') }catch{}
      }
      return
    }
    // Fallback guidance for iOS Safari / unsupported
    alert('To install: open browser menu and select "Add to Home Screen" (iOS Safari) or use the install option in your browser.')
  },[deferredPrompt])

  return { canInstall, install }
}
