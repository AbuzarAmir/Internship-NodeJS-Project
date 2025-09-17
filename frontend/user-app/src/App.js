import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/login";
import Register from "./components/register";
import Home from "./components/home";
import ProtectedRoute from "./protectedRoute"; 

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={
          localStorage.getItem("token") ? <Navigate to="/home" /> : <Login />
        } />
        <Route path="/register" element={
          localStorage.getItem("token") ? <Navigate to="/home" /> : <Register />
        } />

        <Route path="/home" element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;
