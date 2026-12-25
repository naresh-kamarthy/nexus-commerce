import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stepper from "@mui/material/Stepper";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import TextField from "@mui/material/TextField";
import Grid from "@mui/material/Grid";
import Divider from "@mui/material/Divider";
import Chip from "@mui/material/Chip";
import { CheckCircle, Lock } from "@mui/icons-material";
import { useCartStore } from "../store/cart";
import { formatINR } from "../data/catalog";
import { useAuthStore } from "../store/auth";

const steps = ["Address", "Payment", "Review"];

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCartStore();
  const user = useAuthStore((s) => s.user);
  const [step, setStep] = useState(0);
  const [placed, setPlaced] = useState(false);
  const [orderId] = useState(() => `NC-${Math.floor(100000 + Math.random() * 900000)}`);

  if (items.length === 0 && !placed) return <Navigate to="/cart" replace />;

  const sub = subtotal();
  const shipping = sub >= 999 ? 0 : 79;
  const tax = Math.round(sub * 0.18);
  const total = sub + shipping + tax;

  const placeOrder = () => {
    // Phase 5/7: POST /v1/orders -> saga. For now simulate success.
    setPlaced(true);
    clear();
  };

  if (placed) {
    return (
      <Container maxWidth="sm" sx={{ py: 10, textAlign: "center" }}>
        <CheckCircle sx={{ fontSize: 80, color: "success.main" }} />
        <Typography variant="h4" sx={{ fontWeight: 800, mt: 2 }}>Order placed!</Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
          Order <strong>{orderId}</strong> confirmed. You'll receive updates via notification center.
        </Typography>
        <Box sx={{ display: "flex", gap: 2, justifyContent: "center", mt: 4 }}>
          <Button component={Link} to="/products" variant="contained">Continue shopping</Button>
          <Button component={Link} to="/account" variant="outlined">Track order</Button>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 3 }}>Checkout</Typography>
      <Stepper activeStep={step} sx={{ mb: 5, maxWidth: 640 }}>
        {steps.map((s) => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}
      </Stepper>

      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 8 }}>
          {step === 0 && (
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Delivery Address</Typography>
                <Grid container spacing={2}>
                  {[
                    ["fullName", "Full name", user?.email ?? ""],
                    ["phone", "Phone", "+91 98XXX XXXXX"],
                    ["line1", "Address line 1", "House no., street, area"],
                    ["city", "City", "City"],
                    ["state", "State", "State"],
                    ["pincode", "PIN code", "6-digit PIN"],
                  ].map(([name, label, ph]) => (
                    <Grid size={{ xs: 12, sm: name === "fullName" || name === "phone" || name === "line1" ? 12 : 6 }} key={name}>
                      <TextField label={label} placeholder={ph} fullWidth required />
                    </Grid>
                  ))}
                </Grid>
                <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 3 }}>
                  <Button variant="contained" onClick={() => setStep(1)} sx={{ fontWeight: 700 }}>Deliver here →</Button>
                </Box>
              </CardContent>
            </Card>
          )}

          {step === 1 && (
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Payment Method</Typography>
                <RadioGroup defaultValue="upi">
                  {[
                    ["upi", "UPI", "GPay, PhonePe, Paytm — instant"],
                    ["card", "Credit / Debit Card", "Visa, Mastercard, RuPay"],
                    ["netbanking", "Net Banking", "All major banks"],
                    ["cod", "Cash on Delivery", "Pay when it arrives"],
                  ].map(([v, t, s]) => (
                    <Card key={v} variant="outlined" sx={{ mb: 1.5, "&:has(input:checked)": { borderColor: "primary.main", bgcolor: "#eef2ff" } }}>
                      <FormControlLabel
                        value={v}
                        control={<Radio />}
                        label={
                          <Box>
                            <Typography sx={{ fontWeight: 700 }} variant="body2" >{t}</Typography>
                            <Typography variant="caption" color="text.secondary">{s}</Typography>
                          </Box>
                        }
                        sx={{ width: "100%", m: 0, p: 2 }}
                      />
                    </Card>
                  ))}
                </RadioGroup>
                <Box sx={{ display: "flex", justifyContent: "space-between", mt: 2 }}>
                  <Button onClick={() => setStep(0)} sx={{ textTransform: "none" }}>← Back</Button>
                  <Button variant="contained" onClick={() => setStep(2)} sx={{ fontWeight: 700 }}>Continue →</Button>
                </Box>
              </CardContent>
            </Card>
          )}

          {step === 2 && (
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Review & Place Order</Typography>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", p: 2, borderRadius: 2, bgcolor: "#f6f7fb", mb: 2 }}>
                  <Box>
                    <Typography sx={{ fontWeight: 700 }} variant="body2" >Deliver to: {user?.email}</Typography>
                    <Typography variant="caption" color="text.secondary">Payment: UPI</Typography>
                  </Box>
                  <Button size="small" sx={{ textTransform: "none" }} onClick={() => setStep(0)}>Edit</Button>
                </Box>
                {items.map((i) => (
                  <Box key={i.productId} sx={{ display: "flex", justifyContent: "space-between", py: 1 }}>
                    <Typography variant="body2" color="text.secondary">{i.name} × {i.qty}</Typography>
                    <Typography sx={{ fontWeight: 600 }} variant="body2" >{formatINR(i.price * i.qty)}</Typography>
                  </Box>
                ))}
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 3, p: 1.5, borderRadius: 2, bgcolor: "#ecfdf5", color: "#065f46" }}>
                  <Lock fontSize="small" />
                  <Typography sx={{ fontWeight: 600 }} variant="caption" >256-bit encrypted • Razorpay test mode • Saga-protected checkout</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", mt: 3 }}>
                  <Button onClick={() => setStep(1)} sx={{ textTransform: "none" }}>← Back</Button>
                  <Button variant="contained" size="large" onClick={placeOrder} sx={{ fontWeight: 700, px: 4 }}>
                    Place Order • {formatINR(total + tax)}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}
        </Grid>

        {/* Summary */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ position: { md: "sticky" }, top: 140 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Summary</Typography>
              <Box sx={{ maxHeight: 220, overflowY: "auto", mb: 2 }}>
                {items.map((i) => (
                  <Box key={i.productId} sx={{ display: "flex", justifyContent: "space-between", py: 0.75 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ pr: 2 }}>{i.name} ×{i.qty}</Typography>
                    <Typography sx={{ fontWeight: 600 }} variant="body2" >{formatINR(i.price * i.qty)}</Typography>
                  </Box>
                ))}
              </Box>
              <Divider sx={{ my: 1.5 }} />
              {[
                ["Subtotal", formatINR(sub)],
                ["Shipping", shipping === 0 ? "FREE" : formatINR(shipping)],
                ["GST (18%)", formatINR(tax)],
              ].map(([k, v]) => (
                <Box key={k} sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
                  <Typography variant="body2" color="text.secondary">{k}</Typography>
                  <Typography sx={{ fontWeight: 600 }} variant="body2" >{v}</Typography>
                </Box>
              ))}
              <Divider sx={{ my: 1.5 }} />
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography sx={{ fontWeight: 800 }} >Total</Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: "primary.main" }}>{formatINR(total + tax)}</Typography>
              </Box>
              <Chip icon={<Lock sx={{ fontSize: 14 }} />} label="Payments secured by Razorpay" size="small" sx={{ mt: 2, width: "100%" }} variant="outlined" />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
}
