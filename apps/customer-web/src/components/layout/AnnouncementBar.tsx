import { LocalShipping, CardGiftcard } from "@mui/icons-material";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

const msgs = [
  { icon: <LocalShipping fontSize="inherit" />, text: "Free shipping on orders over ₹999" },
  { icon: <CardGiftcard fontSize="inherit" />, text: "Flat 15% off your first order — code WELCOME15" },
  { icon: <LocalShipping fontSize="inherit" />, text: "Easy 7-day returns on all orders" },
];

export function AnnouncementBar() {
  return (
    <Box
      sx={{
        bgcolor: "primary.dark",
        color: "primary.contrastText",
        overflow: "hidden",
        whiteSpace: "nowrap",
      }}
    >
      <Box
        sx={{
          display: "inline-flex",
          gap: 8,
          px: 2,
          py: 0.75,
          animation: "marquee 28s linear infinite",
          "@keyframes marquee": {
            "0%": { transform: "translateX(0)" },
            "100%": { transform: "translateX(-50%)" },
          },
        }}
      >
        {[...msgs, ...msgs].map((m, i) => (
          <Typography key={i} variant="caption" sx={{ display: "flex", alignItems: "center", gap: 0.75, fontWeight: 600 }}>
            {m.icon} {m.text}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}
