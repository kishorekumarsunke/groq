import React from "react";
import Chatbot from "./components/Chatbot";

function App() {
  return (
    <div>
      <h1 style={{ padding: 24 }}>My React Website</h1>
      <p style={{ padding: 24 }}>Welcome to my site. Click the chat button below!</p>
      <Chatbot />
    </div>
  );
}

export default App;
