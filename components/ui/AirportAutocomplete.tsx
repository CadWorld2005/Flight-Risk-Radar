'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { searchAirports, type Airport } from '@/lib/airports'
import { cn } from '@/lib/utils'

interface AirportAutocompleteProps {
  value: string
  onChange: (iata: string) => void
  placeholder?: string
  className?: string
}

export default function AirportAutocomplete({
  value,
  onChange,
  placeholder = 'Airport',
  className,
}: AirportAutocompleteProps) {
  const [inputValue, setInputValue] = useState(value)
  const [results, setResults] = useState<Airport[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [highlightIndex, setHighlightIndex] = useState(-1)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Sync external value changes
  useEffect(() => {
    setInputValue(value)
  }, [value])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleInputChange = useCallback((text: string) => {
    const upper = text.toUpperCase()
    setInputValue(upper)
    setHighlightIndex(-1)

    if (upper.trim().length > 0) {
      const matches = searchAirports(upper, 8)
      setResults(matches)
      setIsOpen(matches.length > 0)
    } else {
      setResults([])
      setIsOpen(false)
    }
  }, [])

  const selectAirport = useCallback(
    (airport: Airport) => {
      setInputValue(airport.iata)
      onChange(airport.iata)
      setIsOpen(false)
      setResults([])
      inputRef.current?.blur()
    },
    [onChange],
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen || results.length === 0) return

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          setHighlightIndex(prev => (prev < results.length - 1 ? prev + 1 : 0))
          break
        case 'ArrowUp':
          e.preventDefault()
          setHighlightIndex(prev => (prev > 0 ? prev - 1 : results.length - 1))
          break
        case 'Enter':
          e.preventDefault()
          if (highlightIndex >= 0 && highlightIndex < results.length) {
            selectAirport(results[highlightIndex])
          }
          break
        case 'Escape':
          setIsOpen(false)
          break
      }
    },
    [isOpen, results, highlightIndex, selectAirport],
  )

  const handleBlur = useCallback(() => {
    // Delay to allow click on dropdown item
    setTimeout(() => {
      if (inputValue.trim().length === 3) {
        onChange(inputValue.trim().toUpperCase())
      }
      setIsOpen(false)
    }, 150)
  }, [inputValue, onChange])

  return (
    <div ref={wrapperRef} className="relative">
      <input
        ref={inputRef}
        type="text"
        className={cn('input py-0.5 px-2 text-xs w-24 uppercase', className)}
        value={inputValue}
        onChange={e => handleInputChange(e.target.value)}
        onFocus={() => {
          if (inputValue.trim().length > 0) {
            const matches = searchAirports(inputValue, 8)
            setResults(matches)
            setIsOpen(matches.length > 0)
          }
        }}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        maxLength={3}
        spellCheck={false}
        autoComplete="off"
        aria-label="Airport code"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        role="combobox"
      />

      {isOpen && results.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 top-full z-50 mt-1 w-72 max-h-64 overflow-y-auto rounded-xl border border-neutral-700 bg-neutral-900 shadow-lg"
        >
          {results.map((airport, idx) => (
            <li
              key={airport.iata}
              role="option"
              aria-selected={idx === highlightIndex}
              className={cn(
                'flex cursor-pointer items-center gap-3 px-3 py-2 text-xs transition-colors',
                idx === highlightIndex
                  ? 'bg-indigo-600/20 text-indigo-300'
                  : 'text-neutral-300 hover:bg-neutral-800',
              )}
              onMouseDown={() => selectAirport(airport)}
              onMouseEnter={() => setHighlightIndex(idx)}
            >
              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-neutral-800 font-mono text-[11px] font-bold text-indigo-400">
                {airport.iata}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-neutral-100">{airport.city}</p>
                <p className="truncate text-[10px] text-neutral-400">
                  {airport.name} · {airport.country}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
