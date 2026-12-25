import { useState } from "react";
import { Link } from "react-router-dom";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Avatar from "@mui/material/Avatar";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import { Person, ShoppingBag, LocationOn, Favorite, Receipt } from "@mui/icons-material";
import { useAuthStore } from "../store/auth";

export default function AccountPage() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState(0);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Profile header */}
      <Card sx={{ mb: 3, overflow: "hidden" }}>
        <Box sx={{ height: 120, background: "linear-gradient(100deg, #312e81, #4f46e5, #0d9488)" }} />
        <CardContent sx={{ display: "flex", alignItems: "flex-end", gap: 3, pt: 0, pb: 3 }}>
          <Avatar sx={{ width: 88, height: 88, bgcolor: "primary.main", fontSize: 32, fontWeight: 800, border: 4, borderColor: "#fff", mt: -5 }}>
            {user?.email?.[0]?.toUpperCase()}
          </Avatar>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>{user?.email}</Typography>
            <Box sx={{ display: "flex", gap: 1, mt: 0.5 }}>
              <Chip label={user?.role} size="small" color="primary" variant="outlined" sx={{ fontWeight: 700 }} />
              <Chip label="Verified" size="small" color="success" variant="outlined" />
            </Box>
          </Box>
          <Button variant="outlined" size="small" sx={{ textTransform: "none" }}>Edit profile</Button>
        </CardContent>
      </Card>

      <Box sx={{ display: "flex", gap: 4, alignItems: "flex-start", flexWrap: "wrap" }}>
        {/* Side nav */}
        <Card sx={{ width: { xs: "100%", md: 240 }, flexShrink: 0 }}>
          <Tabs
            orientation="vertical"
            value={tab}
            onChange={(_, v) => setTab(v)}
            sx={{ borderRight: 0, "& .MuiTab-root": { alignItems: "flex-start", textTransform: "none", fontWeight: 600, py: 1.75 } }}
          >
            {[
              { icon: <Person fontSize="small" />, label: "Profile" },
              { icon: <ShoppingBag fontSize="small" />, label: "My Orders" },
              { icon: <LocationOn fontSize="small" />, label: "Addresses" },
              { icon: <Favorite fontSize="small" />, label: "Wishlist" },
              { icon: <Receipt fontSize="small" />, label: "Invoices" },
            ].map((t) => (
              <Tab key={t.label} icon={t.icon} iconPosition="start" label={t.label} />
            ))}
          </Tabs>
        </Card>

        {/* Content */}
        <Card sx={{ flexGrow: 1, minWidth: 0 }}>
          <CardContent sx={{ p: 3 }}>
            {tab === 0 && (
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Personal Information</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, maxWidth: 560 }}>
                  <TextField label="Full name" defaultValue={user?.email?.split("@")[0]} fullWidth />
                  <TextField label="Email" defaultValue={user?.email} fullWidth disabled />
                  <TextField label="Phone" placeholder="+91 98XXX XXXXX" fullWidth />
                  <TextField label="Date of birth" type="date" fullWidth slotProps={{ inputLabel: { shrink: true } }} />
                </Box>
                <Button variant="contained" sx={{ mt: 3, textTransform: "none", fontWeight: 700 }}>Save changes</Button>
              </Box>
            )}
            {tab === 1 && (
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Order History</Typography>
                <Box sx={{ textAlign: "center", py: 6 }}>
                  <ShoppingBag sx={{ fontSize: 56, color: "text.disabled" }} />
                  <Typography variant="body1" color="text.secondary" sx={{ mt: 1.5 }}>
                    No orders yet — your saga-protected orders will appear here.
                  </Typography>
                  <Button component={Link} to="/products" variant="contained" sx={{ mt: 2, textTransform: "none" }}>Start shopping</Button>
                </Box>
              </Box>
            )}
            {tab === 2 && (
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Saved Addresses</Typography>
                <Box sx={{ textAlign: "center", py: 6 }}>
                  <LocationOn sx={{ fontSize: 56, color: "text.disabled" }} />
                  <Typography variant="body1" color="text.secondary" sx={{ mt: 1.5 }}>No saved addresses yet.</Typography>
                  <Button variant="outlined" sx={{ mt: 2, textTransform: "none" }}>+ Add address</Button>
                </Box>
              </Box>
            )}
            {tab === 3 && (
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Wishlist</Typography>
                <Box sx={{ textAlign: "center", py: 6 }}>
                  <Favorite sx={{ fontSize: 56, color: "text.disabled" }} />
                  <Typography variant="body1" color="text.secondary" sx={{ mt: 1.5 }}>Items you heart will show up here.</Typography>
                  <Button component={Link} to="/wishlist" variant="outlined" sx={{ mt: 2, textTransform: "none" }}>Open wishlist</Button>
                </Box>
              </Box>
            )}
            {tab === 4 && (
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Invoices & GST</Typography>
                <Divider sx={{ mb: 2 }} />
                <Typography variant="body2" color="text.secondary">GST invoices are generated automatically after successful delivery.</Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
}
