import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // In a production app this would report to an error-tracking service.
    console.error('Waypoint render error:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="stub-card">
          <div className="stub-card__perf" aria-hidden="true" />
          <div className="stub-card__body">
            <span className="eyebrow">Something tore</span>
            <h2 className="stub-card__title">This itinerary hit a snag</h2>
            <p className="planner-status planner-status--hint">
              {this.state.error.message || 'An unexpected error occurred while rendering your trip.'}
            </p>
            <button
              className="btn btn--primary"
              onClick={() => {
                this.setState({ error: null })
                this.props.onReset?.()
              }}
            >
              Start over
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
