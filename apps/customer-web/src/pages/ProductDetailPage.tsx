import { useState } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Rating from "@mui/material/Rating";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import { AddShoppingCart, Favorite, FavoriteBorder, LocalShipping, Shield, AssignmentReturn, Bolt } from "@mui/icons-material";
import { getProduct, getRelated, formatINR } from "../data/catalog";
import { ProductMedia } from "../components/ui/ProductCard";
import { ProductCard } from "../components/ui/ProductCard";
import { QtyStepper } from "../components/ui/QtyStepper";
import { SectionHeading } from "../components/ui/SectionHeading";
import { useCartStore } from "../store/cart";
import { useWishlistStore } from "../store/wishlist";

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const product = slug ? getProduct(slug) : undefined;
  const [qty, setQty] = useState(1);
  const [snack, setSnack] = useState(false);
  const add = useCartStore((s) => s.add);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wished = useWishlistStore((s) => s.has(product?.id ?? ""));
  const toggleWish = useWishlistStore((s) => s.toggle);

  if (!product) return <Navigate to="/products" replace />;

  const related = getRelated(product);
  const discount = product.compareAtPrice ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;

  const onAdd = () => {
    add(product, qty);
    openDrawer();
    setSnack(true);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Breadcrumbs sx={{ mb: 3, fontSize: "0.85rem" }}>
        <Link to="/" style={{ color: "inherit" }}>Home</Link>
        <Link to={`/products?category=${product.category.toLowerCase().replace(/\s+/g, "-")}`} style={{ color: "inherit" }}>{product.category}</Link>
        <Typography color="text.primary">{product.name}</Typography>
      </Breadcrumbs>

      <Grid container spacing={5}>
        {/* Gallery */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ overflow: "hidden" }}>
            <ProductMedia hue={product.hue} tall />
          </Card>
          <Box sx={{ display: "flex", gap: 1.5, mt: 1.5 }}>
            {[0, 1, 2].map((i) => (
              <Card key={i} sx={{ width: 88, overflow: "hidden", cursor: "pointer", "&:hover": { borderColor: "primary.light" } }}>
                <ProductMedia hue={(product.hue + i * 25) % 360} />
              </Card>
            ))}
          </Box>
        </Grid>

        {/* Info */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Typography variant="caption" sx={{ textTransform: "uppercase", letterSpacing: "0.06em", color: "text.secondary", fontWeight: 700 }}>
            {product.brand}
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5, letterSpacing: "-0.02em" }}>{product.name}</Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mt: 1.5 }}>
            <Rating value={product.rating} precision={0.1} readOnly />
            <Typography variant="body2" color="text.secondary">{product.rating} ({product.reviewCount.toLocaleString("en-IN")} reviews)</Typography>
          </Box>

          <Box sx={{ display: "flex", alignItems: "baseline", gap: 2, mt: 3 }}>
            <Typography variant="h3" sx={{ fontWeight: 800, color: "primary.main" }}>{formatINR(product.price)}</Typography>
            {product.compareAtPrice && (
              <>
                <Typography variant="h6" sx={{ color: "text.secondary", textDecoration: "line-through" }}>{formatINR(product.compareAtPrice)}</Typography>
                <Chip label={`${discount}% OFF`} sx={{ bgcolor: "#fef3c7", color: "#b45309", fontWeight: 800 }} />
              </>
            )}
          </Box>

          <Typography variant="body1" color="text.secondary" sx={{ mt: 3, lineHeight: 1.8 }}>
            {product.description}
          </Typography>

          {/* Specs */}
          <Card sx={{ mt: 3 }}>
            <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
              {product.specs.map((s) => (
                <Box key={s.label} sx={{ display: "flex", justifyContent: "space-between", py: 0.75, borderBottom: 1, borderColor: "divider", "&:last-child": { borderBottom: "none" } }}>
                  <Typography variant="body2" color="text.secondary">{s.label}</Typography>
                  <Typography sx={{ fontWeight: 600 }} variant="body2" >{s.value}</Typography>
                </Box>
              ))}
            </CardContent>
          </Card>

          {/* Actions */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, mt: 4, flexWrap: "wrap" }}>
            <QtyStepper qty={qty} onChange={setQty} />
            <Button
              variant="contained" size="large" startIcon={<AddShoppingCart />}
              disabled={!product.inStock}
              onClick={onAdd}
              sx={{ flexGrow: 1, minWidth: 220, fontWeight: 700 }}
            >
              {product.inStock ? "Add to Cart" : "Out of Stock"}
            </Button>
            <IconButton
              onClick={() => toggleWish({ productId: product.id, slug: product.slug, name: product.name, price: product.price, hue: product.hue })}
              sx={{ border: 1, borderColor: wished ? "error.main" : "divider", color: wished ? "error.main" : "text.secondary", width: 48, height: 48 }}
            >
              {wished ? <Favorite /> : <FavoriteBorder />}
            </IconButton>
          </Box>

          {/* Trust */}
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 1.5, mt: 4 }}>
            {[
              { icon: <LocalShipping fontSize="small" />, t: "Free shipping", s: "Over ₹999" },
              { icon: <Shield fontSize="small" />, t: "Secure payment", s: "256-bit SSL" },
              { icon: <AssignmentReturn fontSize="small" />, t: "Easy returns", s: "7-day policy" },
            ].map((x) => (
              <Box key={x.t} sx={{ display: "flex", gap: 1, alignItems: "center", p: 1.5, borderRadius: 2, bgcolor: "#f6f7fb" }}>
                <Box sx={{ color: "primary.main" }}>{x.icon}</Box>
                <Box>
                  <Typography sx={{ fontWeight: 700, display: "block" }} variant="caption">{x.t}</Typography>
                  <Typography variant="caption" color="text.secondary">{x.s}</Typography>
                </Box>
              </Box>
            ))}
          </Box>

          {product.inStock && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 3, color: "success.main" }}>
              <Bolt fontSize="small" />
              <Typography sx={{ fontWeight: 600 }} variant="body2" >In stock — ships within 24 hours</Typography>
            </Box>
          )}
        </Grid>
      </Grid>

      {/* RELATED */}
      {related.length > 0 && (
        <Box sx={{ mt: 8 }}>
          <SectionHeading title="You may also like" />
          <Grid container spacing={2}>
            {related.map((p) => (
              <Grid size={{ xs: 6, sm: 4, md: 3 }} key={p.id}>
                <ProductCard product={p} />
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      <Snackbar open={snack} autoHideDuration={2500} onClose={() => setSnack(false)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert severity="success" variant="filled" sx={{ borderRadius: 2 }}>Added to cart</Alert>
      </Snackbar>
    </Container>
  );
}
