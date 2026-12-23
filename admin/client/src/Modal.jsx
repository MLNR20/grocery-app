import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

/**
 * A box over the page, open for as long as it is rendered. The browser's own
 * <dialog> keeps the keyboard inside it and gives focus back afterwards.
 *
 * onClose is asked for on the X button, Escape and a click outside; it may
 * ignore the request, such as while something is saving.
 */
function Modal({ title, onClose, children }) {
  const ref = useRef(null)
  // So that selecting text and letting go outside does not close it.
  const pressedOutside = useRef(false)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector('input, select, textarea')?.focus()
    return () => dialog.close()
  }, [])

  function close(event) {
    event.preventDefault()
    onClose()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-0 text-gray-800 shadow-xl backdrop:bg-black/40"
      onCancel={close}
      onKeyDown={(e) => e.key === 'Escape' && close(e)}
      onMouseDown={(e) => {
        pressedOutside.current = e.target === ref.current
      }}
      onClick={(e) => {
        if (pressedOutside.current && e.target === ref.current) close(e)
      }}
    >
      <div className="p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            className="flex size-8 cursor-pointer items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"
            onClick={close}
            aria-label="Close"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export default Modal
