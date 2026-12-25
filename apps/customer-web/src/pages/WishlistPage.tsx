import { Link } from "react-router-dom";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import IconButton from "@mui/material/IconButton";
import Rating from "@mui/material/Rating";
import { Favorite, FavoriteBorder, AddShoppingCart, DeleteOutlined } from "@mui/icons-material";
import { useWishlistStore } from "../store/wishlist";
import { useCartStore } from "../store/cart";
import { getProduct, formatINR, products } from "../data/catalog";
import { EmptyState } from "../components/ui/EmptyState";

export default function WishlistPage() {
  const { items, toggle } = useWishlistStore();
  const add = useCartStore((s) => s.add);
  const openDrawer = useCartStore((s) => s.openDrawer);

  const moveAllToCart = () => {
    items.forEach((w) => {
      const p = getProduct(w.slug) ?? products.find((x) => x.id === w.productId);
      if (p) add(p);
    });
    openDrawer();
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>
          My Wishlist <Box component="span" sx={{ color: "text.secondary", fontWeight: 500 }}>({items.length})</Box>
        </Typography>
        {items.length > 0 && (
          <Button variant="outlined" startIcon={<AddShoppingCart />} onClick={moveAllToCart} sx={{ textTransform: "none", fontWeight: 600 }}>
            Move all to cart
          </Button>
        )}
      </Box>

      {items.length === 0 ? (
        <EmptyState
          icon={<FavoriteBorder sx={{ fontSize: 72, color: "text.disabled" }} />}
          title="Nothing saved yet"
          subtitle="Tap the heart on any product to save it for later"
          action={<Button component={Link} to="/products" variant="contained">Discover products</Button>}
        />
      ) : (
        <Grid container spacing={2}>
          {items.map((w) => {
            const p = getProduct(w.slug);
            return (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={w.productId}>
                <Card sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
                  <Box
                    sx={{
                      height: 160, borderRadius: "16px 16px 0 0",
                      background: `linear-gradient(135deg, hsl(${w.hue} 70% 94%), hsl(${(w.hue + 40) % 360} 65% 88%))`,
                      display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56,
                      position: "relative",
                    }}
                  >
                    📦
                    <IconButton
                      onClick={() => toggle(w)}
                      sx={{ position: "absolute", top: 8, right: 8, bgcolor: "rgba(255,255,255,.9)", color: "error.main" }}
                    >
                      <Favorite fontSize="small" />
                    </IconButton>
                  </Box>
                  <CardContent sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>
                    <Typography sx={{ fontWeight: 700 }} variant="body2" noWrap>{w.name}</Typography>
                    {p && (
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
                        <Rating value={p.rating} precision={0.1} size="small" readOnly />
                        <Typography variant="caption" color="text.secondary">({p.reviewCount})</Typography>
                      </Box>
                    )}
                    <Typography variant="h6" sx={{ fontWeight: 800, color: "primary.main", mt: 1 }}>{formatINR(w.price)}</Typography>
                    <Box sx={{ display: "flex", gap: 1, mt: "auto", pt: 1.5 }}>
                      <Button
                        size="small" variant="contained" startIcon={<AddShoppingCart />}
                        disabled={!p?.inStock}
                        onClick={() => p && (add(p), openDrawer())}
                        sx={{ textTransform: "none", fontWeight: 600 }}
                      >
                        Add
                      </Button>
                      <Button component={Link} to={`/product/${w.slug}`} size="small" variant="outlined" sx={{ textTransform: "none" }}>
                        View
                      </Button>
                      <IconButton size="small" onClick={() => toggle(w)} sx={{ ml: "auto", color: "text.secondary" }}>
                        <DeleteOutlined fontSize="small" />
                      </IconButton>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
    </Container>
  );
}
