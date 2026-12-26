import React from "react";
import { ErrorState } from "@/components/common/ErrorState";

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container py-16">
          <ErrorState
            message={this.state.message}
            onRetry={() => {
              this.setState({ hasError: false, message: "" });
              window.location.reload();
            }}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
