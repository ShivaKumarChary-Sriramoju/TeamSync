import { Component } from 'react';
import { Link } from 'react-router-dom';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-soft-bg flex items-center justify-center p-6 text-center">
          <div className="card max-w-md w-full space-y-4">
            <h2 className="text-xl font-bold text-danger">Something went wrong</h2>
            <p className="text-sm text-text-muted">
              {this.state.error?.message || 'An unexpected error occurred.'}
            </p>
            <Link
              to="/"
              onClick={() => this.setState({ hasError: false, error: null })}
              className="btn-primary inline-block w-full"
            >
              Return to Workspaces
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
