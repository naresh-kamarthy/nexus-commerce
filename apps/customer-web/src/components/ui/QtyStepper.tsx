import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { Add, Remove } from "@mui/icons-material";

export function QtyStepper({ qty, onChange, size = "medium" }: {
  qty: number;
  onChange: (qty: number) => void;
  size?: "small" | "medium";
}) {
  const h = size === "small" ? 32 : 40;
  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", border: 1, borderColor: "divider", borderRadius: 2, overflow: "hidden", height: h }}>
      <IconButton size="small" onClick={() => onChange(qty - 1)} disabled={qty <= 1} sx={{ borderRadius: 0, width: h, height: h }}>
        <Remove fontSize="small" />
      </IconButton>
      <Typography variant="body2" sx={{ minWidth: 36, textAlign: "center", fontWeight: 700, userSelect: "none" }}>
        {qty}
      </Typography>
      <IconButton size="small" onClick={() => onChange(qty + 1)} sx={{ borderRadius: 0, width: h, height: h }}>
        <Add fontSize="small" />
      </IconButton>
    </Box>
  );
}
