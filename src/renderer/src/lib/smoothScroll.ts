/**
 * Scorrimento morbido e leggero per chat e feed attività: anima solo
 * scrollTop con requestAnimationFrame (nessun layout forzato). Dura al massimo
 * 240 ms, quindi resta breve anche se Windows ha gli effetti di animazione
 * spenti (su questo PC succede: la fluidità richiesta deve vedersi lo stesso).
 */

interface ActiveScroll {
  frame: number
  token: number
}

const activeScrolling = new WeakMap<HTMLElement, ActiveScroll>()
const programmaticUntil = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()
let nextToken = 0

/**
 * Segna uno scorrimento come automatico per qualche istante: gli eventi
 * "scroll" che arrivano subito dopo non devono far credere all'interfaccia
 * che l'utente sia risalito a mano.
 */
function markProgrammatic(element: HTMLElement): void {
  const existing = programmaticUntil.get(element)
  if (existing) {
    clearTimeout(existing)
  }
  programmaticUntil.set(
    element,
    setTimeout(() => {
      programmaticUntil.delete(element)
    }, 80)
  )
}

export function isSmoothScrolling(element: HTMLElement | null): boolean {
  return (
    element !== null &&
    (activeScrolling.has(element) || programmaticUntil.has(element))
  )
}

export function cancelSmoothScroll(element: HTMLElement | null): void {
  if (!element) {
    return
  }
  const active = activeScrolling.get(element)
  if (active) {
    cancelAnimationFrame(active.frame)
    activeScrolling.delete(element)
  }
  const timer = programmaticUntil.get(element)
  if (timer) {
    clearTimeout(timer)
    programmaticUntil.delete(element)
  }
}

export function scrollToBottom(
  element: HTMLElement | null,
  options: { smooth?: boolean; duration?: number } = {}
): void {
  if (!element) {
    return
  }
  const target = Math.max(0, element.scrollHeight - element.clientHeight)
  const start = element.scrollTop
  const distance = target - start

  cancelSmoothScroll(element)

  if (options.smooth === false || Math.abs(distance) < 1) {
    element.scrollTop = target
    markProgrammatic(element)
    return
  }

  const duration =
    options.duration ?? Math.min(240, Math.max(140, Math.abs(distance) * 0.45))
  const token = ++nextToken
  const startedAt = performance.now()

  const step = (now: number): void => {
    const active = activeScrolling.get(element)
    if (!active || active.token !== token) {
      return
    }
    const progress = Math.min(1, (now - startedAt) / duration)
    const eased = 1 - Math.pow(1 - progress, 3)
    element.scrollTop = start + distance * eased
    if (progress < 1) {
      active.frame = requestAnimationFrame(step)
    } else {
      activeScrolling.delete(element)
      element.scrollTop = target
      markProgrammatic(element)
    }
  }

  activeScrolling.set(element, { frame: requestAnimationFrame(step), token })
}
