import { Component } from 'react';

/** One broken section never takes the rest of the page down with it. */
export class SectionBoundary extends Component {
  state = { failed: null };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous) {
    if (this.state.failed && previous.watch !== this.props.watch) this.setState({ failed: null });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
