import { Component } from 'react';

export default class ChatErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <aside className="w-full md:w-96 bg-white border-l border-border flex flex-col items-center justify-center p-6 text-center gap-3 shrink-0">
          <p className="text-sm font-medium text-danger">Chat had a problem.</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="btn-secondary text-sm py-1.5 px-3"
          >
            Reload chat
          </button>
        </aside>
      );
    }
    return this.props.children;
  }
}
