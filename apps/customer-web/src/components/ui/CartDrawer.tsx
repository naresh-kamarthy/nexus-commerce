import Drawer from "@mui/material/Drawer";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import { Close, DeleteOutlined, ShoppingBagOutlined } from "@mui/icons-material";
import { Link } from "react-router-dom";
import { useCartStore } from "../../store/cart";
import { formatINR } from "../../data/catalog";
import { QtyStepper } from "./QtyStepper";
import { EmptyState } from "./EmptyState";

function hueEmoji(slug: string): string {
  const map: Record<string, string> = {
    headphones: "🎧", keyboard: "⌨️", watch: "⌚", speaker: "🔊", "action-cam": "📷",
    jacket: "🧥", sneakers: "👟", coat: "🧥", chair: "🪑", lamp: "💡",
    perfume: "🌹", serum: "🧴", shoes: "👟", "yoga-mat": "🧘", coffee: "☕", honey: "🍯",
  };
  for (const [k, v] of Object.entries(map)) if (slug.includes(k)) return v;
  return "📦";
}

export function CartDrawer() {
  const { items, drawerOpen, closeDrawer, setQty, remove, subtotal, count } = useCartStore();

  return (
    <Drawer anchor="right" open={drawerOpen} onClose={closeDrawer} slotProps={{ paper: { sx: { width: { xs: "100%", sm: 420 }, p: 0 } } }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 3, py: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>
          Your Cart <Box component="span" sx={{ color: "text.secondary", fontWeight: 500 }}>({count()})</Box>
        </Typography>
        <IconButton onClick={closeDrawer}><Close /></IconButton>
      </Box>
      <Divider />

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBagOutlined sx={{ fontSize: 64, color: "text.disabled" }} />}
          title="Your cart is empty"
          subtitle="Discover products you'll love"
          action={<Button component={Link} to="/products" variant="contained" onClick={closeDrawer}>Start shopping</Button>}
        />
      ) : (
        <>
          <Box sx={{ flexGrow: 1, overflowY: "auto", px: 3, py: 2 }}>
            {items.map((item) => (
              <Box key={item.productId} sx={{ display: "flex", gap: 2, py: 2, borderBottom: 1, borderColor: "divider" }}>
                <Box
                  sx={{
                    width: 72, height: 72, borderRadius: 2, flexShrink: 0,
                    background: `linear-gradient(135deg, hsl(${item.hue} 70% 94%), hsl(${(item.hue + 40) % 360} 65% 88%))`,
                    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28,
                  }}
                >
                  {hueEmoji(item.slug)}
                </Box>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600 }} variant="body2" noWrap>{item.name}</Typography>
                  <Typography variant="body2" sx={{ color: "primary.main", fontWeight: 700, mt: 0.25 }}>
                    {formatINR(item.price)}
                  </Typography>
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mt: 1 }}>
                    <QtyStepper size="small" qty={item.qty} onChange={(q) => setQty(item.productId, q)} />
                    <IconButton size="small" onClick={() => remove(item.productId)} sx={{ color: "text.secondary" }}>
                      <DeleteOutlined fontSize="small" />
                    </IconButton>
                  </Box>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 700,  alignSelf: "flex-start" }}>
                  {formatINR(item.price * item.qty)}
                </Typography>
              </Box>
            ))}
          </Box>
          <Divider />
          <Box sx={{ px: 3, py: 2.5 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
              <Typography variant="body2" color="text.secondary">Subtotal</Typography>
              <Typography sx={{ fontWeight: 700 }} variant="body1" >{formatINR(subtotal())}</Typography>
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: "block" }}>
              Shipping & taxes calculated at checkout
            </Typography>
            <Button
              component={Link}
              to="/cart"
              variant="outlined"
              fullWidth
              onClick={closeDrawer}
              sx={{ mb: 1.5, textTransform: "none", fontWeight: 600 }}
            >
              View Cart
            </Button>
            <Button
              component={Link}
              to="/checkout"
              variant="contained"
              fullWidth
              onClick={closeDrawer}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              Proceed to Checkout
            </Button>
          </Box>
        </>
      )}
    </Drawer>
  );
}
