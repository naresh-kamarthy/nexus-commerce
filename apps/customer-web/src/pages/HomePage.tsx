import { Link } from "react-router-dom";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Chip from "@mui/material/Chip";
import { ArrowForward, Bolt, LocalShipping, Shield, HeadsetMic, AutoAwesome } from "@mui/icons-material";
import { categories, flashDeals, featured, formatINR, products } from "../data/catalog";
import { ProductCard, ProductMedia } from "../components/ui/ProductCard";
import { SectionHeading, ViewAllLink } from "../components/ui/SectionHeading";

const perks = [
  { icon: <LocalShipping />, title: "Free Express Shipping", sub: "On orders over ₹999" },
  { icon: <Shield />, title: "Buyer Protection", sub: "100% secure payments" },
  { icon: <Bolt />, title: "Flash Deals Daily", sub: "Up to 70% off" },
  { icon: <HeadsetMic />, title: "24×7 Support", sub: "Real humans, always on" },
];

export default function HomePage() {
  return (
    <Box>
      {/* HERO */}
      <Box sx={{
        background: "linear-gradient(120deg, #312e81 0%, #4f46e5 45%, #0d9488 100%)",
        color: "#fff",
        position: "relative",
        overflow: "hidden",
      }}>
        <Box sx={{
          position: "absolute", inset: 0, opacity: 0.15,
          backgroundImage: "radial-gradient(circle at 20% 30%, #fff 0, transparent 40%), radial-gradient(circle at 80% 70%, #fde68a 0, transparent 35%)",
        }} />
        <Container maxWidth="lg" sx={{ py: { xs: 8, md: 14 }, position: "relative" }}>
          <Box sx={{ maxWidth: 640 }}>
            <Chip icon={<AutoAwesome />} label="AI-Powered Marketplace" sx={{ bgcolor: "rgba(255,255,255,.15)", color: "#fff", fontWeight: 600, mb: 3 }} />
            <Typography variant="h2" sx={{ fontSize: { xs: "2.4rem", md: "3.6rem" }, lineHeight: 1.08 }}>
              Shop smarter.
              <br />
              <Box component="span" sx={{ color: "#fde68a" }}>Live better.</Box>
            </Typography>
            <Typography variant="h6" sx={{ mt: 2.5, color: "rgba(255,255,255,.85)", fontWeight: 400, maxWidth: 520 }}>
              50,000+ products from verified sellers, real-time inventory,
              and checkout that never oversells.
            </Typography>
            <Box sx={{ display: "flex", gap: 2, mt: 4, flexWrap: "wrap" }}>
              <Button
                component={Link} to="/products" variant="contained" size="large"
                endIcon={<ArrowForward />}
                sx={{ bgcolor: "#fff", color: "primary.dark", "&:hover": { bgcolor: "#eef2ff" }, fontWeight: 700 }}
              >
                Explore products
              </Button>
              <Button
                component={Link} to="/sell" variant="outlined" size="large"
                sx={{ borderColor: "rgba(255,255,255,.5)", color: "#fff", "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,.1)" } }}
              >
                Become a seller
              </Button>
            </Box>
            <Box sx={{ display: "flex", gap: 4, mt: 6 }}>
              {[["50K+", "Products"], ["12K+", "Sellers"], ["4.8★", "Avg rating"], ["24/7", "Support"]].map(([v, l]) => (
                <Box key={l}>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>{v}</Typography>
                  <Typography variant="caption" sx={{ color: "rgba(255,255,255,.7)" }}>{l}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 9 } }}>
        {/* CATEGORIES */}
        <SectionHeading title="Shop by category" subtitle="Curated collections across every aisle" action={<ViewAllLink to="/products" />} />
        <Grid container spacing={2}>
          {categories.map((c) => (
            <Grid size={{ xs: 6, sm: 4, md: 2 }} key={c.slug}>
              <Card component={Link} to={`/products?category=${c.slug}`} sx={{ textDecoration: "none", height: "100%", "&:hover": { borderColor: "primary.light" } }}>
                <CardContent sx={{ textAlign: "center", py: 3, "&:last-child": { pb: 3 } }}>
                  <Typography sx={{ fontSize: 40, mb: 1 }}>{c.emoji}</Typography>
                  <Typography sx={{ fontWeight: 700 }} variant="body2" >{c.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{c.count.toLocaleString("en-IN")} items</Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* FLASH DEALS */}
        <Box sx={{ mt: 8 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Box sx={{ width: 40, height: 40, borderRadius: 2, bgcolor: "#fef3c7", color: "#d97706", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Bolt />
              </Box>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: "-0.02em" }}>Flash Deals</Typography>
                <Typography variant="caption" color="text.secondary">Ends in 04:32:18 — while stocks last</Typography>
              </Box>
            </Box>
            <ViewAllLink to="/products?sale=1" />
          </Box>
          <Grid container spacing={2}>
            {flashDeals.map((p) => (
              <Grid size={{ xs: 6, sm: 3 }} key={p.id}>
                <ProductCard product={p} />
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* FEATURED */}
        <Box sx={{ mt: 8 }}>
          <SectionHeading title="Featured products" subtitle="Hand-picked by our merchandising team" action={<ViewAllLink to="/products" />} />
          <Grid container spacing={2}>
            {featured.map((p) => (
              <Grid size={{ xs: 6, sm: 4, md: 3 }} key={p.id}>
                <ProductCard product={p} />
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* PROMO BANNER */}
        <Card sx={{ mt: 8, overflow: "hidden", background: "linear-gradient(100deg, #0f172a, #1e293b)", color: "#fff", border: "none" }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", p: { xs: 3, md: 5 }, flexWrap: "wrap", gap: 3 }}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 800 }}>Sell on NexusCommerce</Typography>
              <Typography variant="body1" sx={{ color: "#94a3b8", mt: 1, maxWidth: 480 }}>
                Reach millions of buyers. Zero listing fees, 2-hour payouts, AI-assisted listings.
              </Typography>
            </Box>
            <Button component={Link} to="/sell" variant="contained" size="large" sx={{ bgcolor: "#34d399", color: "#052e16", "&:hover": { bgcolor: "#6ee7b7" }, fontWeight: 700 }}>
              Start selling — it's free
            </Button>
          </Box>
        </Card>

        {/* PERKS */}
        <Grid container spacing={2} sx={{ mt: 6 }}>
          {perks.map((p) => (
            <Grid size={{ xs: 6, md: 3 }} key={p.title}>
              <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start", p: 2.5, borderRadius: 3, border: 1, borderColor: "divider", bgcolor: "#fff", height: "100%" }}>
                <Box sx={{ color: "primary.main", mt: 0.25 }}>{p.icon}</Box>
                <Box>
                  <Typography sx={{ fontWeight: 700 }} variant="body2" >{p.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{p.sub}</Typography>
                </Box>
              </Box>
            </Grid>
          ))}
        </Grid>

        {/* NEW ARRIVALS STRIP */}
        <Box sx={{ mt: 8 }}>
          <SectionHeading title="Just landed" subtitle="New arrivals this week" action={<ViewAllLink to="/products?sort=newest" />} />
          <Box sx={{ display: "flex", gap: 2, overflowX: "auto", pb: 1 }}>
            {products.filter((p) => p.badge === "NEW").map((p) => (
              <Card key={p.id} sx={{ minWidth: 220, maxWidth: 220, flexShrink: 0 }}>
                <ProductMedia hue={p.hue} />
                <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                  <Typography sx={{ fontWeight: 600 }} variant="body2" noWrap>{p.name}</Typography>
                  <Typography variant="body2" sx={{ color: "primary.main", fontWeight: 800, mt: 0.5 }}>
                    {formatINR(p.price)}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
