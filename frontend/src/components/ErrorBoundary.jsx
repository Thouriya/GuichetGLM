import { Component } from "react";

// Sans ce filet, une erreur JS non interceptée pendant le rendu (ou dans un
// useEffect) fait disparaître TOUTE l'application React, en laissant juste
// le fond de page : c'est le fameux "écran blanc" sans aucun message.
// Avec cet ErrorBoundary, on affiche le message d'erreur à l'écran, ce qui
// permet de diagnostiquer sans avoir besoin d'ouvrir la console.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Erreur interceptée par ErrorBoundary :", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: "2rem", fontFamily: "monospace", whiteSpace: "pre-wrap" }}>
          <h2>Une erreur est survenue dans l'application</h2>
          <p style={{ color: "#b3261e" }}>{String(this.state.error.message || this.state.error)}</p>
          <button onClick={() => this.setState({ error: null })}>Réessayer</button>
          <details style={{ marginTop: "1rem" }}>
            <summary>Détails techniques</summary>
            {this.state.error.stack}
          </details>
        </div>
      );
    }
    return this.props.children;
  }
}
