import { Link } from "react-router-dom";
import { Facebook, Instagram, Twitter, YouTube, Payment, LocalShipping, SupportAgent, VerifiedUser } from "@mui/icons-material";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Divider from "@mui/material/Divider";

const cols = [
  {
    title: "Shop",
    links: [
      { label: "Electronics", to: "/products?category=electronics" },
      { label: "Fashion", to: "/products?category=fashion" },
      { label: "Home & Living", to: "/products?category=home-living" },
      { label: "Beauty", to: "/products?category=beauty" },
      { label: "Flash Deals", to: "/products?sale=1" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", to: "/about" },
      { label: "Careers", to: "/careers" },
      { label: "Press", to: "/press" },
      { label: "Blog", to: "/blog" },
      { label: "Sustainability", to: "/sustainability" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help Center", to: "/help" },
      { label: "Track Order", to: "/track" },
      { label: "Returns & Refunds", to: "/returns" },
      { label: "Shipping Info", to: "/shipping" },
      { label: "Contact Us", to: "/contact" },
    ],
  },
  {
    title: "For Sellers",
    links: [
      { label: "Sell on Nexus", to: "/sell" },
      { label: "Seller Handbook", to: "/seller-guide" },
      { label: "Pricing", to: "/pricing" },
      { label: "Seller Support", to: "/seller-support" },
    ],
  },
];

const trust = [
  { icon: <LocalShipping />, label: "Free shipping ₹999+" },
  { icon: <VerifiedUser />, label: "Buyer protection" },
  { icon: <SupportAgent />, label: "24×7 support" },
  { icon: <Payment />, label: "Secure payments" },
];

export function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: "#0f172a", color: "#cbd5e1", mt: 10 }}>
      {/* Trust strip */}
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,1fr)", md: "repeat(4,1fr)" }, gap: 3 }}>
          {trust.map((t) => (
            <Box key={t.label} sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Box sx={{ color: "#818cf8", display: "flex" }}>{t.icon}</Box>
              <Typography sx={{ fontWeight: 600 }} variant="body2" >{t.label}</Typography>
            </Box>
          ))}
        </Box>
      </Container>
      <Divider sx={{ borderColor: "#1e293b" }} />
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "2fr 1fr 1fr 1fr 1fr" }, gap: 4 }}>
          <Box>
            <Typography variant="h6" sx={{ color: "#fff", fontWeight: 800, mb: 1.5 }}>
              Nexus<span style={{ color: "#34d399" }}>Commerce</span>
            </Typography>
            <Typography variant="body2" sx={{ maxWidth: 280, mb: 2 }}>
              India's intelligent multi-vendor marketplace — AI-powered discovery, real-time
              inventory and seamless checkout.
            </Typography>
            <Box sx={{ display: "flex", gap: 1 }}>
              {[Facebook, Instagram, Twitter, YouTube].map((Icon, i) => (
                <IconButton key={i} size="small" sx={{ color: "#94a3b8", "&:hover": { color: "#fff" } }}>
                  <Icon fontSize="small" />
                </IconButton>
              ))}
            </Box>
          </Box>
          {cols.map((col) => (
            <Box key={col.title}>
              <Typography variant="subtitle2" sx={{ color: "#fff", fontWeight: 700, mb: 1.5, textTransform: "uppercase", letterSpacing: "0.06em", fontSize: "0.72rem" }}>
                {col.title}
              </Typography>
              {col.links.map((l) => (
                <Typography
                  key={l.label}
                  component={Link}
                  to={l.to}
                  variant="body2"
                  sx={{ display: "block", py: 0.4, color: "#94a3b8", textDecoration: "none", "&:hover": { color: "#fff" } }}
                >
                  {l.label}
                </Typography>
              ))}
            </Box>
          ))}
        </Box>
      </Container>
      <Divider sx={{ borderColor: "#1e293b" }} />
      <Container maxWidth="lg" sx={{ py: 3, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
        <Typography variant="caption">© {new Date().getFullYear()} NexusCommerce. All rights reserved.</Typography>
        <Typography variant="caption">UPI · Cards · NetBanking · Wallets · COD</Typography>
      </Container>
    </Box>
  );
}
