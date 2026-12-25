import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Search, ShoppingCartOutlined, FavoriteBorder, PersonOutlined,
  DashboardOutlined, Menu as MenuIcon, Storefront,
} from "@mui/icons-material";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { useAuthStore } from "../../store/auth";
import { useCartStore } from "../../store/cart";
import { useWishlistStore } from "../../store/wishlist";
import { api } from "../../lib/api";
import { categories } from "../../data/catalog";

const navLinkSx = ({ isActive }: { isActive: boolean }) => ({
  color: isActive ? "primary.main" : "text.primary",
  textDecoration: "none",
  fontWeight: isActive ? 700 : 500,
  fontSize: "0.9rem",
  px: 1.5,
  py: 0.5,
  borderRadius: 2,
  "&:hover": { bgcolor: "action.hover" },
});

export function Navbar() {
  const { user, refreshToken, clear } = useAuthStore();
  const cartCount = useCartStore((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishCount = useWishlistStore((s) => s.items.length);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);

  const logout = async () => {
    try {
      if (refreshToken) await api("/v1/auth/logout", { body: { refreshToken }, auth: false });
    } finally {
      clear();
      navigate("/");
    }
  };

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) navigate(`/products?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: "divider", bgcolor: "rgba(255,255,255,0.85)", backdropFilter: "blur(12px)" }}>
      <Toolbar sx={{ gap: 2, maxWidth: 1400, width: "100%", mx: "auto" }}>
        <IconButton onClick={() => setMenuAnchor(document.body)} sx={{ display: { md: "none" } }}>
          <MenuIcon />
        </IconButton>
        <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}>
          {categories.map((c) => (
            <MenuItem key={c.slug} component={Link} to={`/products?category=${c.slug}`} onClick={() => setMenuAnchor(null)}>
              {c.emoji} {c.name}
            </MenuItem>
          ))}
        </Menu>

        <Typography
          component={Link}
          to="/"
          sx={{ fontWeight: 800, fontSize: "1.35rem", color: "primary.main", textDecoration: "none", letterSpacing: "-0.02em", whiteSpace: "nowrap" }}
        >
          Nexus<span style={{ color: "#0d9488" }}>Commerce</span>
        </Typography>

        <Box component="form" onSubmit={onSearch} sx={{
          flexGrow: 1, maxWidth: 560, display: "flex", alignItems: "center",
          bgcolor: "#f1f3f9", borderRadius: 3, px: 2, height: 42,
          "&:focus-within": { boxShadow: "0 0 0 2px rgba(79,70,229,.35)", bgcolor: "#fff" },
          transition: "all .2s",
        }}>
          <Search sx={{ color: "text.secondary", mr: 1 }} />
          <InputBase
            placeholder="Search products, brands and more…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            sx={{ flex: 1, fontSize: "0.9rem" }}
            inputProps={{ "aria-label": "search" }}
          />
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, ml: "auto" }}>
          <IconButton component={Link} to="/wishlist" aria-label="wishlist">
            <Badge badgeContent={wishCount} color="error" invisible={wishCount === 0}>
              <FavoriteBorder />
            </Badge>
          </IconButton>
          <IconButton onClick={openDrawer} aria-label="cart">
            <Badge badgeContent={cartCount} color="primary" invisible={cartCount === 0}>
              <ShoppingCartOutlined />
            </Badge>
          </IconButton>
          {user ? (
            <>
              <Button
                component={Link}
                to="/account"
                startIcon={<PersonOutlined />}
                sx={{ textTransform: "none", color: "text.primary", display: { xs: "none", sm: "inline-flex" } }}
              >
                {user.email.split("@")[0]}
              </Button>
              <Button variant="outlined" size="small" onClick={logout} sx={{ textTransform: "none" }}>
                Logout
              </Button>
            </>
          ) : (
            <Button component={Link} to="/login" variant="contained" startIcon={<PersonOutlined />} sx={{ textTransform: "none" }}>
              Sign in
            </Button>
          )}
        </Box>
      </Toolbar>

      {/* Category strip */}
      <Box sx={{ display: { xs: "none", md: "flex" }, borderTop: 1, borderColor: "divider", bgcolor: "#fff" }}>
        <Box sx={{ display: "flex", gap: 0.5, px: 3, py: 1, maxWidth: 1400, width: "100%", mx: "auto", overflowX: "auto" }}>
          <NavLink to="/products" style={navLinkSx} end>All</NavLink>
          {categories.map((c) => (
            <NavLink key={c.slug} to={`/products?category=${c.slug}`} style={navLinkSx}>
              {c.name}
            </NavLink>
          ))}
          <Box sx={{ flexGrow: 1 }} />
          {user?.role !== "CUSTOMER" && user && (
            <Button component={Link} to="/seller" size="small" startIcon={<Storefront />} sx={{ textTransform: "none", color: "secondary.main" }}>
              Seller Studio
            </Button>
          )}
          {user?.role === "ADMIN" && (
            <Button component={Link} to="/admin" size="small" startIcon={<DashboardOutlined />} sx={{ textTransform: "none", color: "warning.main" }}>
              Admin
            </Button>
          )}
        </Box>
      </Box>
    </AppBar>
  );
}
