import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import SparkleLayer from '../common/SparkleLayer'

export default function PublicLayout() {
  const { hash, pathname } = useLocation()
  // React Router does not scroll to #anchors by itself, so do it here.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
    else window.scrollTo(0, 0)
  }, [hash, pathname])
  return (
    <div className="app-ambient-bg relative flex min-h-screen flex-col">
      <SparkleLayer dense />
      <div className="handloom-ribbon h-1 w-full" aria-hidden="true" />
      <Navbar />
      <main key={pathname} className="page-enter relative z-20 flex-1">
        <Outlet />
      </main>
    </div>
  )
}
