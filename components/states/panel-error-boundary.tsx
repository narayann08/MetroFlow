"use client"

/**
 * panel-error-boundary.tsx: catches client runtime errors inside heavy widgets
 * (such as Leaflet maps) so one crashing widget never white-screens the whole page.
 */

import { CircleAlert, RotateCw } from "lucide-react"
import { Component, type ReactNode } from "react"

interface Props {
  title: string
  text: string
  tryAgain: string
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class PanelErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div role="alert" className="flex h-full min-h-48 flex-col items-start justify-center gap-3 bg-muted p-6">
        <div className="flex items-center gap-2 font-semibold text-foreground">
          <CircleAlert className="text-warning" aria-hidden />
          <span>{this.props.title}</span>
        </div>
        <p className="max-w-sm text-base text-soft">{this.props.text}</p>
        {/* a file that failed to load stays failed until the page is loaded anew. The address holds what it shows. */}
        <button type="button" className="btn btn-secondary" onClick={() => window.location.reload()}>
          <RotateCw aria-hidden />
          {this.props.tryAgain}
        </button>
      </div>
    )
  }
}
