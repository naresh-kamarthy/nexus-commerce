import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import IconButton from "@mui/material/IconButton";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import { DeleteOutlined, ShoppingBagOutlined, ArrowForward } from "@mui/icons-material";
import { useCartStore } from "../store/cart";
import { formatINR, products } from "../data/catalog";
import { QtyStepper } from "../components/ui/QtyStepper";
import { EmptyState } from "../components/ui/EmptyState";

const FREE_SHIP_THRESHOLD = 999;
const SHIP_FEE = 79;

export default function CartPage() {
  const { items, setQty, remove, subtotal, clear } = useCartStore();
  const navigate = useNavigate();
  const [coupon, setCoupon] = useState("");
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  const sub = subtotal();
  const shipping = items.length === 0 || sub >= FREE_SHIP_THRESHOLD ? 0 : SHIP_FEE;
  const total = sub + shipping;
  const shipProgress = Math.min(100, (sub / FREE_SHIP_THRESHOLD) * 100);

  if (items.length === 0) {
    return (
      <Container maxWidth="md" sx={{ py: 10 }}>
        <EmptyState
          icon={<ShoppingBagOutlined sx={{ fontSize: 72, color: "text.disabled" }} />}
          title="Your cart is empty"
          subtitle="Fill it with something wonderful — thousands of products await"
          action={<Button component={Link} to="/products" variant="contained" size="large">Browse products</Button>}
        />
      </Container>
    );
  }

  const applyCoupon = () => {
    if (coupon.trim().toUpperCase() === "WELCOME15") {
      setCouponMsg("15% off applied (demo)");
    } else {
      setCouponMsg("Invalid coupon code");
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 3 }}>Shopping Cart</Typography>

      {/* Free shipping progress */}
      <Card sx={{ mb: 4, bgcolor: "#eef2ff", border: "1px solid #c7d2fe" }}>
        <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 }, display: "flex", alignItems: "center", gap: 2 }}>
          <Typography variant="body2" sx={{ fontWeight: 600,  minWidth: 200 }}>
            {sub >= FREE_SHIP_THRESHOLD ? "🎉 You've unlocked FREE shipping!" : `Add ${formatINR(FREE_SHIP_THRESHOLD - sub)} more for FREE shipping`}
          </Typography>
          <Box sx={{ flexGrow: 1, height: 8, borderRadius: 4, bgcolor: "#c7d2fe", overflow: "hidden" }}>
            <Box sx={{ width: `${shipProgress}%`, height: "100%", bgcolor: "primary.main", borderRadius: 4, transition: "width .4s" }} />
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent sx={{ p: 0 }}>
              {items.map((item, idx) => {
                const p = products.find((x) => x.id === item.productId);
                return (
                  <Box key={item.productId} sx={{ display: "flex", gap: 2.5, p: 2.5, borderBottom: idx < items.length - 1 ? 1 : 0, borderColor: "divider" }}>
                    <Box
                      component={Link} to={`/product/${item.slug}`}
                      sx={{
                        width: 96, height: 96, borderRadius: 2.5, flexShrink: 0,
                        background: `linear-gradient(135deg, hsl(${item.hue} 70% 94%), hsl(${(item.hue + 40) % 360} 65% 88%))`,
                        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, textDecoration: "none",
                      }}
                    >
                      {p ? "📦" : "📦"}
                    </Box>
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography
                        component={Link} to={`/product/${item.slug}`}
                        variant="body1" sx={{ fontWeight: 700, textDecoration: "none", color: "text.primary", "&:hover": { color: "primary.main" } }}
                      >
                        {item.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25, display: "block" }}>
                        {item.inStock ? "In stock" : "Out of stock"}
                      </Typography>
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mt: 1.5 }}>
                        <QtyStepper qty={item.qty} onChange={(q) => setQty(item.productId, q)} />
                        <IconButton onClick={() => remove(item.productId)} sx={{ color: "text.secondary" }}>
                          <DeleteOutlined />
                        </IconButton>
                      </Box>
                    </Box>
                    <Box sx={{ textAlign: "right", minWidth: 90 }}>
                      <Typography variant="h6" sx={{ fontWeight: 800 }}>{formatINR(item.price * item.qty)}</Typography>
                      {item.qty > 1 && (
                        <Typography variant="caption" color="text.secondary">{formatINR(item.price)} each</Typography>
                      )}
                    </Box>
                  </Box>
                );
              })}
            </CardContent>
          </Card>
          <Button variant="text" onClick={clear} sx={{ mt: 2, textTransform: "none", color: "text.secondary" }}>
            Clear cart
          </Button>
        </Grid>

        {/* Summary */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ position: { md: "sticky" }, top: 140 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 2.5 }}>Order Summary</Typography>

              <Box sx={{ display: "flex", gap: 1, mb: 1 }}>
                <TextField
                  placeholder="Coupon code"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                  size="small"
                  fullWidth
                  onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
                />
                <Button variant="outlined" onClick={applyCoupon} sx={{ textTransform: "none", whiteSpace: "nowrap" }}>Apply</Button>
              </Box>
              {couponMsg && (
                <Typography variant="caption" color={couponMsg.includes("applied") ? "success.main" : "error.main"} sx={{ mb: 1, display: "block" }}>
                  {couponMsg}
                </Typography>
              )}
              <Divider sx={{ my: 2 }} />

              {[
                ["Subtotal", formatINR(sub)],
                ["Shipping", shipping === 0 ? "FREE" : formatINR(shipping)],
                ["Tax (GST 18%)", formatINR(Math.round(sub * 0.18))],
              ].map(([k, v]) => (
                <Box key={k} sx={{ display: "flex", justifyContent: "space-between", py: 0.6 }}>
                  <Typography variant="body2" color="text.secondary">{k}</Typography>
                  <Typography sx={{ fontWeight: 600 }} variant="body2" >{v}</Typography>
                </Box>
              ))}
              <Divider sx={{ my: 1.5 }} />
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <Typography sx={{ fontWeight: 800 }} variant="subtitle1" >Total</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: "primary.main" }}>{formatINR(total + Math.round(sub * 0.18))}</Typography>
              </Box>

              <Button
                fullWidth variant="contained" size="large" endIcon={<ArrowForward />}
                onClick={() => navigate("/checkout")}
                sx={{ mt: 3, fontWeight: 700, py: 1.5 }}
              >
                Proceed to Checkout
              </Button>
              <Button component={Link} to="/products" fullWidth sx={{ mt: 1, textTransform: "none" }}>
                ← Continue shopping
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
}
