import { Link, NavLink, useNavigate } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import { useAuthStore } from "../store/auth";
import { api } from "../lib/api";

const linkStyle = ({ isActive }: { isActive: boolean }) => ({
  color: isActive ? "primary.main" : "text.secondary",
  textDecoration: "none",
  fontWeight: isActive ? 600 : 400,
});

export function Navbar() {
  const { user, refreshToken, clear } = useAuthStore();
  const navigate = useNavigate();

  const logout = async () => {
    try {
      if (refreshToken) await api("/v1/auth/logout", { body: { refreshToken }, auth: false });
    } finally {
      clear();
      navigate("/login");
    }
  };

  return (
    <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: "divider" }}>
      <Toolbar sx={{ maxWidth: 1200, width: "100%", mx: "auto" }}>
        <Typography
          component={Link}
          to="/"
          variant="h6"
          sx={{ fontWeight: 800, color: "primary.main", textDecoration: "none", mr: 4 }}
        >
          NexusCommerce
        </Typography>
        <Box sx={{ display: "flex", gap: 2, flexGrow: 1, alignItems: "center" }}>
          <NavLink to="/products" style={linkStyle} className="text-sm">
            Products
          </NavLink>
        </Box>
        {user ? (
          <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
            <Typography variant="body2" color="text.secondary">{user.email}</Typography>
            <Button variant="outlined" size="small" onClick={logout}>Logout</Button>
          </Box>
        ) : (
          <Box sx={{ display: "flex", gap: 1.5 }}>
            <Button component={Link} to="/login" color="inherit">Login</Button>
            <Button component={Link} to="/register" variant="contained">Sign up</Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
}
