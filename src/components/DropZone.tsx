import { useCallback, useId, useState } from 'react'

const ACCEPT = 'image/png,image/jpeg,application/pdf'

type DropZoneProps = {
  disabled?: boolean
  onFile: (file: File) => void
}

export function DropZone({ disabled, onFile }: DropZoneProps) {
  const inputId = useId()
  const [dragOver, setDragOver] = useState(false)

  const pickOne = useCallback(
    (list: FileList | null) => {
      if (!list?.length || disabled) return
      const file = list[0]
      onFile(file)
    },
    [disabled, onFile],
  )

  return (
    <div className="w-full max-w-xl mx-auto">
      <input
        id={inputId}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          pickOne(e.target.files)
          e.target.value = ''
        }}
      />
      <label
        htmlFor={inputId}
        onDragEnter={(e) => {
          e.preventDefault()
          if (!disabled) setDragOver(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          if (disabled) return
          pickOne(e.dataTransfer.files)
        }}
        className={[
          'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 transition-colors',
          'focus-within:ring-2 focus-within:ring-violet-500/40 focus-within:ring-offset-2 focus-within:ring-offset-slate-950',
          disabled
            ? 'cursor-not-allowed border-slate-700 bg-slate-900/40 opacity-60'
            : dragOver
              ? 'border-violet-400 bg-violet-500/10'
              : 'border-slate-600 bg-slate-900/50 hover:border-slate-500 hover:bg-slate-900/80',
        ].join(' ')}
        aria-disabled={disabled || undefined}
      >
        <span
          className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-violet-500/15 text-violet-300"
          aria-hidden
        >
          <svg
            className="h-7 w-7"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
            />
          </svg>
        </span>
        <span className="text-lg font-medium text-slate-100">
          Drop a file here or click to browse
        </span>
        <span className="mt-2 max-w-sm text-center text-sm text-slate-400">
          PNG, JPEG, or PDF — compressed in your browser to under 200 KB when
          possible.
        </span>
        <span className="mt-4 text-xs text-slate-500">
          Transparent PNGs are flattened on a white background in the JPEG
          output.
        </span>
      </label>
    </div>
  )
}
