/**
 * components/intelligence/FlightTrackMap.tsx
 *
 * Interactive map showing live (or simulated) flight position.
 * Uses Leaflet with a dark tile layer for consistency with the premium dark theme.
 *
 * Client component — dynamically imported with ssr: false on the page.
 */

'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { FlightTrackData, Coordinate } from '@/types'

// ─── Props ──────────────────────────────────────────────────────────────────

interface FlightTrackMapProps {
  trackData: FlightTrackData | null
  origin?: Coordinate
  destination?: Coordinate
  flightNumber?: string
  className?: string
}

// ─── Aircraft SVG icon ──────────────────────────────────────────────────────

function createAircraftIcon(heading: number): L.DivIcon {
  return L.divIcon({
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    html: `
      <div style="transform: rotate(${heading}deg); width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; filter: drop-shadow(0 0 6px rgba(99, 102, 241, 0.6));">
        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="#818cf8" stroke="#4f46e5" stroke-width="1">
          <path d="M12 2L4 20l8-4 8 4L12 2z"/>
        </svg>
      </div>
    `,
  })
}

function createAirportIcon(color: string): L.DivIcon {
  return L.divIcon({
    className: '',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:2px solid #1e1e2e;box-shadow:0 0 8px ${color}55;"></div>`,
  })
}

// ─── Component ──────────────────────────────────────────────────────────────

export function FlightTrackMap({
  trackData,
  origin,
  destination,
  flightNumber,
  className = '',
}: FlightTrackMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const aircraftMarkerRef = useRef<L.Marker | null>(null)
  const routeLineRef = useRef<L.Polyline | null>(null)
  const airportMarkersRef = useRef<L.Marker[]>([])

  // Initialize Leaflet map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return

    const map = L.map(mapRef.current, {
      center: [25, 55],
      zoom: 4,
      zoomControl: false,
      attributionControl: false,
    })

    // Dark tile layer (CartoDB Dark Matter)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 18,
    }).addTo(map)

    // Zoom control bottom-right
    L.control.zoom({ position: 'bottomright' }).addTo(map)

    mapInstanceRef.current = map

    return () => {
      map.remove()
      mapInstanceRef.current = null
    }
  }, [])

  // Update markers when data changes
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    // Clear previous route + airport markers
    if (routeLineRef.current) {
      routeLineRef.current.remove()
      routeLineRef.current = null
    }
    airportMarkersRef.current.forEach((m) => m.remove())
    airportMarkersRef.current = []
    if (aircraftMarkerRef.current) {
      aircraftMarkerRef.current.remove()
      aircraftMarkerRef.current = null
    }

    // Draw route line
    if (origin && destination) {
      routeLineRef.current = L.polyline(
        [
          [origin.lat, origin.lng],
          [destination.lat, destination.lng],
        ],
        {
          color: '#4f46e5',
          weight: 2,
          opacity: 0.4,
          dashArray: '8 6',
        },
      ).addTo(map)

      // Origin / destination markers
      const originMarker = L.marker([origin.lat, origin.lng], { icon: createAirportIcon('#22c55e') })
        .addTo(map)
        .bindTooltip('Origin', { permanent: false, className: 'leaflet-tooltip-dark' })

      const destMarker = L.marker([destination.lat, destination.lng], { icon: createAirportIcon('#f97316') })
        .addTo(map)
        .bindTooltip('Destination', { permanent: false, className: 'leaflet-tooltip-dark' })

      airportMarkersRef.current = [originMarker, destMarker]

      // Fit bounds to show the full route
      const bounds = L.latLngBounds(
        [origin.lat, origin.lng],
        [destination.lat, destination.lng],
      ).pad(0.3)
      map.flyToBounds(bounds, { duration: 1.2 })
    }
  }, [origin, destination])

  // Update aircraft marker
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map || !trackData) return

    const { latitude, longitude, heading, altitude, speed, status } = trackData
    if (latitude === 0 && longitude === 0) return // No position

    // Remove old marker
    if (aircraftMarkerRef.current) {
      aircraftMarkerRef.current.remove()
    }

    const marker = L.marker([latitude, longitude], {
      icon: createAircraftIcon(heading),
    }).addTo(map)

    const label = flightNumber ?? 'Flight'
    marker.bindTooltip(
      `<div style="font-family:monospace;font-size:11px;line-height:1.5">
        <strong>${label}</strong><br/>
        ${status.toUpperCase()}<br/>
        Alt: ${altitude.toLocaleString()} ft<br/>
        Spd: ${speed} kts<br/>
        Hdg: ${heading}°
        ${trackData.isSimulated ? '<br/><em style="color:#f59e0b">Simulated</em>' : ''}
      </div>`,
      { permanent: false, className: 'leaflet-tooltip-dark' },
    )

    aircraftMarkerRef.current = marker

    // Pan smoothly to aircraft
    map.flyTo([latitude, longitude], map.getZoom() < 4 ? 5 : map.getZoom(), {
      duration: 1.2,
    })
  }, [trackData, flightNumber])

  return (
    <div
      ref={mapRef}
      className={`rounded-2xl border border-neutral-800 overflow-hidden ${className}`}
      style={{ minHeight: 400 }}
    />
  )
}
