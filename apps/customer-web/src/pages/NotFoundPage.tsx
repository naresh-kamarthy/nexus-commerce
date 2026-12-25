import { Link } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { Home } from "@mui/icons-material";

export default function NotFoundPage() {
  return (
    <Box sx={{ textAlign: "center", py: 14 }}>
      <Typography variant="h1" sx={{ fontWeight: 800, fontSize: { xs: "4rem", md: "7rem" }, background: "linear-gradient(90deg,#4f46e5,#0d9488)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
        404
      </Typography>
      <Typography variant="h5" sx={{ fontWeight: 700, mt: 1 }}>Page not found</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mt: 1, mb: 4 }}>
        The page you're looking for doesn't exist or was moved.
      </Typography>
      <Button component={Link} to="/" variant="contained" startIcon={<Home />} sx={{ textTransform: "none", fontWeight: 700 }}>
        Back to home
      </Button>
    </Box>
  );
}
